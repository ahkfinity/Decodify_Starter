import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

export interface BotEnemyOptions {
  /** Initial facing/travel direction: 1 = moving right, -1 = moving left. */
  dir?: number;
  /** Base patrol speed in px/s. */
  speed?: number;
  /** Horizontal distance in px at which the bot locks onto the player. */
  chaseRange?: number;
}

/**
 * Cybernetic island defender bot.
 * Approaches from left or right and accelerates when the player is within range.
 */
export class BotEnemy extends Enemy {
  private dir: number;
  private chaseRange: number;

  constructor(scene: GameScene, x: number, y: number, options: BotEnemyOptions = {}) {
    super(scene, x, y, TEX.walker, 0);
    this.dir = options.dir === 1 ? 1 : -1;
    this.speed = options.speed ?? 82;
    this.chaseRange = options.chaseRange ?? 320;
    this.points = 150;

    // Tint cyan-red so bots stand out visually from standard Walkers.
    this.setTint(0xff4d6d);
    this.body.setSize(24, 26);
    this.body.setOffset(4, 6);
    this.play('walker-walk');
    scene.groups.enemies.add(this);
  }

  protected tick(_time: number, _delta: number): void {
    const gameScene = this.scene as GameScene;
    const player = gameScene.player;
    let activeSpeed = this.speed;

    // Lock onto the player when within chaseRange on the island.
    if (player && player.active) {
      const dx = player.x - this.x;
      if (Math.abs(dx) <= this.chaseRange && Math.abs(dx) > 12) {
        this.dir = dx > 0 ? 1 : -1;
        activeSpeed = this.speed * 1.25;
      }
    }

    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;

    // Stay on the island: turn around if there is no solid ground ahead.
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
  }
}