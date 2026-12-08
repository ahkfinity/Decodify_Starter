import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

export interface AdvancedBotOptions {
  dir?: number;
  speed?: number;
  chaseRange?: number;
  hp?: number;
}

/**
 * Armoured bot. Stomping it does not work (it hurts you) — it has to be shot,
 * one bullet per hit point. Patrols, then charges when the player gets close.
 */
export class AdvancedBot extends Enemy {
  private dir: number;
  private readonly chaseRange: number;
  private readonly maxHp: number;
  private hp: number;
  private readonly bar: Phaser.GameObjects.Graphics;

  constructor(scene: GameScene, x: number, y: number, options: AdvancedBotOptions = {}) {
    super(scene, x, y, TEX.advbot, 0);
    this.dir = options.dir === 1 ? 1 : -1;
    this.speed = options.speed ?? 70;
    this.chaseRange = options.chaseRange ?? 300;
    this.maxHp = Math.max(1, options.hp ?? 3);
    this.hp = this.maxHp;
    this.points = 300;
    this.stompable = false;

    this.body.setSize(24, 28);
    this.body.setOffset(4, 4);
    this.play('advbot-walk');
    scene.groups.enemies.add(this);

    this.bar = scene.add.graphics().setDepth(DEPTH.enemies + 1);
    this.drawBar();
    this.once('destroy', () => this.bar.destroy());
  }

  protected tick(_time: number, _delta: number): void {
    const gameScene = this.scene as GameScene;
    const player = gameScene.player;
    let activeSpeed = this.speed;

    if (player && player.active) {
      const dx = player.x - this.x;
      if (Math.abs(dx) <= this.chaseRange && Math.abs(dx) > 14) {
        this.dir = dx > 0 ? 1 : -1;
        activeSpeed = this.speed * 1.6;
      }
    }

    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;

    const level = gameScene.level;
    if (level) {
      const aheadX = this.x + this.dir * (this.body.halfWidth + 4);
      const footY = this.body.bottom + 4;
      if (!level.isSolidAt(aheadX, footY)) {
        this.dir *= -1;
        activeSpeed = 0;
      }
    }

    this.setVelocityX(this.dir * activeSpeed);
    this.setFlipX(this.dir > 0);
    this.drawBar();
  }

  override takeHit(damage = 1): boolean {
    if (!this.alive) return false;
    this.hp -= damage;

    // Flash white and get shoved back a little.
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => {
      if (this.active) this.clearTint();
    });
    this.setVelocityX(-this.dir * 90);

    if (this.hp <= 0) {
      this.bar.clear();
      this.kill();
      return true;
    }
    this.drawBar();
    return false;
  }

  private drawBar(): void {
    this.bar.clear();
    if (!this.alive) return;
    const pipW = 8;
    const gap = 2;
    const total = this.maxHp * pipW + (this.maxHp - 1) * gap;
    const startX = this.x - total / 2;
    const y = this.y - 26;
    for (let i = 0; i < this.maxHp; i++) {
      const filled = i < this.hp;
      this.bar.fillStyle(0x0b1220, 0.85);
      this.bar.fillRect(startX + i * (pipW + gap) - 1, y - 1, pipW + 2, 6);
      this.bar.fillStyle(filled ? 0xff3b5c : 0x3a4254, 1);
      this.bar.fillRect(startX + i * (pipW + gap), y, pipW, 4);
    }
  }
}
