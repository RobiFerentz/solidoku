import { Tier } from './grade';

// `min`/`max` are how many of the 81 cells get emptied (clues = 81 - removed).
// `minTier`/`maxTier` bound the hardest solving technique the puzzle may need
// (see grade.ts). `symmetric` digs cells in 180°-rotated pairs; it looks nicer
// but cannot reach low clue counts, so the hardest levels dig freely.
export const Difficulties = {
  Easy: {
    min: 37, // 38-44 clues
    max: 43,
    minTier: Tier.Singles,
    maxTier: Tier.Singles,
    symmetric: true,
  },
  Medium: {
    min: 44, // 34-37 clues
    max: 47,
    minTier: Tier.Singles,
    maxTier: Tier.LockedCandidates,
    symmetric: true,
  },
  Hard: {
    min: 48, // 31-33 clues
    max: 50,
    minTier: Tier.LockedCandidates,
    maxTier: Tier.Subsets,
    symmetric: true,
  },
  Expert: {
    min: 51, // 28-30 clues
    max: 53,
    minTier: Tier.Subsets,
    maxTier: Tier.FishAndWings,
    symmetric: false,
  },
  Insane: {
    min: 54, // 25-27 clues
    max: 56,
    minTier: Tier.Advanced,
    maxTier: Tier.Advanced,
    symmetric: false,
  },
} as const;
export type Difficulty = keyof typeof Difficulties;

export type Game = {
  solution: number[][];
  puzzle: number[][];
  current: number[][];
  mistakes: number;
  difficulty: Difficulty;
  elapsed: number; // seconds elapsed
};
