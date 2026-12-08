import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import { seededRandom } from '@/utils/math';
import type { Theme, ThemeName } from '@/types';

/**
 * Cheap parallax backdrop: layers of shapes at different scroll factors.
 * No downloaded assets — everything is drawn at runtime, so there are no
 * licensing questions and every colour comes from the theme.
 *
 * The `winter` theme gets its own richer backdrop (twilight sky, aurora,
 * snow-capped mountains, pine forest and two layers of falling snow).
 */
export function createBackground(
  scene: Phaser.Scene,
  theme: Theme,
  widthPx: number,
  name?: ThemeName | string,
): void {
  scene.cameras.main.setBackgroundColor(theme.sky);

  if (name === 'winter') {
    createWinterBackground(scene, theme, widthPx);
    return;
  }

  if (name === 'forest') {
    createForestBackground(scene, theme, widthPx);
    return;
  }

  // Sun / moon, pinned to the camera.
  const sun = scene.add
    .graphics()
    .setScrollFactor(0)
    .setDepth(DEPTH.hills - 1);
  sun.fillStyle(0xffffff, 0.18);
  sun.fillCircle(GAME.WIDTH - 150, 110, 80);
  sun.fillStyle(0xffffff, 0.3);
  sun.fillCircle(GAME.WIDTH - 150, 110, 52);

  const farWidth = widthPx * 0.25 + GAME.WIDTH;
  const far = scene.add.graphics().setScrollFactor(0.25).setDepth(DEPTH.hills);
  far.fillStyle(theme.hillFar, 1);
  for (let x = -80; x < farWidth + 200; x += 180) {
    far.fillEllipse(x, GAME.HEIGHT - 6, 340, 220);
  }

  const nearWidth = widthPx * 0.45 + GAME.WIDTH;
  const near = scene.add
    .graphics()
    .setScrollFactor(0.45)
    .setDepth(DEPTH.hills + 1);
  near.fillStyle(theme.hillNear, 1);
  for (let x = 40; x < nearWidth + 200; x += 240) {
    near.fillEllipse(x, GAME.HEIGHT + 18, 420, 210);
  }

  const cloudWidth = widthPx * 0.1 + GAME.WIDTH;
  const clouds = scene.add.graphics().setScrollFactor(0.1).setDepth(DEPTH.clouds);
  clouds.fillStyle(theme.cloud, 0.75);
  let seed = 3;
  for (let x = 0; x < cloudWidth + 300; x += 260) {
    const y = 70 + ((seed = (seed * 7 + 5) % 11) / 11) * 110;
    clouds.fillEllipse(x, y, 150, 34);
    clouds.fillEllipse(x + 50, y - 12, 100, 30);
  }
}

/* ------------------------------------------------------------------ forest */

/** A distant castle drawn as a flat silhouette. `variant` 2 is a ruin with a broken tower. */
function drawCastle(
  g: Phaser.GameObjects.Graphics,
  x: number,
  baseY: number,
  s: number,
  color: number,
  lit: number,
  variant: number,
): void {
  const wallW = 170 * s;
  const wallH = 64 * s;
  g.fillStyle(color, 1);

  // curtain wall + battlements
  g.fillRect(x - wallW / 2, baseY - wallH, wallW, wallH);
  const merlon = wallW / 19;
  for (let i = 0; i < 10; i++) {
    g.fillRect(x - wallW / 2 + i * 2 * merlon, baseY - wallH - 7 * s, merlon, 7 * s);
  }

  // tall keep in the middle
  const keepW = 46 * s;
  const keepH = 150 * s;
  g.fillRect(x - keepW / 2, baseY - keepH, keepW, keepH);
  g.fillRect(x - keepW / 2 - 4 * s, baseY - keepH, keepW + 8 * s, 8 * s);
  if (variant === 2) {
    // ruined top: jagged broken edge instead of a roof
    g.fillTriangle(x - keepW / 2, baseY - keepH, x - keepW / 4, baseY - keepH - 16 * s, x, baseY - keepH);
    g.fillTriangle(x, baseY - keepH, x + keepW / 5, baseY - keepH - 8 * s, x + keepW / 2, baseY - keepH);
  } else {
    g.fillTriangle(
      x - keepW / 2 - 6 * s,
      baseY - keepH,
      x,
      baseY - keepH - 50 * s,
      x + keepW / 2 + 6 * s,
      baseY - keepH,
    );
    // flag
    g.fillRect(x - 1, baseY - keepH - 66 * s, 2, 18 * s);
    g.fillTriangle(
      x + 1,
      baseY - keepH - 66 * s,
      x + 16 * s,
      baseY - keepH - 60 * s,
      x + 1,
      baseY - keepH - 54 * s,
    );
  }

  // flanking towers
  [-1, 1].forEach((side) => {
    const tw = 30 * s;
    const th = (side === 1 && variant === 2 ? 70 : 108) * s;
    const tx = x + side * (wallW / 2 - tw / 2);
    g.fillRect(tx - tw / 2, baseY - th, tw, th);
    g.fillRect(tx - tw / 2 - 3 * s, baseY - th, tw + 6 * s, 6 * s);
    if (!(side === 1 && variant === 2)) {
      g.fillTriangle(tx - tw / 2 - 5 * s, baseY - th, tx, baseY - th - 36 * s, tx + tw / 2 + 5 * s, baseY - th);
    } else {
      g.fillTriangle(tx - tw / 2, baseY - th, tx - 2 * s, baseY - th - 12 * s, tx + tw / 2, baseY - th);
    }
  });

  // warm windows
  g.fillStyle(lit, 0.9);
  g.fillRect(x - 3 * s, baseY - keepH + 30 * s, 6 * s, 10 * s);
  g.fillRect(x - 3 * s, baseY - keepH + 64 * s, 6 * s, 10 * s);
  g.fillRect(x - wallW / 2 + 6 * s, baseY - 80 * s, 5 * s, 9 * s);
  if (variant !== 2) g.fillRect(x + wallW / 2 - 11 * s, baseY - 80 * s, 5 * s, 9 * s);
}

function drawOak(
  g: Phaser.GameObjects.Graphics,
  x: number,
  baseY: number,
  h: number,
  trunk: number,
  leafDark: number,
  leafLight: number,
): void {
  const tw = Math.max(5, h * 0.09);
  g.fillStyle(trunk, 1);
  g.fillRect(x - tw / 2, baseY - h * 0.55, tw, h * 0.55);
  g.fillTriangle(x - tw * 1.3, baseY, x, baseY - h * 0.2, x + tw * 1.3, baseY);
  g.fillStyle(leafDark, 1);
  g.fillEllipse(x, baseY - h * 0.7, h * 0.62, h * 0.46);
  g.fillEllipse(x - h * 0.22, baseY - h * 0.6, h * 0.42, h * 0.34);
  g.fillEllipse(x + h * 0.22, baseY - h * 0.62, h * 0.42, h * 0.34);
  g.fillStyle(leafLight, 0.9);
  g.fillEllipse(x - h * 0.08, baseY - h * 0.78, h * 0.34, h * 0.2);
  g.fillEllipse(x + h * 0.18, baseY - h * 0.7, h * 0.24, h * 0.16);
}

function createForestBackground(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  const rand = seededRandom(23);
  const W = GAME.WIDTH;
  const H = GAME.HEIGHT;

  // 1. Golden-hour sky
  const sky = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.background);
  sky.fillGradientStyle(0x4f7fa6, 0x4f7fa6, 0x9cc4c2, 0x9cc4c2, 1);
  sky.fillRect(0, 0, W, H * 0.55);
  sky.fillGradientStyle(0x9cc4c2, 0x9cc4c2, 0xf2e3b5, 0xf2e3b5, 1);
  sky.fillRect(0, H * 0.55, W, H * 0.45);

  // 2. Low sun with a soft halo
  const sun = scene.add.graphics().setScrollFactor(0.02).setDepth(DEPTH.background + 1);
  sun.fillStyle(0xfff3c4, 0.14);
  sun.fillCircle(W * 0.74, 300, 150);
  sun.fillStyle(0xfff3c4, 0.26);
  sun.fillCircle(W * 0.74, 300, 92);
  sun.fillStyle(0xfff8dc, 1);
  sun.fillCircle(W * 0.74, 300, 46);

  // 3. Light shafts through the trees
  const rays = scene.add.graphics().setScrollFactor(0.05).setDepth(DEPTH.background + 2);
  rays.fillStyle(0xfff3c4, 0.07);
  [0.35, 0.5, 0.62, 0.8].forEach((f, i) => {
    rays.fillTriangle(W * f, 0, W * f + 70 + i * 14, H, W * f - 90 - i * 10, H);
  });
  scene.tweens.add({
    targets: rays,
    alpha: 0.5,
    duration: 3600,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });

  // 4. Far misty hills with distant castles (slowest parallax)
  const farWidth = widthPx * 0.12 + W;
  const far = scene.add.graphics().setScrollFactor(0.12).setDepth(DEPTH.hills);
  far.fillStyle(theme.hillFar, 1);
  for (let x = -100; x < farWidth + 260; x += 220) {
    far.fillEllipse(x, H - 90, 380, 190);
  }
  let n = 0;
  for (let x = 140; x < farWidth + 200; x += 520 + rand() * 120) {
    drawCastle(far, x, H - 150 - rand() * 12, 0.62 + rand() * 0.14, 0x8aa2b4, 0xffe3a0, n++ % 3);
  }

  // 5. Mid hills with a big old fortress on top
  const midWidth = widthPx * 0.26 + W;
  const mid = scene.add.graphics().setScrollFactor(0.26).setDepth(DEPTH.hills + 1);
  mid.fillStyle(theme.hillNear, 1);
  for (let x = 0; x < midWidth + 300; x += 300) {
    mid.fillEllipse(x, H + 10, 560, 300);
  }
  n = 1;
  for (let x = 260; x < midWidth + 300; x += 900 + rand() * 200) {
    drawCastle(mid, x, H - 168, 1.0 + rand() * 0.2, 0x56706f, 0xffd98a, n++ % 3);
  }
  // pine and oak silhouettes between the castles
  for (let x = -20; x < midWidth + 100; x += 46 + rand() * 40) {
    drawOak(mid, x, H - 20, 70 + rand() * 50, 0x35402f, 0x3f6b4a, 0x5a8a54);
  }

  // 6. Forest on both sides of the road
  const treeWidth = widthPx * 0.45 + W;
  const trees = scene.add.graphics().setScrollFactor(0.45).setDepth(DEPTH.hills + 2);
  for (let x = -30; x < treeWidth + 120; x += 58 + rand() * 60) {
    drawOak(trees, x, H + 4, 150 + rand() * 90, 0x3b2a1c, 0x244a30, 0x3a6e40);
  }

  // 7. A few close, thick trunks framing the road
  const closeWidth = widthPx * 0.7 + W;
  const close = scene.add.graphics().setScrollFactor(0.7).setDepth(DEPTH.hills + 3);
  for (let x = 120; x < closeWidth + 100; x += 300 + rand() * 260) {
    const tw = 28 + rand() * 18;
    close.fillStyle(0x2c2016, 1);
    close.fillRect(x - tw / 2, 0, tw, H);
    close.fillStyle(0x3b2a1c, 1);
    close.fillRect(x - tw / 2, 0, tw * 0.35, H);
    close.fillStyle(0x1f4228, 1);
    close.fillEllipse(x, 10, tw * 5.2, 130);
    close.fillEllipse(x - tw * 1.6, 40, tw * 3.2, 90);
    close.fillEllipse(x + tw * 1.7, 36, tw * 3.2, 86);
    close.fillStyle(0x347a3e, 0.75);
    close.fillEllipse(x - tw * 0.4, 6, tw * 2.8, 46);
  }

  // 8. Ground mist
  const mist = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.hills + 4);
  mist.fillGradientStyle(0xf2e3b5, 0xf2e3b5, 0xf2e3b5, 0xf2e3b5, 0, 0, 0.38, 0.38);
  mist.fillRect(0, H - 190, W, 190);

  // 9. Falling leaves drifting past the camera
  const leaves = scene.add.particles(0, 0, TEX.particle, {
    x: { min: 0, max: W + 120 },
    y: -12,
    lifespan: 9000,
    speedY: { min: 30, max: 62 },
    speedX: { min: -50, max: -8 },
    scale: { min: 0.35, max: 0.75 },
    alpha: { min: 0.55, max: 0.95 },
    rotate: { min: 0, max: 360 },
    tint: [0xd98a2b, 0xb8452c, 0xe0b84a, 0x7aa84b],
    frequency: 220,
    quantity: 1,
    advance: 8000,
  });
  leaves.setScrollFactor(0).setDepth(DEPTH.hills + 5);
}

/* ------------------------------------------------------------------ winter */

function createWinterBackground(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  const rand = seededRandom(11);
  const W = GAME.WIDTH;
  const H = GAME.HEIGHT;

  // 1. Twilight sky gradient, pinned to the camera.
  const sky = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.background);
  sky.fillGradientStyle(0x0d1b3a, 0x0d1b3a, 0x4d7fb0, 0x4d7fb0, 1);
  sky.fillRect(0, 0, W, H * 0.62);
  sky.fillGradientStyle(0x4d7fb0, 0x4d7fb0, 0xcfe8f7, 0xcfe8f7, 1);
  sky.fillRect(0, H * 0.62, W, H * 0.38);

  // 2. Twinkling stars.
  const stars = scene.add.graphics().setScrollFactor(0.02).setDepth(DEPTH.background + 1);
  for (let i = 0; i < 70; i++) {
    const x = rand() * W;
    const y = rand() * H * 0.5;
    stars.fillStyle(0xffffff, 0.35 + rand() * 0.6);
    stars.fillCircle(x, y, rand() < 0.15 ? 1.8 : 1);
  }
  scene.tweens.add({
    targets: stars,
    alpha: 0.55,
    duration: 2200,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });

  // 3. Aurora ribbons.
  const aurora = scene.add.graphics().setScrollFactor(0.04).setDepth(DEPTH.background + 2);
  const ribbons: Array<{ color: number; y: number; alpha: number }> = [
    { color: 0x4dffb8, y: 110, alpha: 0.13 },
    { color: 0x6fb7ff, y: 150, alpha: 0.1 },
    { color: 0xb086ff, y: 190, alpha: 0.07 },
  ];
  for (const ribbon of ribbons) {
    aurora.fillStyle(ribbon.color, ribbon.alpha);
    aurora.beginPath();
    aurora.moveTo(-20, ribbon.y);
    for (let x = -20; x <= W + 20; x += 20) {
      aurora.lineTo(x, ribbon.y + Math.sin(x / 90 + ribbon.y) * 22);
    }
    for (let x = W + 20; x >= -20; x -= 20) {
      aurora.lineTo(x, ribbon.y + 70 + Math.sin(x / 70 + ribbon.y) * 26);
    }
    aurora.closePath();
    aurora.fillPath();
  }
  scene.tweens.add({
    targets: aurora,
    alpha: 0.45,
    duration: 3400,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });

  // 4. Moon with a soft halo.
  const moon = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.background + 3);
  moon.fillStyle(0xdff3ff, 0.1);
  moon.fillCircle(W - 150, 105, 92);
  moon.fillStyle(0xdff3ff, 0.18);
  moon.fillCircle(W - 150, 105, 62);
  moon.fillStyle(0xf6fbff, 1);
  moon.fillCircle(W - 150, 105, 36);
  moon.fillStyle(0xd3e4f2, 0.8);
  moon.fillCircle(W - 162, 98, 7);
  moon.fillCircle(W - 138, 116, 5);

  // 5. Far snow-capped mountains.
  const farWidth = widthPx * 0.2 + W;
  const mountains = scene.add.graphics().setScrollFactor(0.2).setDepth(DEPTH.hills);
  for (let x = -120; x < farWidth + 240; x += 230) {
    const peak = 190 + rand() * 120;
    const half = 150 + rand() * 40;
    const baseY = H + 10;
    mountains.fillStyle(theme.hillFar, 1);
    mountains.fillTriangle(x - half, baseY, x, baseY - peak, x + half, baseY);
    // shaded flank
    mountains.fillStyle(0x56739b, 1);
    mountains.fillTriangle(x, baseY - peak, x + half, baseY, x + half * 0.15, baseY);
    // snow cap
    const t = 0.32;
    mountains.fillStyle(0xf4fbff, 1);
    mountains.fillTriangle(
      x - half * t,
      baseY - peak * (1 - t),
      x,
      baseY - peak,
      x + half * t,
      baseY - peak * (1 - t),
    );
    mountains.fillStyle(0xc5def2, 1);
    mountains.fillTriangle(
      x,
      baseY - peak,
      x + half * t,
      baseY - peak * (1 - t),
      x + half * 0.05,
      baseY - peak * (1 - t * 0.55),
    );
  }

  // 6. Rolling snowy hills.
  const hillWidth = widthPx * 0.38 + W;
  const hills = scene.add.graphics().setScrollFactor(0.38).setDepth(DEPTH.hills + 1);
  hills.fillStyle(0xb7d2ea, 1);
  for (let x = 0; x < hillWidth + 300; x += 260) {
    hills.fillEllipse(x, H + 30, 460, 230);
  }
  hills.fillStyle(theme.hillNear, 1);
  for (let x = 120; x < hillWidth + 300; x += 300) {
    hills.fillEllipse(x, H + 50, 420, 190);
  }

  // 7. Pine forest silhouette.
  const forestWidth = widthPx * 0.58 + W;
  const forest = scene.add.graphics().setScrollFactor(0.58).setDepth(DEPTH.hills + 2);
  for (let x = -20; x < forestWidth + 80; x += 38 + rand() * 42) {
    const height = 62 + rand() * 62;
    const width = height * 0.52;
    const baseY = H - 18 + rand() * 18;
    // trunk
    forest.fillStyle(0x2b2a3a, 1);
    forest.fillRect(x - 2.5, baseY - 6, 5, 8);
    // three stacked tiers
    for (let tier = 0; tier < 3; tier++) {
      const tierW = width * (1 - tier * 0.26);
      const tierBottom = baseY - 4 - tier * height * 0.26;
      const tierTop = tierBottom - height * 0.42;
      forest.fillStyle(0x1f4750, 1);
      forest.fillTriangle(x - tierW / 2, tierBottom, x, tierTop, x + tierW / 2, tierBottom);
      forest.fillStyle(0xf2faff, 1);
      forest.fillTriangle(
        x - tierW * 0.3,
        tierBottom - (tierBottom - tierTop) * 0.45,
        x,
        tierTop,
        x + tierW * 0.3,
        tierBottom - (tierBottom - tierTop) * 0.45,
      );
    }
  }

  // 8. Falling snow: a slow, dim layer behind the level and a bright,
  //    windy layer in front of it. Both are pinned to the camera.
  const farSnow = scene.add.particles(0, 0, TEX.particle, {
    x: { min: 0, max: W },
    y: -12,
    lifespan: 11500,
    speedY: { min: 28, max: 62 },
    speedX: { min: -22, max: 10 },
    scale: { min: 0.22, max: 0.5 },
    alpha: { min: 0.35, max: 0.7 },
    frequency: 70,
    quantity: 1,
    advance: 9000,
  });
  farSnow.setScrollFactor(0).setDepth(DEPTH.hills + 3);

  const nearSnow = scene.add.particles(0, 0, TEX.particle, {
    x: { min: 0, max: W + 160 },
    y: -12,
    lifespan: 5600,
    speedY: { min: 95, max: 165 },
    speedX: { min: -85, max: -25 },
    scale: { min: 0.45, max: 0.95 },
    alpha: { min: 0.55, max: 0.95 },
    frequency: 55,
    quantity: 1,
    advance: 5000,
  });
  nearSnow.setScrollFactor(0).setDepth(DEPTH.effects + 1);
}
