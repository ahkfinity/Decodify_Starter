import Phaser from 'phaser';
import { circle, makeCanvas, rounded, type Ctx } from '@/core/textures';
import { seededRandom } from '@/utils/math';

/**
 * Art for level 1-3, "The Three Sealed Boxes": the forest road, the castle
 * gate, the temple room and everything in the puzzle. Like the rest of the
 * starter, every sprite is drawn at runtime with the canvas API, so there are
 * no files to download and every pixel can be changed here.
 */

export const TEMPLE = {
  boxBroken: 'box-broken',
  boxSilent: 'box-silent',
  boxLight: 'box-light',
  doorLocked: 'door-locked',
  doorOpen: 'door-open',
  gate: 'castle-gate',
  parchment: 'map-parchment',
  tileStoneTop: 'tile-stone-top',
  tileStone: 'tile-stone',
  tileRoadTop: 'tile-road-top',
  tileRoad: 'tile-road',
  glow: 'glow-radial',
  vignette: 'vignette',
  interior: 'castle-interior',
} as const;

export type BoxKind = 'broken' | 'silent' | 'light';

export const BOX_TEXTURE: Record<BoxKind, string> = {
  broken: TEMPLE.boxBroken,
  silent: TEMPLE.boxSilent,
  light: TEMPLE.boxLight,
};

/** One frame of a box sheet. Frame 0 = closed, frame 1 = opened. */
export const BOX_FRAME = { width: 64, height: 56 } as const;
export const GATE_FRAME = { width: 160, height: 176 } as const;
export const PLATFORM_HEIGHT = 28;

/* ------------------------------------------------------------------ boxes */

interface ChestPalette {
  body: string;
  bodyLight: string;
  lid: string;
  lidDark: string;
  metal: string;
  glow: string;
  glowSoft: string;
}

const PALETTES: Record<BoxKind, ChestPalette> = {
  broken: {
    body: '#5d5866',
    bodyLight: '#7b7587',
    lid: '#6b6575',
    lidDark: '#3b3643',
    metal: '#2e2b33',
    glow: '#ff7a59',
    glowSoft: 'rgba(255, 122, 89, ',
  },
  silent: {
    body: '#4c5f70',
    bodyLight: '#6a8196',
    lid: '#586d80',
    lidDark: '#2c3a47',
    metal: '#26303a',
    glow: '#7cc4ff',
    glowSoft: 'rgba(124, 196, 255, ',
  },
  light: {
    body: '#7d6c43',
    bodyLight: '#a38f5a',
    lid: '#8d7a4c',
    lidDark: '#4d4128',
    metal: '#3a301c',
    glow: '#ffd166',
    glowSoft: 'rgba(255, 209, 102, ',
  },
};

/** The three magic symbols. Drawn big enough to read at a glance. */
function drawSymbol(ctx: Ctx, kind: BoxKind, cx: number, cy: number, color: string, lit: boolean): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = lit ? 8 : 2;

  if (kind === 'broken') {
    // a stone ring split by a lightning-shaped crack
    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, Math.PI * 0.18, Math.PI * 1.32);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 1, cy - 10);
    ctx.lineTo(cx + 3.5, cy - 4);
    ctx.lineTo(cx - 2.5, cy - 0.5);
    ctx.lineTo(cx + 3, cy + 4.5);
    ctx.lineTo(cx - 0.5, cy + 10);
    ctx.stroke();
    // loose shards
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy - 6);
    ctx.lineTo(cx + 11, cy - 4);
    ctx.lineTo(cx + 8.5, cy - 2);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'silent') {
    // a bell crossed out: no sound
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy + 4);
    ctx.quadraticCurveTo(cx - 6.5, cy - 7, cx, cy - 7.5);
    ctx.quadraticCurveTo(cx + 6.5, cy - 7, cx + 6, cy + 4);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 4);
    ctx.lineTo(cx + 8, cy + 4);
    ctx.stroke();
    circle(ctx, cx, cy + 7.5, 1.8);
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 10);
    ctx.lineTo(cx + 10, cy + 10);
    ctx.stroke();
  } else {
    // a radiant sun
    circle(ctx, cx, cy, 3.8);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const inner = 6.5;
      const outer = i % 2 === 0 ? 11 : 9;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawChest(ctx: Ctx, kind: BoxKind, open: boolean, ox: number): void {
  const p = PALETTES[kind];

  // ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(ox + 32, 53, 27, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (open) {
    // the lid, standing open behind the chest
    ctx.fillStyle = p.lidDark;
    rounded(ctx, ox + 7, 2, 50, 24, 7);
    ctx.fill();
    ctx.fillStyle = '#17120f';
    rounded(ctx, ox + 11, 6, 42, 16, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(ox + 13, 8, 38, 2);

    // light pouring out of the open chest
    const beam = ctx.createLinearGradient(0, 30, 0, 4);
    beam.addColorStop(0, p.glowSoft + '0.85)');
    beam.addColorStop(1, p.glowSoft + '0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(ox + 11, 30);
    ctx.lineTo(ox + 53, 30);
    ctx.lineTo(ox + 60, 0);
    ctx.lineTo(ox + 4, 0);
    ctx.closePath();
    ctx.fill();
  }

  // chest body
  ctx.fillStyle = p.body;
  rounded(ctx, ox + 5, 26, 54, 26, 4);
  ctx.fill();
  ctx.fillStyle = p.bodyLight;
  ctx.fillRect(ox + 7, 28, 50, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.fillRect(ox + 7, 46, 50, 5);
  // stone block seams
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(ox + 31, 32, 2, 8);
  ctx.fillRect(ox + 20, 41, 2, 6);
  ctx.fillRect(ox + 42, 41, 2, 6);

  // metal straps + rivets
  ctx.fillStyle = p.metal;
  ctx.fillRect(ox + 11, 26, 5, 26);
  ctx.fillRect(ox + 48, 26, 5, 26);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  [30, 47].forEach((y) => {
    ctx.fillRect(ox + 12.5, y, 2, 2);
    ctx.fillRect(ox + 49.5, y, 2, 2);
  });

  if (!open) {
    // closed lid
    ctx.fillStyle = p.lid;
    rounded(ctx, ox + 3, 11, 58, 20, 9);
    ctx.fill();
    ctx.fillStyle = p.bodyLight;
    rounded(ctx, ox + 6, 12, 52, 5, 3);
    ctx.fill();
    ctx.fillStyle = p.metal;
    ctx.fillRect(ox + 11, 14, 5, 17);
    ctx.fillRect(ox + 48, 14, 5, 17);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = 1.5;
    rounded(ctx, ox + 3, 11, 58, 20, 9);
    ctx.stroke();
  } else {
    // glowing rim of the open chest
    ctx.fillStyle = p.glow;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(ox + 8, 26, 48, 3);
    ctx.globalAlpha = 1;
  }

  // lock plate carrying the symbol
  ctx.fillStyle = '#1d1816';
  rounded(ctx, ox + 21, 29, 22, 22, 5);
  ctx.fill();
  ctx.strokeStyle = p.metal;
  ctx.lineWidth = 2;
  rounded(ctx, ox + 21, 29, 22, 22, 5);
  ctx.stroke();
  ctx.strokeStyle = open ? p.glow : 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  rounded(ctx, ox + 23.5, 31.5, 17, 17, 4);
  ctx.stroke();

  drawSymbol(ctx, kind, ox + 32, 40, p.glow, open);
}

/* ---------------------------------------------------------------- the door */

function drawTempleDoor(ctx: Ctx, open: boolean): void {
  ctx.clearRect(0, 0, 64, 96);

  // stone arch
  ctx.fillStyle = '#5a5262';
  ctx.beginPath();
  ctx.moveTo(2, 96);
  ctx.lineTo(2, 38);
  ctx.quadraticCurveTo(2, 2, 32, 2);
  ctx.quadraticCurveTo(62, 2, 62, 38);
  ctx.lineTo(62, 96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a7189';
  ctx.fillRect(2, 38, 3, 58);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fillRect(59, 38, 3, 58);

  // opening
  ctx.beginPath();
  ctx.moveTo(10, 96);
  ctx.lineTo(10, 40);
  ctx.quadraticCurveTo(10, 12, 32, 12);
  ctx.quadraticCurveTo(54, 12, 54, 40);
  ctx.lineTo(54, 96);
  ctx.closePath();

  if (open) {
    const light = ctx.createLinearGradient(0, 12, 0, 96);
    light.addColorStop(0, '#fff6cf');
    light.addColorStop(0.55, '#ffd98a');
    light.addColorStop(1, '#7ef2d0');
    ctx.fillStyle = light;
    ctx.fill();
    // doors swung wide
    ctx.fillStyle = '#3a2819';
    ctx.fillRect(10, 40, 5, 56);
    ctx.fillRect(49, 40, 5, 56);
    // light rays
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.moveTo(32, 30);
    ctx.lineTo(22, 96);
    ctx.lineTo(28, 96);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(32, 30);
    ctx.lineTo(42, 96);
    ctx.lineTo(36, 96);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#4a3322';
    ctx.fill();
    ctx.save();
    ctx.clip();
    // planks
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    for (let x = 16; x < 54; x += 8) ctx.fillRect(x, 12, 1, 84);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    for (let x = 12; x < 54; x += 8) ctx.fillRect(x, 12, 2, 84);
    // iron bands
    ctx.fillStyle = '#25232b';
    ctx.fillRect(10, 36, 44, 5);
    ctx.fillRect(10, 66, 44, 5);
    // centre seam
    ctx.fillStyle = '#120d09';
    ctx.fillRect(31, 12, 2, 84);
    ctx.restore();

    // chain + padlock
    ctx.strokeStyle = '#9aa0ab';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, 44);
    ctx.lineTo(54, 62);
    ctx.moveTo(54, 44);
    ctx.lineTo(10, 62);
    ctx.stroke();
    ctx.fillStyle = '#6b6f78';
    rounded(ctx, 24, 48, 16, 14, 3);
    ctx.fill();
    ctx.strokeStyle = '#9aa0ab';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(32, 48, 5, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#ff3b5c';
    circle(ctx, 32, 55, 2.2);
    ctx.fill();
  }

  // three runes on the arch (red = sealed, teal = awake)
  const runeColor = open ? '#7ef2d0' : '#ff3b5c';
  ctx.fillStyle = runeColor;
  ctx.shadowColor = runeColor;
  ctx.shadowBlur = 6;
  [20, 32, 44].forEach((x, i) => {
    ctx.beginPath();
    ctx.moveTo(x, 4 + (i === 1 ? 0 : 3));
    ctx.lineTo(x + 3, 9 + (i === 1 ? 0 : 3));
    ctx.lineTo(x, 14 + (i === 1 ? 0 : 3));
    ctx.lineTo(x - 3, 9 + (i === 1 ? 0 : 3));
    ctx.closePath();
    ctx.fill();
  });
  ctx.shadowBlur = 0;

  // moss + vines on the frame
  ctx.fillStyle = '#4a7a38';
  ctx.fillRect(2, 86, 10, 10);
  ctx.fillRect(52, 88, 10, 8);
  ctx.fillStyle = '#6aa04a';
  ctx.fillRect(2, 86, 10, 3);
  ctx.fillRect(52, 88, 10, 3);
  ctx.strokeStyle = '#3d6a2c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(6, 40);
  ctx.quadraticCurveTo(2, 56, 7, 74);
  ctx.moveTo(58, 34);
  ctx.quadraticCurveTo(62, 52, 57, 68);
  ctx.stroke();
}

/* ---------------------------------------------------------- the castle gate */

function drawBricks(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  for (let row = 0; row * 9 < h; row++) {
    ctx.fillRect(x, y + row * 9, w, 1);
    const off = row % 2 === 0 ? 0 : 7;
    for (let bx = x + off; bx < x + w; bx += 14) ctx.fillRect(bx, y + row * 9, 1, 9);
  }
}

function drawGate(ctx: Ctx, open: boolean, ox: number): void {
  const stone = '#6f6b78';
  const stoneDark = '#55515f';

  // ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(ox + 80, 174, 78, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // central wall
  ctx.fillStyle = stone;
  ctx.fillRect(ox + 40, 62, 80, 114);
  drawBricks(ctx, ox + 40, 62, 80, 114);
  ctx.fillStyle = stoneDark;
  for (let i = 0; i < 6; i++) ctx.fillRect(ox + 40 + i * 14, 52, 9, 10);

  // towers
  const tower = (tx: number, top: number): void => {
    ctx.fillStyle = stone;
    ctx.fillRect(tx, top, 44, 176 - top);
    drawBricks(ctx, tx, top, 44, 176 - top);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(tx, top, 4, 176 - top);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(tx + 40, top, 4, 176 - top);
    // overhang
    ctx.fillStyle = stoneDark;
    ctx.fillRect(tx - 3, top, 50, 7);
    // conical roof
    ctx.fillStyle = '#7b3a42';
    ctx.beginPath();
    ctx.moveTo(tx - 6, top);
    ctx.lineTo(tx + 22, top - 38);
    ctx.lineTo(tx + 50, top);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a24c56';
    ctx.beginPath();
    ctx.moveTo(tx - 6, top);
    ctx.lineTo(tx + 22, top - 38);
    ctx.lineTo(tx + 14, top);
    ctx.closePath();
    ctx.fill();
    // flag
    ctx.strokeStyle = '#3a2a22';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx + 22, top - 38);
    ctx.lineTo(tx + 22, top - 52);
    ctx.stroke();
    ctx.fillStyle = '#e24b5c';
    ctx.beginPath();
    ctx.moveTo(tx + 22, top - 52);
    ctx.lineTo(tx + 36, top - 47);
    ctx.lineTo(tx + 22, top - 42);
    ctx.closePath();
    ctx.fill();
    // arrow slits + lit window
    ctx.fillStyle = '#16121b';
    ctx.fillRect(tx + 19, top + 26, 6, 18);
    ctx.fillRect(tx + 19, top + 70, 6, 18);
    ctx.fillStyle = 'rgba(255, 200, 110, 0.85)';
    ctx.fillRect(tx + 20, top + 30, 4, 10);
  };
  tower(ox + 2, 52);
  tower(ox + 114, 66);

  // gate arch + opening (centre of the frame is x = ox + 80)
  ctx.fillStyle = stoneDark;
  ctx.beginPath();
  ctx.moveTo(ox + 52, 176);
  ctx.lineTo(ox + 52, 108);
  ctx.quadraticCurveTo(ox + 52, 72, ox + 80, 72);
  ctx.quadraticCurveTo(ox + 108, 72, ox + 108, 108);
  ctx.lineTo(ox + 108, 176);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(ox + 58, 176);
  ctx.lineTo(ox + 58, 110);
  ctx.quadraticCurveTo(ox + 58, 80, ox + 80, 80);
  ctx.quadraticCurveTo(ox + 102, 80, ox + 102, 110);
  ctx.lineTo(ox + 102, 176);
  ctx.closePath();

  if (open) {
    const inside = ctx.createLinearGradient(0, 80, 0, 176);
    inside.addColorStop(0, '#0b0710');
    inside.addColorStop(0.7, '#1a1020');
    inside.addColorStop(1, '#6a4a28');
    ctx.fillStyle = inside;
    ctx.fill();
    // door leaves swung open
    ctx.fillStyle = '#3d2a1b';
    ctx.fillRect(ox + 58, 112, 6, 64);
    ctx.fillRect(ox + 96, 112, 6, 64);
    // warm glow from within
    ctx.fillStyle = 'rgba(255, 190, 100, 0.22)';
    ctx.fillRect(ox + 64, 150, 32, 26);
  } else {
    ctx.fillStyle = '#4c3424';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    for (let x = ox + 62; x < ox + 102; x += 8) ctx.fillRect(x, 80, 1, 96);
    ctx.fillStyle = '#25232b';
    ctx.fillRect(ox + 58, 112, 44, 6);
    ctx.fillRect(ox + 58, 142, 44, 6);
    ctx.fillStyle = '#120d09';
    ctx.fillRect(ox + 79, 80, 2, 96);
    ctx.restore();
    ctx.fillStyle = '#c9a04a';
    circle(ctx, ox + 74, 150, 3);
    ctx.fill();
    circle(ctx, ox + 86, 150, 3);
    ctx.fill();
  }
  // keystone
  ctx.fillStyle = '#8a8496';
  ctx.beginPath();
  ctx.moveTo(ox + 72, 72);
  ctx.lineTo(ox + 88, 72);
  ctx.lineTo(ox + 85, 84);
  ctx.lineTo(ox + 75, 84);
  ctx.closePath();
  ctx.fill();

  // wall torches
  [ox + 46, ox + 114].forEach((tx) => {
    ctx.fillStyle = '#2a2420';
    ctx.fillRect(tx - 1, 120, 3, 12);
    ctx.fillStyle = '#ff8a2a';
    ctx.beginPath();
    ctx.ellipse(tx + 0.5, 117, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(tx + 0.5, 118, 2, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // moss at the foot of the wall
  ctx.fillStyle = '#4a7a38';
  for (let x = ox + 2; x < ox + 158; x += 9) {
    ctx.fillRect(x, 170, 6, 6);
  }
  ctx.fillStyle = '#6aa04a';
  for (let x = ox + 4; x < ox + 158; x += 14) {
    ctx.fillRect(x, 169, 4, 3);
  }
}

/* ------------------------------------------------------------- the map prop */

function drawParchment(ctx: Ctx): void {
  const W = 600;
  const H = 400;
  const rand = seededRandom(5);
  ctx.clearRect(0, 0, W, H);

  // ragged outline
  const pts: Array<[number, number]> = [];
  for (let x = 0; x <= W; x += 20) pts.push([x, 6 + rand() * 9]);
  for (let y = 0; y <= H; y += 20) pts.push([W - 6 - rand() * 9, y]);
  for (let x = W; x >= 0; x -= 20) pts.push([x, H - 6 - rand() * 9]);
  for (let y = H; y >= 0; y -= 20) pts.push([6 + rand() * 9, y]);

  const outline = (): void => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const [px, py] of pts) ctx.lineTo(px, py);
    ctx.closePath();
  };

  const paper = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.62);
  paper.addColorStop(0, '#ecd9a8');
  paper.addColorStop(0.65, '#d6b983');
  paper.addColorStop(1, '#a87a44');
  outline();
  ctx.fillStyle = paper;
  ctx.fill();

  ctx.save();
  outline();
  ctx.clip();

  // stains and fibres
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = `rgba(110, 70, 30, ${0.04 + rand() * 0.07})`;
    ctx.beginPath();
    ctx.ellipse(rand() * W, rand() * H, 10 + rand() * 38, 8 + rand() * 24, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(110, 70, 30, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 70; i++) {
    const x = rand() * W;
    const y = rand() * H;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 24, y + (rand() - 0.5) * 8);
    ctx.stroke();
  }

  // fold creases
  [W / 3, (2 * W) / 3].forEach((x) => {
    ctx.fillStyle = 'rgba(70, 40, 15, 0.14)';
    ctx.fillRect(x, 0, 2, H);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(x + 2, 0, 1, H);
  });
  ctx.fillStyle = 'rgba(70, 40, 15, 0.14)';
  ctx.fillRect(0, H / 2, W, 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(0, H / 2 + 2, W, 1);

  // burnt edges
  outline();
  ctx.strokeStyle = 'rgba(70, 32, 10, 0.55)';
  ctx.lineWidth = 22;
  ctx.stroke();
  ctx.restore();

  // inked border
  ctx.strokeStyle = 'rgba(88, 52, 22, 0.75)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(26, 26, W - 52, H - 52);
  ctx.lineWidth = 1;
  ctx.strokeRect(33, 33, W - 66, H - 66);
  // corner diamonds
  ctx.fillStyle = 'rgba(88, 52, 22, 0.75)';
  [
    [26, 26],
    [W - 26, 26],
    [26, H - 26],
    [W - 26, H - 26],
  ].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x + 7, y);
    ctx.lineTo(x, y + 7);
    ctx.lineTo(x - 7, y);
    ctx.closePath();
    ctx.fill();
  });

  // compass rose
  const cx = W - 88;
  const cy = H - 82;
  ctx.strokeStyle = 'rgba(88, 52, 22, 0.8)';
  ctx.fillStyle = 'rgba(88, 52, 22, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy - 34);
  ctx.lineTo(cx + 6, cy);
  ctx.lineTo(cx, cy + 34);
  ctx.lineTo(cx - 6, cy);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy);
  ctx.lineTo(cx, cy - 5);
  ctx.lineTo(cx + 34, cy);
  ctx.lineTo(cx, cy + 5);
  ctx.closePath();
  ctx.globalAlpha = 0.55;
  ctx.fill();
  ctx.globalAlpha = 1;

  // little route sketch: trees, a path and an X
  ctx.strokeStyle = 'rgba(88, 52, 22, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(62, H - 70);
  ctx.bezierCurveTo(110, H - 120, 150, H - 40, 200, H - 84);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(206, H - 92);
  ctx.lineTo(220, H - 76);
  ctx.moveTo(220, H - 92);
  ctx.lineTo(206, H - 76);
  ctx.stroke();
  ctx.fillStyle = 'rgba(88, 52, 22, 0.45)';
  [
    [84, H - 112],
    [128, H - 60],
    [170, H - 118],
  ].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.moveTo(x, y - 12);
    ctx.lineTo(x + 7, y + 2);
    ctx.lineTo(x - 7, y + 2);
    ctx.closePath();
    ctx.fill();
  });
}

/* --------------------------------------------------------------------- tiles */

function drawRoadFill(ctx: Ctx): void {
  const rand = seededRandom(41);
  ctx.fillStyle = '#5d4630';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.fillRect(0, 22, 32, 10);
  ctx.fillStyle = '#7a6850';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(Math.floor(rand() * 26), 6 + Math.floor(rand() * 22), 3 + Math.floor(rand() * 3), 2);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 8 + Math.floor(rand() * 20), 3, 2);
  }
  // tree roots
  ctx.strokeStyle = 'rgba(40, 26, 14, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.quadraticCurveTo(10, 16, 16, 24);
  ctx.quadraticCurveTo(22, 30, 32, 26);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawRoadTop(ctx: Ctx): void {
  drawRoadFill(ctx);
  const rand = seededRandom(43);

  // packed dirt surface
  ctx.fillStyle = '#a58459';
  ctx.fillRect(0, 0, 32, 9);
  ctx.fillStyle = '#c4a173';
  ctx.fillRect(0, 0, 32, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.fillRect(0, 9, 32, 2);

  // wheel ruts
  ctx.fillStyle = 'rgba(70, 48, 24, 0.35)';
  ctx.fillRect(0, 5, 32, 1);

  // pebbles
  ctx.fillStyle = '#8c7a62';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(2 + Math.floor(rand() * 26), 2 + Math.floor(rand() * 5), 2, 1);
  }

  // fallen leaves
  const leaves = ['#d98a2b', '#b8452c', '#e0b84a'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = leaves[i % leaves.length];
    ctx.fillRect(2 + Math.floor(rand() * 26), 1 + Math.floor(rand() * 6), 3, 2);
  }

  // grass tufts along the verge
  ctx.fillStyle = '#58903f';
  [3, 12, 22, 28].forEach((x) => {
    ctx.fillRect(x, 0, 1, 3);
    ctx.fillRect(x + 1, 1, 1, 2);
  });
}

function drawStoneFill(ctx: Ctx): void {
  const rand = seededRandom(51);
  ctx.fillStyle = '#2a2632';
  ctx.fillRect(0, 0, 32, 32);
  for (let row = 0; row < 4; row++) {
    const off = row % 2 === 0 ? 0 : 8;
    for (let x = -8 + off; x < 32; x += 16) {
      const shade = 52 + Math.floor(rand() * 18);
      ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade + 10})`;
      ctx.fillRect(Math.max(0, x) + 1, row * 8 + 1, 14 - (x < 0 ? -x : 0), 6);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(Math.max(0, x) + 1, row * 8 + 1, 14, 1);
    }
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.fillRect(0, 28, 32, 4);
  // faint moss bleed
  ctx.fillStyle = 'rgba(80, 130, 60, 0.18)';
  ctx.fillRect(Math.floor(rand() * 18), 14 + Math.floor(rand() * 10), 10, 3);
}

function drawStoneTop(ctx: Ctx): void {
  drawStoneFill(ctx);
  // moss carpet with a wavy lower edge
  ctx.fillStyle = '#4c7d38';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(32, 0);
  ctx.lineTo(32, 7);
  ctx.quadraticCurveTo(26, 12, 20, 7);
  ctx.quadraticCurveTo(14, 4, 8, 8);
  ctx.quadraticCurveTo(4, 11, 0, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#76b04a';
  ctx.fillRect(0, 0, 32, 3);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(4, 1, 6, 1);
  ctx.fillRect(20, 1, 5, 1);
  // little glowing mushrooms
  ctx.fillStyle = '#7ef2d0';
  ctx.fillRect(25, 2, 2, 2);
}

/* -------------------------------------------------------- floating platforms */

function drawStonePlatform(ctx: Ctx, width: number, height: number): void {
  const rand = seededRandom(width + 7);
  ctx.clearRect(0, 0, width, height);

  // slab body
  ctx.fillStyle = '#58536a';
  rounded(ctx, 0, 5, width, height - 10, 5);
  ctx.fill();

  // bricks
  for (let row = 0; row < 2; row++) {
    const y = 8 + row * 8;
    const off = row === 0 ? 0 : 14;
    for (let x = -off; x < width; x += 28) {
      const shade = 78 + Math.floor(rand() * 20);
      ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade + 14})`;
      ctx.fillRect(Math.max(1, x + 1), y, 26 - (x < 0 ? -x : 0), 7);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(Math.max(1, x + 1), y, 26, 1);
    }
  }
  // cracks
  ctx.strokeStyle = 'rgba(20, 16, 30, 0.55)';
  ctx.lineWidth = 1;
  for (let i = 0; i < Math.max(1, Math.floor(width / 96)); i++) {
    const x = 16 + rand() * (width - 32);
    ctx.beginPath();
    ctx.moveTo(x, 8);
    ctx.lineTo(x + 3, 14);
    ctx.lineTo(x - 2, 19);
    ctx.stroke();
  }
  // underside shade
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.fillRect(2, height - 10, width - 4, 5);

  // mossy top
  ctx.fillStyle = '#4c7d38';
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(width, 2);
  ctx.lineTo(width, 9);
  for (let x = width; x >= 0; x -= 10) {
    ctx.lineTo(x, 9 + (rand() < 0.5 ? 4 : 1));
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#78b24c';
  rounded(ctx, 0, 0, width, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(6, 1, width * 0.22, 1);

  // hanging vines
  ctx.strokeStyle = '#3f6a2e';
  ctx.lineWidth = 2;
  for (let x = 10; x < width - 6; x += 22 + Math.floor(rand() * 18)) {
    const len = 8 + rand() * 9;
    ctx.beginPath();
    ctx.moveTo(x, height - 9);
    ctx.quadraticCurveTo(x + 2, height - 9 + len * 0.5, x - 1, height - 7 + len * 0.5);
    ctx.stroke();
    ctx.fillStyle = '#5a9a3e';
    ctx.fillRect(x - 2, height - 7 + len * 0.5, 3, 2);
  }

  // a faint teal rune carved into the front
  ctx.fillStyle = 'rgba(126, 242, 208, 0.55)';
  ctx.fillRect(width / 2 - 1, 12, 2, 6);
  ctx.fillRect(width / 2 - 4, 14, 8, 2);
}

/** Make (once) and return the texture key of a mossy stone platform `widthPx` wide. */
export function ensureStonePlatformTexture(scene: Phaser.Scene, widthPx: number): string {
  const key = `platform-stone-${widthPx}`;
  makeCanvas(scene, key, widthPx, PLATFORM_HEIGHT, (ctx) =>
    drawStonePlatform(ctx, widthPx, PLATFORM_HEIGHT),
  );
  return key;
}

/* ------------------------------------------------------------------- entry */

function addTwoFrames(scene: Phaser.Scene, key: string, width: number, height: number): void {
  const texture = scene.textures.get(key);
  if (texture.frameTotal > 1) return;
  texture.add(0, 0, 0, 0, width, height);
  texture.add(1, 0, width, 0, width, height);
}

export function createTempleTextures(scene: Phaser.Scene): void {
  (Object.keys(BOX_TEXTURE) as BoxKind[]).forEach((kind) => {
    makeCanvas(scene, BOX_TEXTURE[kind], BOX_FRAME.width * 2, BOX_FRAME.height, (ctx) => {
      drawChest(ctx, kind, false, 0);
      drawChest(ctx, kind, true, BOX_FRAME.width);
    });
    addTwoFrames(scene, BOX_TEXTURE[kind], BOX_FRAME.width, BOX_FRAME.height);
  });

  makeCanvas(scene, TEMPLE.doorLocked, 64, 96, (ctx) => drawTempleDoor(ctx, false));
  makeCanvas(scene, TEMPLE.doorOpen, 64, 96, (ctx) => drawTempleDoor(ctx, true));

  makeCanvas(scene, TEMPLE.gate, GATE_FRAME.width * 2, GATE_FRAME.height, (ctx) => {
    drawGate(ctx, false, 0);
    drawGate(ctx, true, GATE_FRAME.width);
  });
  addTwoFrames(scene, TEMPLE.gate, GATE_FRAME.width, GATE_FRAME.height);

  makeCanvas(scene, TEMPLE.parchment, 600, 400, drawParchment);

  makeCanvas(scene, TEMPLE.tileRoad, 32, 32, drawRoadFill);
  makeCanvas(scene, TEMPLE.tileRoadTop, 32, 32, drawRoadTop);
  makeCanvas(scene, TEMPLE.tileStone, 32, 32, drawStoneFill);
  makeCanvas(scene, TEMPLE.tileStoneTop, 32, 32, drawStoneTop);

  // soft white blob, tinted and blended for torch light and magic
  makeCanvas(scene, TEMPLE.glow, 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.4, 'rgba(255, 255, 255, 0.35)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });

  // dark edges for the castle interior
  makeCanvas(scene, TEMPLE.vignette, 960, 540, (ctx) => {
    const g = ctx.createRadialGradient(480, 270, 180, 480, 270, 620);
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(0.6, 'rgba(4, 2, 10, 0.35)');
    g.addColorStop(1, 'rgba(4, 2, 10, 0.88)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 540);
  });
}
