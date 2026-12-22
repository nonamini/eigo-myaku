import { describe, expect, it } from 'vitest';
import { CORE_CONCEPTS } from './coreConcepts';

const ORIGINAL_12 = [
  'concept_visual_perception',
  'concept_movement',
  'concept_speech',
  'concept_hold_take',
  'concept_give_provide',
  'concept_thinking',
  'concept_making',
  'concept_breaking',
  'concept_hearing',
  'concept_emotion',
  'concept_change',
  'concept_existence',
];

describe('CORE_CONCEPTS', () => {
  it('has 60 unique fixed core concepts including the original 12', () => {
    expect(CORE_CONCEPTS).toHaveLength(60);
    const ids = new Set(CORE_CONCEPTS.map((c) => c.id));
    expect(ids.size).toBe(60);
    for (const id of ORIGINAL_12) {
      expect(ids.has(id)).toBe(true);
    }
  });
});
