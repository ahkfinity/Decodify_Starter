import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { createCastleInterior, setInteriorVisible } from '@/core/castleBackground';
import { bus } from '@/core/EventBus';
import { sound } from '@/core/sound';
import { TEMPLE } from '@/core/templeTextures';
import type { CastleGate } from '@/entities/CastleGate';
import type { SealedBox } from '@/entities/SealedBox';
import type { TempleDoor } from '@/entities/TempleDoor';
import type { GameScene } from '@/scenes/GameScene';
import { gameState } from '@/systems/GameState';
import type { PuzzleConfig } from '@/types';

/**
 * Coordinates Level 3 ("The Three Sealed Boxes"):
 * - Shows the parchment map with the 3 clues (`M` toggles it anytime).
 * - Transitions from the scrolling forest road into the dark castle interior
 *   when the player enters the CastleGate.
 * - Enforces the exact opening order: `broken -> silent -> light` (`E` key).
 * - Unlocks the TempleDoor on success, or resets all boxes on a wrong guess.
 */
export class PuzzleController {
  unlocked = false;

  private step = 0;
  private insideCastle = false;
  private mapVisible = false;
  private nextLockedToastAt = 0;

  private boxes: SealedBox[] = [];
  private gate?: CastleGate;
  private door?: TempleDoor;
  private interiorObjects: Phaser.GameObjects.GameObject[] = [];
  private mapContainer?: Phaser.GameObjects.Container;
  private mapHintBadge?: Phaser.GameObjects.Text;

  constructor(
    private readonly scene: GameScene,
    private readonly config: PuzzleConfig,
  ) {
    this.interiorObjects = createCastleInterior(scene);
    this.buildMapOverlay();

    // Resume inside the castle if the player restarted after already entering it.
    if (gameState.castleLevelId === scene.levelDef.id) {
      scene.events.once('update', () => this.enterCastleImmediate());
    } else {
      // Show the parchment map at the start of the level so the player reads the clues.
      scene.time.delayedCall(250, () => this.setMapVisible(true));
    }
  }

  registerGate(gate: CastleGate): void {
    this.gate = gate;
  }

  registerBox(box: SealedBox): void {
    this.boxes.push(box);
  }

  registerDoor(door: TempleDoor): void {
    this.door = door;
  }

  update(): void {
    const player = this.scene.player;
    if (!player || !player.active) return;

    if (!this.insideCastle) {
      this.gate?.updatePrompt(player);
    } else {
      for (const box of this.boxes) {
        box.updatePrompt(player);
      }
    }
  }

  /** Called when the player presses `E`. */
  interact(): void {
    if (this.mapVisible) {
      this.setMapVisible(false);
      return;
    }

    const player = this.scene.player;
    if (!player || !player.active) return;

    if (!this.insideCastle && this.gate?.isNear(player)) {
      this.gate.enter(() => this.enterCastle());
      return;
    }

    if (this.insideCastle) {
      const target = this.boxes.find((box) => box.isNear(player));
      if (target) this.tryOpenBox(target);
    }
  }

  toggleMap(): void {
    this.setMapVisible(!this.mapVisible);
  }

  notifyLockedDoor(): void {
    const now = this.scene.time.now;
    if (now < this.nextLockedToastAt) return;
    this.nextLockedToastAt = now + 1800;
    bus.emit('toast', { text: 'The ancient temple door is sealed! Open the 3 boxes in order.' });
  }

  destroy(): void {
    this.mapContainer?.destroy();
    this.mapHintBadge?.destroy();
  }

  /* ------------------------------------------------------------- castle */

  private enterCastle(): void {
    if (this.insideCastle) return;
    const cam = this.scene.cameras.main;
    cam.fadeOut(280, 0, 0, 0);
    cam.once('camerafadeoutcomplete', () => {
      this.enterCastleImmediate();
      cam.fadeIn(320, 0, 0, 0);
      bus.emit('toast', { text: 'Inside the Castle: press M to read the map, E to open a box.' });
    });
  }

  private enterCastleImmediate(): void {
    this.insideCastle = true;
    gameState.castleLevelId = this.scene.levelDef.id;

    const spawn = this.scene.level.tileToWorld(
      this.config.interiorSpawn.x,
      this.config.interiorSpawn.y,
    );
    this.scene.player.setPosition(spawn.x, spawn.y);
    this.scene.player.body.setVelocity(0, 0);

    const startPx = this.config.interiorStartX * GAME.TILE_SIZE;
    const cam = this.scene.cameras.main;
    cam.setBounds(startPx, 0, this.scene.level.widthPx - startPx, Math.max(this.scene.level.heightPx, GAME.HEIGHT));

    setInteriorVisible(this.interiorObjects, true);
    sound.playMusic('castle');
  }

  /* ------------------------------------------------------------- puzzle */

  private tryOpenBox(box: SealedBox): void {
    const expected = this.config.sequence[this.step];
    if (box.kind === expected) {
      box.open();
      this.step += 1;

      if (this.step >= this.config.sequence.length) {
        this.unlocked = true;
        this.door?.unlock();
        sound.levelComplete();
        this.scene.cameras.main.flash(220, 180, 255, 230);
        bus.emit('toast', { text: 'Success! All three seals opened — the temple door is unlocked!' });
      } else {
        sound.boxOpen();
        bus.emit('toast', {
          text: `Seal ${this.step} of ${this.config.sequence.length} awakened!`,
        });
      }
      return;
    }

    // Wrong sequence: show failure message and reset all boxes.
    this.step = 0;
    for (const b of this.boxes) b.resetClosed();
    sound.puzzleFail();
    this.scene.cameras.main.shake(180, 0.008);
    bus.emit('toast', { text: 'Wrong order! All seals reset — check your map [M].' });
  }

  /* --------------------------------------------------------------- map UI */

  private buildMapOverlay(): void {
    const cx = GAME.WIDTH / 2;
    const cy = GAME.HEIGHT / 2;

    const backdrop = this.scene.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05070e, 0.65)
      .setOrigin(0)
      .setInteractive();
    backdrop.on('pointerdown', () => this.setMapVisible(false));

    const paper = this.scene.add.image(cx, cy, TEMPLE.parchment);

    const title = this.scene.add
      .text(cx, cy - 134, 'ANCIENT TEMPLE MAP', {
        fontFamily: GAME.FONT,
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#4a2912',
      })
      .setOrigin(0.5);

    const clueLines = this.config.clues.map((line, i) => `${i + 1}. "${line}"`).join('\n\n');
    const clues = this.scene.add
      .text(cx, cy - 16, clueLines, {
        fontFamily: GAME.FONT,
        fontSize: '20px',
        fontStyle: 'italic',
        color: '#3b210e',
        align: 'center',
        lineSpacing: 6,
      })
      .setOrigin(0.5);

    const footer = this.scene.add
      .text(cx, cy + 132, 'Press [M] or [E] or click to close map', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#5c3a1e',
      })
      .setOrigin(0.5);

    this.mapContainer = this.scene.add
      .container(0, 0, [backdrop, paper, title, clues, footer])
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay)
      .setVisible(false);

    this.mapHintBadge = this.scene.add
      .text(GAME.WIDTH - 16, GAME.HEIGHT - 18, '[M] Map   [E] Interact', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#ffe9a8',
        backgroundColor: '#0b1220bb',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(1, 1)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);
  }

  private setMapVisible(visible: boolean): void {
    this.mapVisible = visible;
    this.mapContainer?.setVisible(visible);
  }
}
