import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { BOX_TEXTURE, TEMPLE, type BoxKind } from '@/core/templeTextures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * One of the Three Sealed Boxes (`broken`, `silent`, `light`).
 * Remains in the level when opened and toggles cleanly between closed (frame 0)
 * and opened (frame 1).
 */
export class SealedBox extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly kind: BoxKind;
  opened = false;

  private readonly prompt: Phaser.GameObjects.Text;
  private readonly glow: Phaser.GameObjects.Image;

  constructor(scene: GameScene, x: number, y: number, kind: BoxKind) {
    super(scene, x, y, BOX_TEXTURE[kind], 0);
    this.kind = kind;
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDepth(DEPTH.items + 1);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(48, 40);
    this.body.setOffset(8, 16);

    const tint = kind === 'broken' ? 0xff7a59 : kind === 'silent' ? 0x7cc4ff : 0xffd166;
    this.glow = scene.add
      .image(this.x, this.y - 26, TEMPLE.glow)
      .setDepth(DEPTH.items)
      .setTint(tint)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.1)
      .setAlpha(0);

    this.prompt = scene.add
      .text(this.x, this.y - 66, '[E] Open', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffe9a8',
        backgroundColor: '#0b1220cc',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.effects)
      .setVisible(false);

    this.once('destroy', () => {
      this.prompt.destroy();
      this.glow.destroy();
    });
  }

  isNear(player: Phaser.Physics.Arcade.Sprite): boolean {
    return (
      !this.opened &&
      Math.abs(player.x - this.x) < 48 &&
      Math.abs(player.y - (this.y - 20)) < 54
    );
  }

  updatePrompt(player: Phaser.Physics.Arcade.Sprite): void {
    this.prompt.setVisible(this.isNear(player));
  }

  open(): void {
    if (this.opened) return;
    this.opened = true;
    this.prompt.setVisible(false);
    this.setFrame(1);

    this.scene.tweens.add({
      targets: this,
      scaleX: 1.12,
      scaleY: 0.9,
      duration: 90,
      yoyo: true,
    });
    this.scene.tweens.add({
      targets: this.glow,
      alpha: 0.65,
      scale: 1.35,
      duration: 240,
    });
  }

  resetClosed(): void {
    if (!this.opened) return;
    this.opened = false;
    this.setFrame(0);
    this.scene.tweens.killTweensOf(this.glow);
    this.glow.setAlpha(0).setScale(1.1);
  }
}
