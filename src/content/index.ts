import { registerEntity } from '@/core/Registry';
import { Coin } from '@/entities/Coin';
import { DisappearingPlatform } from '@/entities/DisappearingPlatform';
import { Goal } from '@/entities/Goal';
import { HeartBox } from '@/entities/HeartBox';
import { MovingPlatform } from '@/entities/MovingPlatform';
import { Npc } from '@/entities/Npc';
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

registerEntity('platform.disappearing', (scene, spec) => {
  return new DisappearingPlatform(scene, spec.x, spec.y, {
    dx: Number(spec.dx ?? 0),
    dy: Number(spec.dy ?? 0),
    speed: Number(spec.speed ?? 75),
    interval: Number(spec.interval ?? 1500),
  });
});