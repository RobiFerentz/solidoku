import { describe, expect, it } from 'vitest';
import { gradePuzzle, Tier } from './grade';

const parse = (s: string): number[][] =>
  Array.from({ length: 9 }, (_, r) => [...s.slice(r * 9, r * 9 + 9)].map(Number));

// Regression vectors: one puzzle per tier. The singles and advanced ones are
// well-known puzzles (Project Euler #96 grid 01, Arto Inkala's 2012
// "world's hardest"); the middle tiers were frozen from generator output.
const vectors: [string, Tier, string][] = [
  ['singles', Tier.Singles, '003020600900305001001806400008102900700000008006708200002609500800203009005010300'],
  [
    'locked candidates',
    Tier.LockedCandidates,
    '007106300090070410512000000103700000960040051000001800000900137059010080001800500',
  ],
  ['subsets', Tier.Subsets, '040300160000410008100960020000000301701040506509100000410070005600021000070004010'],
  [
    'fish and wings',
    Tier.FishAndWings,
    '071000000380102090000605001807030010014009050020010000000001000000000108149008720',
  ],
  ['advanced', Tier.Advanced, '800000000003600000070090200050007000000045700000100030001000068008500010090000400'],
];

describe('gradePuzzle', () => {
  it.each(vectors)('grades the %s vector', (_name, tier, puzzle) => {
    expect(gradePuzzle(parse(puzzle))).toBe(tier);
  });

  it('grades a solved grid as singles', () => {
    const solved = parse('483921657967345821251876493548132976729564138136798245372689514814253769695417382');
    expect(gradePuzzle(solved)).toBe(Tier.Singles);
  });

  it('does not mutate its input', () => {
    const puzzle = parse(vectors[2][2]);
    const copy = structuredClone(puzzle);
    gradePuzzle(puzzle);
    expect(puzzle).toEqual(copy);
  });
});
