import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEMPLE } from '@/core/templeTextures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * The locked ancient temple door. Unlocks once all three boxes are opened in
 * the correct sequence (`broken -> silent -> light`).
 */
export class TempleDoor extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  unlocked = false;
  private readonly glow: Phaser.GameObjects.Image;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEMPLE.doorLocked);
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDepth(DEPTH.items);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    this.glow = scene.add
      .image(this.x, this.y - 44, TEMPLE.glow)
      .setDepth(DEPTH.items - 1)
      .setTint(0x7ef2d0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.6)
      .setAlpha(0);

    this.once('destroy', () => this.glow.destroy());
  }

  unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    this.setTexture(TEMPLE.doorOpen);

    this.scene.tweens.add({
      targets: this.glow,
      alpha: 0.75,
      scale: 2.1,
      duration: 380,
      ease: 'Sine.easeOut',
    });
  }
}
