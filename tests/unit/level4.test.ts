import { describe, expect, it } from 'vitest';
import level14 from '@/levels/world1/1-4.json';
import { validateLevel } from '@/utils/validateLevel';
import { gameState } from '@/systems/GameState';

interface Spawn {
  type: string;
  x: number;
  y: number;
  amount?: number;
}

const objects = (level14 as unknown as { objects: Spawn[] }).objects;

describe('level 1-4 (Frostfall Outpost)', () => {
  it('passes structural validation', () => {
    const { errors, warnings } = validateLevel(level14, '1-4.json');
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it('uses the winter theme', () => {
    expect((level14 as { theme?: string }).theme).toBe('winter');
  });

  it('hands out exactly 20 single bullets in the opening armory', () => {
    const armory = objects.filter((o) => o.type === 'pickup.ammo' && !o.amount && o.x <= 20);
    expect(armory).toHaveLength(20);
  });

  it('places regular bots only after the armory', () => {
    const bots = objects.filter((o) => o.type === 'enemy.bot');
    expect(bots.length).toBeGreaterThan(0);
    expect(Math.min(...bots.map((o) => o.x))).toBeGreaterThan(16);
  });

  it('has advanced bots, meteors, disappearing islands and rare hearts', () => {
    const count = (type: string) => objects.filter((o) => o.type === type).length;
    expect(count('enemy.advanced')).toBeGreaterThanOrEqual(2);
    expect(count('hazard.meteors')).toBe(1);
    expect(count('platform.disappearing')).toBeGreaterThanOrEqual(2);
    expect(count('pickup.heart')).toBeGreaterThanOrEqual(1);
    expect(count('pickup.heart')).toBeLessThanOrEqual(3);
  });
});

describe('ammo in GameState', () => {
  it('adds, spends and resets bullets per level', () => {
    gameState.startRun('1-4');
    expect(gameState.ammo).toBe(0);
    expect(gameState.useAmmo()).toBe(false);

    gameState.addAmmo(3);
    expect(gameState.ammo).toBe(3);
    expect(gameState.useAmmo()).toBe(true);
    expect(gameState.ammo).toBe(2);

    gameState.startLevel('1-4');
    expect(gameState.ammo).toBe(0);
  });

  it('grants an extra life', () => {
    gameState.startRun('1-4');
    gameState.addLife();
    expect(gameState.lives).toBe(4);
  });
});
