import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { bus } from '@/core/EventBus';
import { sound } from '@/core/sound';
import { TEX } from '@/core/textures';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';

/** Total bullets handed out in the Level 4 armory, used for the "fully loaded" toast. */
const FULLY_LOADED = 20;

/**
 * A bullet pickup. `amount` 1 is a single round; bigger amounts render as a
 * larger, gold-tinted ammo pack.
 */
export class AmmoPickup extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  private collected = false;

  constructor(scene: GameScene, x: number, y: number, private readonly amount = 1) {
    super(scene, x, y, TEX.ammo);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.items);

    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(18, 20);
    this.body.setOffset(3, 2);

    const isPack = amount > 1;
    if (isPack) {
      this.setScale(1.45);
      this.setTint(0xffe08a);
    }

    scene.tweens.add({
      targets: this,
      y: y - 5,
      duration: 650,
      delay: Math.random() * 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // The player is created after the level objects, so bind on the first frame.
    scene.events.once('update', () => {
      if (!this.active || !scene.player) return;
      scene.physics.add.overlap(scene.player, this, () => this.collect(scene));
    });
  }

  private collect(scene: GameScene): void {
    if (this.collected) return;
    this.collected = true;
    this.body.enable = false;

    gameState.addAmmo(this.amount);
    gameState.addScore(5 * this.amount);
    sound.ammo();

    if (this.amount > 1) bus.emit('toast', { text: `+${this.amount} BULLETS!` });
    if (gameState.levelAmmoCollected === FULLY_LOADED) {
      bus.emit('toast', { text: 'Fully loaded! 20 bullets. Press SHIFT to fire.' });
    }

    scene.tweens.killTweensOf(this);
    scene.tweens.add({
      targets: this,
      y: this.y - 20,
      alpha: 0,
      scale: this.scale * 1.5,
      duration: 220,
      onComplete: () => this.destroy(),
    });
  }
}
