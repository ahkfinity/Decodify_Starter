import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { HeartPickup } from '@/entities/HeartPickup';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Obstacle box that breaks after the player jumps on top of it 5 times,
 * spawning a HeartPickup (+1 life).
 */
export class HeartBox extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;
  private hits = 0;
  private readonly maxHits = 5;
  private lastHitAt = 0;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.crate);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.platforms);

    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(32, 32);

    // Bind player collider after GameScene.create() finishes creating scene.player.
    scene.events.once('update', () => {
      if (!this.active || !scene.player) return;
      scene.physics.add.collider(scene.player, this, () => {
        this.onPlayerTouch(scene);
      });
    });
  }

  private onPlayerTouch(scene: GameScene): void {
    const player = scene.player;
    const landedOnTop = player.body.touching.down && this.body.touching.up;
    if (!landedOnTop) return;

    const now = scene.time.now;
    if (now - this.lastHitAt < 180) return;
    this.lastHitAt = now;

    this.hits += 1;
    player.setVelocityY(-260);
    scene.cameras.main.shake(60, 0.003);

    scene.tweens.add({
      targets: this,
      scaleX: 1.15,
      scaleY: 0.85,
      duration: 80,
      yoyo: true,
    });

    const remaining = this.maxHits - this.hits;
    if (remaining > 0) {
      bus.emit('toast', { text: `Box: ${remaining} more!` });
      return;
    }

    new HeartPickup(scene, this.x, this.y - 8);
    this.destroy();
  }
}