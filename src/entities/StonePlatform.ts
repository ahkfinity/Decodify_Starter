import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { ensureStonePlatformTexture, PLATFORM_HEIGHT } from '@/core/templeTextures';
import type { GameScene } from '@/scenes/GameScene';

export interface StonePlatformOptions {
  /** Platform width in tiles (default 7). */
  widthTiles?: number;
  /** If true, player can jump up through the underside (default true). */
  oneWay?: boolean;
}

/**
 * A separate moss-covered stone platform inside the castle puzzle room.
 */
export class StonePlatform extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  constructor(scene: GameScene, x: number, y: number, options: StonePlatformOptions = {}) {
    const widthTiles = Math.max(2, options.widthTiles ?? 7);
    const widthPx = widthTiles * GAME.TILE_SIZE;
    const key = ensureStonePlatformTexture(scene, widthPx);

    super(scene, x, y, key);
    this.setDepth(DEPTH.platforms);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    this.body.setSize(widthPx, PLATFORM_HEIGHT - 8);
    this.body.setOffset(0, 2);

    if (options.oneWay !== false) {
      this.body.checkCollision.down = false;
      this.body.checkCollision.left = false;
      this.body.checkCollision.right = false;
    }

    scene.events.once('update', () => {
      if (!this.active || !scene.player) return;
      scene.physics.add.collider(scene.player, this);
    });
  }
}
