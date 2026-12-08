import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { Meteor } from '@/entities/Meteor';
import type { GameScene } from '@/scenes/GameScene';

export interface MeteorShowerOptions {
  /** The shower only starts once the player passes this tile column. */
  startX?: number;
  minDelay?: number;
  maxDelay?: number;
  /** Chance (0-1) that a strike is a 3-meteor burst. */
  burstChance?: number;
}

const FALL_SPEED = 430;
/** How long the red warning marker shows before the meteor appears. */
const WARNING_MS = 800;

/**
 * Invisible controller placed once in a level. It rains meteors at random
 * spots around the player, each one announced by a flashing warning marker so
 * a quick player can always dodge.
 */
export class MeteorShower extends Phaser.GameObjects.Zone {
  private readonly startPx: number;
  private readonly minDelay: number;
  private readonly maxDelay: number;
  private readonly burstChance: number;

  constructor(scene: GameScene, x: number, y: number, options: MeteorShowerOptions = {}) {
    super(scene, x, y, 1, 1);
    scene.add.existing(this);

    this.startPx = (options.startX ?? 0) * GAME.TILE_SIZE;
    this.minDelay = options.minDelay ?? 1800;
    this.maxDelay = options.maxDelay ?? 3800;
    this.burstChance = options.burstChance ?? 0.2;

    this.scheduleNext(scene, 1500);
  }

  private scheduleNext(scene: GameScene, delay?: number): void {
    const wait = delay ?? Phaser.Math.Between(this.minDelay, this.maxDelay);
    scene.time.delayedCall(wait, () => {
      if (!this.active) return;
      this.strike(scene);
      this.scheduleNext(scene);
    });
  }

  private strike(scene: GameScene): void {
    const player = scene.player;
    if (!player || !player.active || player.dead) return;
    if (player.x < this.startPx) return;

    const count = Math.random() < this.burstChance ? 3 : 1;
    for (let i = 0; i < count; i++) {
      scene.time.delayedCall(i * 380, () => this.dropOne(scene));
    }
  }

  private dropOne(scene: GameScene): void {
    const player = scene.player;
    if (!player || !player.active || player.dead) return;

    const cam = scene.cameras.main;
    const worldWidth = scene.level.widthPx;
    const targetX = Phaser.Math.Clamp(
      player.x + Phaser.Math.Between(-190, 360),
      Math.max(this.startPx, cam.scrollX + 40),
      Math.min(worldWidth - 40, cam.scrollX + GAME.WIDTH - 40),
    );
    const vx = Phaser.Math.Between(-70, 70);
    const spawnY = cam.scrollY - 60;
    const travel = (cam.scrollY + GAME.HEIGHT - spawnY) / FALL_SPEED;
    const spawnX = targetX - vx * travel;

    // Flashing warning marker near the top of the screen.
    const marker = scene.add
      .text(targetX, cam.scrollY + 70, '▼', {
        fontFamily: GAME.FONT,
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ff5a36',
        stroke: '#1b2430',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.effects + 1);
    scene.tweens.add({
      targets: marker,
      alpha: { from: 1, to: 0.15 },
      duration: 110,
      yoyo: true,
      repeat: 3,
    });

    scene.time.delayedCall(WARNING_MS, () => {
      marker.destroy();
      if (!this.active) return;
      new Meteor(scene, spawnX, spawnY, vx, FALL_SPEED);
    });
  }
}
