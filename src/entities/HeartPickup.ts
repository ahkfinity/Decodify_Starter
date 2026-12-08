import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { bus } from '@/core/EventBus';
import { sound } from '@/core/sound';
import { TEX } from '@/core/textures';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Floating heart pickup that grants +1 life when touched.
 *
 * `pop` makes it jump out of a box when spawned by HeartBox; hearts placed
 * straight in a level just hover and bob.
 */
export class HeartPickup extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;
  private collected = false;

  constructor(scene: GameScene, x: number, y: number, pop = true) {
    super(scene, x, y, TEX.heart);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.items);
    this.body.setAllowGravity(false);
    this.body.setSize(20, 20);

    const startBob = (): void => {
      if (!this.active) return;
      scene.tweens.add({
        targets: this,
        y: this.y - 6,
        duration: 650,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    };

    if (pop) {
      scene.tweens.add({
        targets: this,
        y: y - 14,
        duration: 280,
        ease: 'Back.easeOut',
        onComplete: startBob,
      });
    } else {
      startBob();
    }

    const bindOverlap = (): void => {
      if (!this.active || !scene.player) return;
      scene.physics.add.overlap(scene.player, this, () => {
        if (this.collected) return;
        this.collected = true;
        gameState.addLife();
        gameState.addScore(100);
        sound.heart();
        bus.emit('toast', { text: '+1 LIFE!' });
        this.destroy();
      });
    };

    // Hearts placed by a level are created before the player exists.
    if (scene.player) bindOverlap();
    else scene.events.once('update', bindOverlap);
  }
}
