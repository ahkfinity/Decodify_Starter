import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { sound, type MusicMood } from '@/core/sound';
import { TEX } from '@/core/textures';
import { createPlayer } from '@/content/player';
import { Bullet } from '@/entities/Bullet';
import type { Coin } from '@/entities/Coin';
import type { Enemy } from '@/entities/Enemy';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import type { Spring } from '@/entities/Spring';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { PuzzleController } from '@/systems/PuzzleController';
import { save } from '@/systems/SaveManager';
import { TuningPanel } from '@/ui/TuningPanel';
import type { LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
  bullets: Phaser.Physics.Arcade.Group;
}

interface GameSceneData {
  levelId?: string;
}

/**
 * The level scene: builds the world, owns the player, and resolves every
 * interaction (collect, stomp, hurt, bounce, finish).
 *
 * Deliberately flat — you can read it top to bottom. Systems live in
 * `src/systems` so this file stays about *rules*, not plumbing.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;
  puzzle?: PuzzleController;

  private finished = false;
  private dying = false;
  private nextShotAt = 0;
  private nextEmptyToastAt = 0;
  private tuning?: TuningPanel;
  /** Last-seen platform positions, so we can compute their per-frame motion. */
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    this.finished = false;
    this.dying = false;
    this.nextShotAt = 0;
    this.nextEmptyToastAt = 0;
    this.platformPrev.clear();
    gameState.startLevel(def.id);
    input.clearTransient();

    this.physics.world.gravity.y = TUNING.gravity;

    const theme = resolveTheme(def.theme);
    createBackground(this, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE, def.theme);
    sound.playMusic((def.theme ?? 'meadow') as MusicMood);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
      bullets: this.physics.add.group({ allowGravity: false }),
    };

    this.level = new LevelManager(this, def);
    this.puzzle = def.puzzle ? new PuzzleController(this, def.puzzle) : undefined;
    this.level.build();
    if (this.puzzle && this.level.goal) {
      this.level.goal.setVisible(false);
    }

    const spawn = this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    this.player = createPlayer(this, spawn.x, spawn.y);

    this.setupCamera();
    this.setupCollisions();

    // HUD is a parallel scene so it never scrolls or fades with the camera.
    this.scene.launch(SCENES.HUD, { levelId: def.id });
    this.scene.bringToTop(SCENES.HUD);

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
    });

    this.bindKeys();
    if (def.id === '1-4') this.showControlsPopup();

    this.events.once('shutdown', () => {
      this.scene.stop(SCENES.HUD);
      this.tuning?.destroy();
      this.tuning = undefined;
      this.puzzle?.destroy();
      this.puzzle = undefined;
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    // Live-tunable gravity.
    this.physics.world.gravity.y = TUNING.gravity;

    if (this.finished || this.dying) return;

    this.player.update(time, delta);
    if (input.fireHeld) this.fireBullet();
    this.carryRiders();
    this.puzzle?.update();

    if (this.player.y > this.level.heightPx + 120) this.killPlayer();
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setDeadzone(150, 90);
    cam.fadeIn(220, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    this.physics.add.collider(this.player, this.level.oneways);
    this.physics.add.collider(this.player, this.groups.platforms);

    // Bullets stop on solid ground and hurt enemies.
    this.physics.add.collider(this.groups.bullets, this.level.solids, (bullet) => {
      (bullet as Bullet).impact();
    });
    this.physics.add.overlap(this.groups.bullets, this.groups.enemies, (bullet, object) => {
      this.handleBulletHit(bullet as Bullet, object as Enemy);
    });

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      this.killPlayer();
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });

    this.physics.add.overlap(this.player, this.groups.npcs, (_p, object) => {
      (object as Npc).talk(this.time.now);
    });

    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => {
        if (this.puzzle && !this.puzzle.unlocked) {
          this.puzzle.notifyLockedDoor();
          return;
        }
        this.completeLevel();
      });
    }
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-E', () => this.puzzle?.interact());
    this.input.keyboard?.on('keydown-M', () => this.puzzle?.toggleMap());
    this.input.keyboard?.on('keydown-N', () => {
      const muted = sound.toggleMute();
      bus.emit('toast', { text: muted ? 'Audio Muted (N)' : 'Audio On (N)' });
    });
    this.input.keyboard?.on('keydown-F', () => this.fireBullet());
    this.input.keyboard?.on('keydown-X', () => this.fireBullet());
    this.input.keyboard?.on('keydown-J', () => this.fireBullet());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.input.keyboard?.on('keydown-R', () => {
      if (!this.finished) this.scene.restart({ levelId: this.levelDef.id });
    });
    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
    });
  }

  /* ------------------------------------------------------- interaction */

  private handleCoin(coin: Coin): void {
    if (!coin.collect()) return;
    sound.coin();
    gameState.addCoin();
    this.burst(coin.x, coin.y, 0xffd166, 6);
  }

  private handleEnemy(enemy: Enemy): void {
    if (!enemy.alive) return;

    const player = this.player;
    const stomping =
      enemy.stompable && player.body.velocity.y > 40 && player.body.bottom <= enemy.body.top + 18;

    if (stomping) {
      enemy.kill();
      player.bounce();
      sound.stomp();
      gameState.addScore(enemy.points);
      this.burst(enemy.x, enemy.y, 0x9a6cff, 8);
      this.cameras.main.shake(70, 0.0035);
      return;
    }

    if (!player.hurt(enemy.x, this.time.now)) return;
    sound.hurt();
    this.burst(player.x, player.y, 0xff6b6b, 5);
    if (!gameState.loseLife()) this.gameOver();
  }

  /** Fire a bullet in the direction the player is facing. Costs one ammo. */
  fireBullet(): void {
    if (this.finished || this.dying || !this.player || this.player.dead) return;
    if (this.time.now < this.nextShotAt) return;

    if (!gameState.useAmmo()) {
      // Only nag once the player has actually found ammo this level.
      if (gameState.levelAmmoCollected > 0 && this.time.now > this.nextEmptyToastAt) {
        this.nextEmptyToastAt = this.time.now + 1800;
        bus.emit('toast', { text: 'Out of bullets! Find more ammo.' });
      }
      return;
    }

    this.nextShotAt = this.time.now + 170;
    const dir = this.player.direction;
    sound.shoot();
    new Bullet(this, this.player.x + dir * 20, this.player.y - 2, dir);
    this.burst(this.player.x + dir * 20, this.player.y - 2, 0xffd166, 3);
    this.player.body.setVelocityX(this.player.body.velocity.x - dir * 30);
  }

  private handleBulletHit(bullet: Bullet, enemy: Enemy): void {
    if (!bullet.active || !enemy.alive) return;
    bullet.impact();
    const killed = enemy.takeHit(1);
    if (killed) sound.stomp();
    else sound.hit();
    this.burst(enemy.x, enemy.y - 4, killed ? 0x9a6cff : 0xffd166, killed ? 10 : 4);
    if (killed) {
      gameState.addScore(enemy.points);
      this.cameras.main.shake(70, 0.0035);
    }
  }

  /** Hurt the player from a source at `fromX` (meteors, etc). Returns true if it landed. */
  damagePlayer(fromX: number): boolean {
    if (this.finished || this.dying) return false;
    if (!this.player.hurt(fromX, this.time.now)) return false;
    sound.hurt();
    this.burst(this.player.x, this.player.y, 0xff6b6b, 5);
    if (!gameState.loseLife()) this.gameOver();
    return true;
  }

  private handleSpring(spring: Spring): void {
    const player = this.player;
    // Only launch when not already travelling upward: avoids re-triggering.
    if (player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    player.springBounce();
    sound.spring();
    this.burst(spring.x, spring.y - 8, 0xff8ba5, 6);
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(): void {
    if (this.dying || this.finished) return;
    this.dying = true;

    this.player.kill();
    sound.hurt();
    const alive = gameState.loseLife();
    this.cameras.main.shake(140, 0.009);

    this.time.delayedCall(780, () => {
      if (alive) this.scene.restart({ levelId: this.levelDef.id });
      else this.gameOver();
    });
  }

  private gameOver(): void {
    if (this.finished) return;
    this.time.delayedCall(120, () => this.finishRun('gameover'));
  }

  private completeLevel(): void {
    if (this.finished || this.dying) return;
    this.finished = true;
    sound.levelComplete();

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;

    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.score,
    });

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.score,
      lives: gameState.lives,
    });

    this.burst(this.player.x, this.player.y - 24, 0x7ef2d0, 18);
    this.cameras.main.flash(180, 255, 255, 255);

    this.time.delayedCall(550, () => this.finishRun('complete'));
  }

  private finishRun(outcome: RunResult['outcome']): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
    };

    this.scene.stop(SCENES.HUD);
    this.scene.start(SCENES.RESULT, result);
  }

  private showControlsPopup(): void {
    const cx = GAME.WIDTH / 2;
    const cy = GAME.HEIGHT / 2;
    const bg = this.add.rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05070e, 0.7).setOrigin(0).setInteractive();
    const box = this.add.rectangle(cx, cy, 460, 270, 0x16202e, 0.96).setStrokeStyle(2, 0x7fd7ff, 0.9);
    const title = this.add
      .text(cx, cy - 102, 'LEVEL 4 CONTROLS', {
        fontFamily: GAME.FONT,
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#7ef2d0',
      })
      .setOrigin(0.5);
    const body = this.add
      .text(
        cx,
        cy - 4,
        [
          '← / →  or  A / D     Move',
          'SPACE / ↑ / W / Z    Jump',
          'SHIFT                Shoot Bullets',
          'R                    Restart Level',
          'P / ESC              Pause',
        ].join('\n'),
        { fontFamily: GAME.MONO, fontSize: '15px', color: '#ffffff', lineSpacing: 10 },
      )
      .setOrigin(0.5);
    const foot = this.add
      .text(cx, cy + 106, 'Press ENTER or click to start', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#ffe9a8',
      })
      .setOrigin(0.5);
    const popup = this.add
      .container(0, 0, [bg, box, title, body, foot])
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay);
    const close = () => popup.destroy();
    bg.on('pointerdown', close);
    this.input.keyboard?.once('keydown-ENTER', close);
    this.input.keyboard?.once('keydown-SPACE', close);
  }

  private pauseGame(): void {
    if (this.finished || this.dying) return;
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* -------------------------------------------------------- platform ride */

  /**
   * Carry whoever stands on a moving platform by its per-frame motion.
   *
   * We cannot use `platform.body.deltaX()` here: Arcade resets its delta after
   * the physics step, so by the time the scene's `update` runs it is always 0.
   * Instead we remember where each platform was last frame and move the rider
   * by the difference.
   */
  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      if (!body.blocked.down) continue;
      if (Math.abs(body.bottom - platformBody.top) > 8) continue;
      if (body.right <= platformBody.left || body.left >= platformBody.right) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  private burst(x: number, y: number, tint: number, quantity: number): void {
    const emitter = this.add.particles(x, y, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(quantity);
    this.time.delayedCall(700, () => emitter.destroy());
  }
}
