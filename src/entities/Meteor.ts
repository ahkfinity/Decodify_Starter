import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { sound } from '@/core/sound';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * A falling meteor. It is deliberately *not* part of any physics group: it
 * checks its own landing and player contact every frame, so it never shoves
 * enemies around and the player always takes a clean hit.
 */
export class Meteor extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  private exploded = false;
  private readonly onUpdate: () => void;

  constructor(scene: GameScene, x: number, y: number, vx: number, vy: number) {
    super(scene, x, y, TEX.meteor);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.enemies + 2);

    // The glowing head sits near the bottom of the sprite; pivot around it.
    this.setOrigin(0.5, 34 / 48);
    this.body.setAllowGravity(false);
    this.body.setCircle(9, 7, 25);
    this.body.setVelocity(vx, vy);
    this.setRotation(Math.atan2(vy, vx) - Math.PI / 2);

    this.onUpdate = () => this.step(scene);
    scene.events.on('update', this.onUpdate);
    this.once('destroy', () => scene.events.off('update', this.onUpdate));
  }

  private step(scene: GameScene): void {
    if (!this.active || this.exploded) return;

    const body = this.body;
    const level = scene.level;

    // Fell out of the world.
    if (level && this.y > level.heightPx + 160) {
      this.destroy();
      return;
    }

    // Hit the player.
    const player = scene.player;
    if (player && player.active && !player.dead) {
      const pb = player.body;
      const touching =
        pb.right > body.left && pb.left < body.right && pb.bottom > body.top && pb.top < body.bottom;
      if (touching) {
        scene.damagePlayer(this.x);
        this.explode(scene);
        return;
      }
    }

    // Hit the ground.
    if (level && level.isSolidAt(body.center.x, body.bottom)) {
      this.explode(scene);
      return;
    }

    // Hit a floating island.
    for (const child of scene.groups.platforms.getChildren()) {
      const pb = (child as Phaser.Physics.Arcade.Image).body;
      if (!pb) continue;
      if (body.right > pb.left && body.left < pb.right && body.bottom > pb.top && body.top < pb.bottom) {
        this.explode(scene);
        return;
      }
    }
  }

  private explode(scene: GameScene): void {
    if (this.exploded) return;
    this.exploded = true;
    const { x, y } = this;

    const flames = scene.add.particles(x, y, TEX.particle, {
      speed: { min: 80, max: 260 },
      angle: { min: 200, max: 340 },
      lifespan: 520,
      gravityY: 600,
      scale: { start: 1.1, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0xffd166, 0xff8a2a, 0xff4d2e],
      emitting: false,
    });
    flames.setDepth(DEPTH.effects);
    flames.explode(18);
    scene.time.delayedCall(800, () => flames.destroy());

    const ring = scene.add.circle(x, y, 10, 0xffb347, 0.55).setDepth(DEPTH.effects);
    scene.tweens.add({
      targets: ring,
      scale: 3.2,
      alpha: 0,
      duration: 320,
      onComplete: () => ring.destroy(),
    });

    const player = scene.player;
    if (player && Math.abs(player.x - x) < 520) {
      sound.meteor();
      scene.cameras.main.shake(110, 0.005);
    }

    this.destroy();
  }
}
