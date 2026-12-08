import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export interface DisappearingPlatformOptions {
  dx?: number;
  dy?: number;
  speed?: number;
  /** Appear/disappear toggle interval in ms (default 1500). */
  interval?: number;
}

/**
 * A moving platform whose visual appearance disappears and reappears every
 * 1.5 seconds while keeping its physics body solid so riders stay on it.
 */
export class DisappearingPlatform extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;
  private isVisible = true;

  constructor(scene: GameScene, x: number, y: number, options: DisappearingPlatformOptions = {}) {
    super(scene, x, y, scene.levelDef?.theme === 'winter' ? TEX.platformIce : TEX.platform);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.platforms);
    this.setTint(0x7ef2d0);

    scene.groups.platforms.add(this);

    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(96, 18);
    this.body.setOffset(0, 3);

    const dx = (options.dx ?? 0) * GAME.TILE_SIZE;
    const dy = (options.dy ?? 0) * GAME.TILE_SIZE;
    const distance = Math.hypot(dx, dy);
    if (distance >= 1) {
      const speed = Math.max(10, options.speed ?? 75);
      const duration = (distance / speed) * 1000;
      scene.tweens.add({
        targets: this,
        x: x + dx,
        y: y + dy,
        duration,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    const interval = Math.max(400, options.interval ?? 1500);
    scene.time.addEvent({
      delay: interval,
      loop: true,
      callback: () => {
        if (!this.active) return;
        this.isVisible = !this.isVisible;
        // Keep body.enable = true so the player stays on the platform and rides it.
        this.setAlpha(this.isVisible ? 1 : 0);
      },
    });
  }
}
