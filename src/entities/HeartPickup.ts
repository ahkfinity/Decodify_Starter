import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Floating heart pickup that grants +1 life when touched.
 */
export class HeartPickup extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;
  private collected = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.heart);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.items);
    this.body.setAllowGravity(false);
    this.body.setSize(20, 20);

    scene.tweens.add({
      targets: this,
      y: y - 14,
      duration: 280,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (!this.active) return;
        scene.tweens.add({
          targets: this,
          y: this.y - 6,
          duration: 650,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      },
    });

    scene.physics.add.overlap(scene.player, this, () => {
      if (this.collected) return;
      this.collected = true;
      gameState.addLife();
      gameState.addScore(100);
      bus.emit('toast', { text: '+1 LIFE!' });
      this.destroy();
    });
  }
}