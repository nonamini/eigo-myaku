import type { ConceptNode } from '../types';

const make = (key: string, labelJa: string): ConceptNode => ({
  id: `concept_${key}`,
  type: 'concept',
  labelJa,
  isFixedCore: true,
});

// Initial fixed core concepts (to be extended up to 50-100 entries).
export const CORE_CONCEPTS: readonly ConceptNode[] = [
  make('visual_perception', '見る'),
  make('movement', '動く'),
  make('speech', '話す'),
  make('hold_take', '持つ・取る'),
  make('give_provide', '与える'),
  make('thinking', '考える'),
  make('making', '作る'),
  make('breaking', '壊す'),
  make('hearing', '聞く'),
  make('emotion', '感じる'),
  make('change', '変える'),
  make('existence', 'ある・いる'),
];
