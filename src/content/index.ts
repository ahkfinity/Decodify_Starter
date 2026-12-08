import { registerEntity } from '@/core/Registry';
import { Coin } from '@/entities/Coin';
import { CastleGate } from '@/entities/CastleGate';
import { AmmoPickup } from '@/entities/AmmoPickup';
import { HeartPickup } from '@/entities/HeartPickup';
import { MeteorShower } from '@/entities/MeteorShower';
import { AdvancedBot } from '@/entities/enemies/AdvancedBot';
import { DisappearingPlatform } from '@/entities/DisappearingPlatform';
import { Goal } from '@/entities/Goal';
import { HeartBox } from '@/entities/HeartBox';
import { MovingPlatform } from '@/entities/MovingPlatform';
import { Npc } from '@/entities/Npc';
import { SealedBox } from '@/entities/SealedBox';
import { StonePlatform } from '@/entities/StonePlatform';
import { TempleDoor } from '@/entities/TempleDoor';
import { type BoxKind } from '@/core/templeTextures';
import { BotEnemy } from '@/entities/enemies/BotEnemy';
import { Walker } from '@/entities/enemies/Walker';

/* ------------------------------------------------------------ built-ins */

registerEntity('coin', (scene, spec) => new Coin(scene, spec.x, spec.y));

registerEntity('enemy.walker', (scene, spec) => new Walker(scene, spec.x, spec.y));

registerEntity('goal', (scene, spec) => new Goal(scene, spec.x, spec.y));

registerEntity('platform.moving', (scene, spec) => {
  return new MovingPlatform(scene, spec.x, spec.y, {
    dx: Number(spec.dx ?? 0),
    dy: Number(spec.dy ?? 0),
    speed: Number(spec.speed ?? 80),
  });
});

registerEntity('npc.keeper', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Keeper'),
    lines: Array.isArray(spec.lines) ? spec.lines.map(String) : [],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  });
});

/* ------------------------------------------------- PARTICIPANT ZONE ___ */

registerEntity('enemy.bot', (scene, spec) => {
  return new BotEnemy(scene, spec.x, spec.y, {
    dir: Number(spec.dir ?? -1),
    speed: Number(spec.speed ?? 82),
    chaseRange: Number(spec.chaseRange ?? 320),
  });
});

registerEntity('box.heart', (scene, spec) => new HeartBox(scene, spec.x, spec.y));

/* ----------------------------------------------------- Level 4 content */

registerEntity(
  'pickup.ammo',
  (scene, spec) => new AmmoPickup(scene, spec.x, spec.y, Number(spec.amount ?? 1)),
);

registerEntity('pickup.heart', (scene, spec) => new HeartPickup(scene, spec.x, spec.y, false));

registerEntity('enemy.advanced', (scene, spec) => {
  return new AdvancedBot(scene, spec.x, spec.y, {
    dir: Number(spec.dir ?? -1),
    speed: Number(spec.speed ?? 70),
    chaseRange: Number(spec.chaseRange ?? 300),
    hp: Number(spec.hp ?? 3),
  });
});

registerEntity('hazard.meteors', (scene, spec) => {
  return new MeteorShower(scene, spec.x, spec.y, {
    startX: Number(spec.startX ?? 0),
    minDelay: Number(spec.minDelay ?? 1800),
    maxDelay: Number(spec.maxDelay ?? 3800),
    burstChance: Number(spec.burstChance ?? 0.2),
  });
});

/* ----------------------------------------------------- Level 3 puzzle */

registerEntity('platform.stone', (scene, spec) => {
  return new StonePlatform(scene, spec.x, spec.y, {
    widthTiles: Number(spec.widthTiles ?? 7),
    oneWay: spec.oneWay !== false,
  });
});

registerEntity('castle.gate', (scene, spec) => {
  const gate = new CastleGate(scene, spec.x, spec.y);
  scene.puzzle?.registerGate(gate);
  return gate;
});

registerEntity('puzzle.box', (scene, spec) => {
  const kind = (typeof spec.kind === 'string' ? spec.kind : 'broken') as BoxKind;
  const box = new SealedBox(scene, spec.x, spec.y, kind);
  scene.puzzle?.registerBox(box);
  return box;
});

registerEntity('puzzle.door', (scene, spec) => {
  const door = new TempleDoor(scene, spec.x, spec.y);
  scene.puzzle?.registerDoor(door);
  return door;
});

registerEntity('platform.disappearing', (scene, spec) => {
  return new DisappearingPlatform(scene, spec.x, spec.y, {
    dx: Number(spec.dx ?? 0),
    dy: Number(spec.dy ?? 0),
    speed: Number(spec.speed ?? 75),
    interval: Number(spec.interval ?? 1500),
  });
});