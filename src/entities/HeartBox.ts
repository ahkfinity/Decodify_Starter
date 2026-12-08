import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { HeartPickup } from '@/entities/HeartPickup';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Obstacle box that breaks after the player gets on top of it and jumps 5 times,
 * spawning a HeartPickup (+1 life).
 */
export class HeartBox extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;
  private hits = 0;
  private readonly maxHits = 5;
  private wasOnTop = false;
  private label: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.crate);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.platforms);

    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(32, 32);

    this.label = scene.add
      .text(x, y - 24, `${this.maxHits}`, {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffccd5',
        stroke: '#1b2430',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.effects);

    const onUpdate = () => {
      if (!this.active || !scene.player || !scene.player.active) return;

      const pBody = scene.player.body;
      const onTop =
        pBody.blocked.down &&
        Math.abs(pBody.bottom - this.body.top) <= 6 &&
        pBody.right > this.body.left + 2 &&
        pBody.left < this.body.right - 2;

      // Count a hit each time the player jumps while standing on top of the box.
      if (this.wasOnTop && !onTop && pBody.velocity.y < -50) {
        this.registerJump(scene);
      }

      this.wasOnTop = onTop;
    };

    scene.events.once('update', () => {
      if (!this.active || !scene.player) return;
      scene.physics.add.collider(scene.player, this);
      scene.events.on('update', onUpdate);
    });

    this.once('destroy', () => {
      scene.events.off('update', onUpdate);
      this.label.destroy();
    });
  }

  private registerJump(scene: GameScene): void {
    this.hits += 1;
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
      this.label.setText(`${remaining}`);
      bus.emit('toast', { text: `Box: ${remaining} jump${remaining === 1 ? '' : 's'} left!` });
      return;
    }

    new HeartPickup(scene, this.x, this.y - 8);
    this.destroy();
  }
}
