import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** Muzzle speed in px/s. */
const BULLET_SPEED = 640;
/** Bullets vanish after this long so a missed shot never lives forever. */
const BULLET_LIFETIME_MS = 900;

/**
 * A bullet fired by the player. Lives in `scene.groups.bullets`; GameScene
 * overlaps that group with enemies and collides it with solid tiles.
 */
export class Bullet extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  constructor(scene: GameScene, x: number, y: number, dir: number) {
    super(scene, x, y, TEX.bullet);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.effects);
    scene.groups.bullets.add(this);

    this.body.setAllowGravity(false);
    this.body.setSize(12, 6);
    this.body.setOffset(2, 1);
    this.body.setVelocityX(dir * BULLET_SPEED);
    this.setFlipX(dir < 0);

    scene.time.delayedCall(BULLET_LIFETIME_MS, () => {
      if (this.active) this.destroy();
    });
  }

  /** A little spark where the bullet landed, then remove it. */
  impact(): void {
    if (!this.active) return;
    const scene = this.scene;
    const emitter = scene.add.particles(this.x, this.y, TEX.particle, {
      speed: { min: 40, max: 130 },
      lifespan: 260,
      scale: { start: 0.7, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: 0xffd166,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(6);
    scene.time.delayedCall(400, () => emitter.destroy());
    this.destroy();
  }
}
