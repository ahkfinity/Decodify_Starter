import { describe, expect, it } from 'vitest';
import level13 from '@/levels/world1/1-3.json';
import { validateLevel } from '@/utils/validateLevel';

interface Spawn {
  type: string;
  kind?: string;
}

const objects = (level13 as unknown as { objects: Spawn[] }).objects;

describe('level 1-3 (The Three Sealed Boxes)', () => {
  it('passes structural validation', () => {
    const { errors, warnings } = validateLevel(level13, '1-3.json');
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it('has exactly three sealed boxes: broken, silent, light', () => {
    const boxes = objects.filter((o) => o.type === 'puzzle.box');
    expect(boxes).toHaveLength(3);
    expect(boxes.map((b) => b.kind).sort()).toEqual(['broken', 'light', 'silent']);
  });

  it('has two separate stone platforms and a castle gate + temple door', () => {
    expect(objects.filter((o) => o.type === 'platform.stone')).toHaveLength(2);
    expect(objects.filter((o) => o.type === 'castle.gate')).toHaveLength(1);
    expect(objects.filter((o) => o.type === 'puzzle.door')).toHaveLength(1);
  });

  it('contains the exact three clues and sequence in puzzle config', () => {
    const puzzle = (level13 as { puzzle?: { sequence: string[]; clues: string[] } }).puzzle;
    expect(puzzle?.sequence).toEqual(['broken', 'silent', 'light']);
    expect(puzzle?.clues).toEqual([
      'The broken awakens first.',
      'The silent follows.',
      'The light opens the way.',
    ]);
  });
});
