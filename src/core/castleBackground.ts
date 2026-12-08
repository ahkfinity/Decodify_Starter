import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { makeCanvas, TEX, type Ctx } from '@/core/textures';
import { TEMPLE } from '@/core/templeTextures';
import { seededRandom } from '@/utils/math';

/**
 * The dark inside of the castle (level 1-3). The room is exactly one screen
 * big, so this backdrop is pinned to the camera: one painted wall texture plus
 * live torch flames, light glows, drifting dust, fog and a dark vignette.
 *
 * Everything starts hidden. PuzzleController shows it when the player walks in.
 */

const W = GAME.WIDTH;
const H = 544;

/** Torches on the back wall: x, y of the flame. */
const TORCHES: Array<[number, number]> = [
  [130, 292],
  [332, 306],
  [628, 306],
  [830, 292],
];

function drawWall(ctx: Ctx): void {
  const rand = seededRandom(31);

  // base
  const base = ctx.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, '#0d0a14');
  base.addColorStop(1, '#1b1521');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  // stone bricks
  for (let y = 0; y < H; y += 26) {
    const off = (y / 26) % 2 === 0 ? 0 : 30;
    for (let x = -60 + off; x < W; x += 60) {
      const shade = 20 + Math.floor(rand() * 16);
      ctx.fillStyle = `rgb(${shade + 8}, ${shade + 3}, ${shade + 20})`;
      ctx.fillRect(x + 1, y + 1, 58, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(x + 1, y + 1, 58, 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(x + 1, y + 22, 58, 3);
    }
  }

  // recessed hall in the middle
  ctx.beginPath();
  ctx.moveTo(300, H);
  ctx.lineTo(300, 210);
  ctx.quadraticCurveTo(300, 56, 480, 56);
  ctx.quadraticCurveTo(660, 56, 660, 210);
  ctx.lineTo(660, H);
  ctx.closePath();
  const hall = ctx.createLinearGradient(0, 56, 0, H);
  hall.addColorStop(0, '#050309');
  hall.addColorStop(1, '#120d19');
  ctx.fillStyle = hall;
  ctx.fill();
  ctx.strokeStyle = '#4a4256';
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // stained-glass window
  ctx.beginPath();
  ctx.moveTo(424, 250);
  ctx.lineTo(424, 130);
  ctx.quadraticCurveTo(424, 80, 480, 58);
  ctx.quadraticCurveTo(536, 80, 536, 130);
  ctx.lineTo(536, 250);
  ctx.closePath();
  ctx.save();
  ctx.clip();
  const panes = ['#1d3d78', '#4a2a82', '#1f6a78', '#6a2a62', '#2a4fa0', '#3a2a78'];
  for (let py = 56; py < 250; py += 34) {
    for (let px = 424, i = 0; px < 536; px += 28, i++) {
      ctx.fillStyle = panes[(Math.floor(py / 34) * 3 + i) % panes.length];
      ctx.fillRect(px, py, 28, 34);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(px, py, 28, 3);
    }
  }
  ctx.fillStyle = 'rgba(190, 220, 255, 0.28)';
  ctx.fillRect(424, 56, 112, 200);
  ctx.restore();
  ctx.strokeStyle = '#120e1a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(480, 58);
  ctx.lineTo(480, 250);
  ctx.moveTo(424, 130);
  ctx.lineTo(536, 130);
  ctx.moveTo(424, 190);
  ctx.lineTo(536, 190);
  ctx.stroke();

  // moonbeam from the window to the floor
  const beam = ctx.createLinearGradient(0, 250, 0, 500);
  beam.addColorStop(0, 'rgba(160, 200, 255, 0.2)');
  beam.addColorStop(1, 'rgba(160, 200, 255, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(424, 250);
  ctx.lineTo(536, 250);
  ctx.lineTo(620, 500);
  ctx.lineTo(340, 500);
  ctx.closePath();
  ctx.fill();

  // banners
  [214, 726].forEach((x) => {
    ctx.fillStyle = '#4e1630';
    ctx.beginPath();
    ctx.moveTo(x - 22, 30);
    ctx.lineTo(x + 22, 30);
    ctx.lineTo(x + 22, 168);
    ctx.lineTo(x, 148);
    ctx.lineTo(x - 22, 168);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x - 22, 30, 5, 130);
    ctx.fillStyle = '#c9a04a';
    ctx.fillRect(x - 22, 30, 44, 4);
    ctx.fillStyle = 'rgba(201, 160, 74, 0.55)';
    ctx.beginPath();
    ctx.moveTo(x, 62);
    ctx.lineTo(x + 8, 86);
    ctx.lineTo(x, 110);
    ctx.lineTo(x - 8, 86);
    ctx.closePath();
    ctx.fill();
  });

  // pillars
  [0, W - 96].forEach((px) => {
    const col = ctx.createLinearGradient(px, 0, px + 96, 0);
    col.addColorStop(0, '#1d1a24');
    col.addColorStop(0.4, '#4a4455');
    col.addColorStop(1, '#1b1821');
    ctx.fillStyle = col;
    ctx.fillRect(px + 8, 0, 80, H);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    for (let x = px + 22; x < px + 84; x += 16) ctx.fillRect(x, 30, 2, H - 60);
    // capital + base
    ctx.fillStyle = '#5a5366';
    ctx.fillRect(px, 0, 96, 28);
    ctx.fillStyle = '#2a2631';
    ctx.fillRect(px, 24, 96, 6);
    ctx.fillStyle = '#5a5366';
    ctx.fillRect(px, H - 56, 96, 56);
    ctx.fillStyle = '#2a2631';
    ctx.fillRect(px, H - 60, 96, 6);
    // moss drips
    ctx.fillStyle = 'rgba(76, 125, 56, 0.55)';
    for (let i = 0; i < 6; i++) {
      const mx = px + 12 + Math.floor(rand() * 68);
      ctx.fillRect(mx, 28, 4, 40 + Math.floor(rand() * 90));
    }
  });

  // faint glowing wall runes
  ctx.strokeStyle = 'rgba(111, 242, 208, 0.26)';
  ctx.fillStyle = 'rgba(111, 242, 208, 0.26)';
  ctx.lineWidth = 2;
  [
    [166, 170],
    [794, 176],
  ].forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 14);
    ctx.lineTo(cx + 12, cy + 8);
    ctx.lineTo(cx - 12, cy + 8);
    ctx.closePath();
    ctx.stroke();
    ctx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
  });

  // hanging chains
  ctx.strokeStyle = '#3a3642';
  ctx.lineWidth = 3;
  [262, 700].forEach((x) => {
    for (let y = 0; y < 110; y += 10) {
      ctx.beginPath();
      ctx.ellipse(x, y + 5, 3, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  // creeping vines from the ceiling
  ctx.strokeStyle = '#21402b';
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const x = 110 + rand() * (W - 220);
    const len = 40 + rand() * 120;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 14, len * 0.3, x - 14, len * 0.7, x + 4, len);
    ctx.stroke();
    ctx.fillStyle = '#2f5a38';
    for (let t = 0.25; t < 1; t += 0.25) {
      ctx.fillRect(x + Math.sin(t * 5) * 6, len * t, 5, 3);
    }
  }

  // torch brackets (flames are added live)
  TORCHES.forEach(([tx, ty]) => {
    ctx.fillStyle = '#2a2420';
    ctx.fillRect(tx - 2, ty + 6, 4, 22);
    ctx.fillStyle = '#4a3d30';
    ctx.beginPath();
    ctx.moveTo(tx - 9, ty + 4);
    ctx.lineTo(tx + 9, ty + 4);
    ctx.lineTo(tx + 5, ty + 14);
    ctx.lineTo(tx - 5, ty + 14);
    ctx.closePath();
    ctx.fill();
  });

  // floor shadow
  const floor = ctx.createLinearGradient(0, H - 130, 0, H);
  floor.addColorStop(0, 'rgba(0, 0, 0, 0)');
  floor.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, H - 130, W, 130);
}

/**
 * Build the interior backdrop. Returns every object so the caller can show or
 * hide them together.
 */
export function createCastleInterior(scene: Phaser.Scene): Phaser.GameObjects.GameObject[] {
  makeCanvas(scene, TEMPLE.interior, W, H, drawWall);

  const objects: Phaser.GameObjects.GameObject[] = [];
  const base = DEPTH.clouds + 1; // -39: above the outdoor sky, below every tile

  objects.push(
    scene.add.image(0, 0, TEMPLE.interior).setOrigin(0, 0).setScrollFactor(0).setDepth(base),
  );

  // torch glows + flames
  TORCHES.forEach(([tx, ty], i) => {
    const glow = scene.add
      .image(tx, ty - 6, TEMPLE.glow)
      .setScrollFactor(0)
      .setDepth(base + 1)
      .setTint(0xffa84a)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(3.4)
      .setAlpha(0.42);
    scene.tweens.add({
      targets: glow,
      alpha: { from: 0.3, to: 0.52 },
      scale: { from: 3.1, to: 3.7 },
      duration: 170 + i * 37,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    objects.push(glow);

    const flame = scene.add.particles(tx, ty, TEX.particle, {
      speedY: { min: -70, max: -35 },
      speedX: { min: -12, max: 12 },
      lifespan: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 0.95, end: 0 },
      tint: [0xffe08a, 0xff9a2a, 0xff5a2e],
      frequency: 38,
      blendMode: Phaser.BlendModes.ADD,
    });
    flame.setScrollFactor(0).setDepth(base + 2);
    objects.push(flame);
  });

  // moonlight pool on the floor
  const moon = scene.add
    .image(480, 470, TEMPLE.glow)
    .setScrollFactor(0)
    .setDepth(base + 1)
    .setTint(0x9cc4ff)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setScale(6.2, 1.4)
    .setAlpha(0.2);
  scene.tweens.add({
    targets: moon,
    alpha: 0.12,
    duration: 3200,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });
  objects.push(moon);

  // drifting dust in the moonbeam
  const dust = scene.add.particles(0, 0, TEX.particle, {
    x: { min: 300, max: 660 },
    y: { min: 140, max: 500 },
    speedY: { min: -8, max: 8 },
    speedX: { min: -10, max: 10 },
    lifespan: 7000,
    scale: { min: 0.15, max: 0.4 },
    alpha: { start: 0, end: 0.7, ease: 'Sine.easeInOut' },
    tint: 0xbfd8ff,
    frequency: 140,
    blendMode: Phaser.BlendModes.ADD,
  });
  dust.setScrollFactor(0).setDepth(base + 3);
  objects.push(dust);

  // low fog
  const fog = scene.add.graphics().setScrollFactor(0).setDepth(base + 4);
  fog.fillGradientStyle(0x8fa4c8, 0x8fa4c8, 0x8fa4c8, 0x8fa4c8, 0, 0, 0.32, 0.32);
  fog.fillRect(0, 400, W, 144);
  scene.tweens.add({
    targets: fog,
    alpha: 0.55,
    duration: 4200,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });
  objects.push(fog);

  // dark edges, drawn over the gameplay for mood
  objects.push(
    scene.add
      .image(0, 0, TEMPLE.vignette)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.effects - 2),
  );

  setInteriorVisible(objects, false);
  return objects;
}

export function setInteriorVisible(
  objects: Phaser.GameObjects.GameObject[],
  visible: boolean,
): void {
  for (const object of objects) {
    (object as Phaser.GameObjects.GameObject & { setVisible(v: boolean): unknown }).setVisible(
      visible,
    );
  }
}
