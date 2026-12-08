import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEMPLE } from '@/core/templeTextures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * The castle gate at the end of the forest road.
 * Approaching shows `[E] Enter Castle`; pressing E opens the gate and moves
 * the player into the dark castle interior.
 */
export class CastleGate extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private entered = false;
  private readonly prompt: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEMPLE.gate, 0);
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDepth(DEPTH.items);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(68, 120);
    this.body.setOffset(46, 56);

    this.prompt = scene.add
      .text(this.x, this.y - 184, '[E] Enter Castle', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffe9a8',
        backgroundColor: '#0b1220cc',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.effects)
      .setVisible(false);

    this.once('destroy', () => this.prompt.destroy());
  }

  isNear(player: Phaser.Physics.Arcade.Sprite): boolean {
    return (
      !this.entered &&
      Math.abs(player.x - this.x) < 62 &&
      Math.abs(player.y - (this.y - 32)) < 80
    );
  }

  updatePrompt(player: Phaser.Physics.Arcade.Sprite): void {
    this.prompt.setVisible(this.isNear(player));
  }

  enter(onEntered: () => void): void {
    if (this.entered) return;
    this.entered = true;
    this.prompt.setVisible(false);
    this.setFrame(1);
    this.scene.time.delayedCall(260, onEntered);
  }
}
