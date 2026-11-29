// Grades a puzzle by the hardest human solving technique it requires.
// The solver applies the easiest technique that makes progress, repeatedly,
// and reports the highest tier it had to use. Puzzles it cannot finish get
// `Tier.Advanced` (they need chains, coloring, or other heavier techniques).

export const Tier = {
  /** Naked and hidden singles only. */
  Singles: 1,
  /** Pointing / claiming (locked candidates). */
  LockedCandidates: 2,
  /** Naked and hidden pairs and triples. */
  Subsets: 3,
  /** X-wing, swordfish, XY-wing. */
  FishAndWings: 4,
  /** Beyond everything above. */
  Advanced: 5,
} as const;
export type Tier = (typeof Tier)[keyof typeof Tier];

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const ALL_CANDIDATES = 0b1111111110; // bits 1-9

const UNITS: number[][] = [];
for (let r = 0; r < 9; r++) UNITS.push(DIGITS.map((_, c) => r * 9 + c));
for (let c = 0; c < 9; c++) UNITS.push(DIGITS.map((_, r) => r * 9 + c));
for (let b = 0; b < 9; b++) {
  const top = Math.floor(b / 3) * 3;
  const left = (b % 3) * 3;
  UNITS.push(DIGITS.map((_, i) => (top + Math.floor(i / 3)) * 9 + left + (i % 3)));
}
const ROWS = UNITS.slice(0, 9);
const COLS = UNITS.slice(9, 18);
const UNIT_SETS = UNITS.map((unit) => new Set(unit));
const PEERS: Set<number>[] = Array.from({ length: 81 }, (_, cell) => {
  const peers = new Set<number>();
  for (const unit of UNITS) if (unit.includes(cell)) for (const other of unit) if (other !== cell) peers.add(other);
  return peers;
});

function popcount(mask: number): number {
  let n = 0;
  while (mask) {
    mask &= mask - 1;
    n++;
  }
  return n;
}

function digitsOf(mask: number): number[] {
  return DIGITS.filter((d) => mask & (1 << d));
}

function combinations<T>(items: T[], k: number): T[][] {
  if (k === 0) return [[]];
  const out: T[][] = [];
  items.forEach((item, i) => {
    for (const rest of combinations(items.slice(i + 1), k - 1)) out.push([item, ...rest]);
  });
  return out;
}

export function gradePuzzle(puzzle: number[][]): Tier {
  const value = puzzle.flat();
  const cand = value.map(() => 0);
  for (let i = 0; i < 81; i++) {
    if (value[i]) continue;
    let mask = ALL_CANDIDATES;
    for (const p of PEERS[i]) if (value[p]) mask &= ~(1 << value[p]);
    cand[i] = mask;
  }

  const place = (cell: number, digit: number): void => {
    value[cell] = digit;
    cand[cell] = 0;
    for (const p of PEERS[cell]) cand[p] &= ~(1 << digit);
  };
  const eliminate = (cells: Iterable<number>, mask: number): boolean => {
    let changed = false;
    for (const c of cells) {
      if (!value[c] && cand[c] & mask) {
        cand[c] &= ~mask;
        changed = true;
      }
    }
    return changed;
  };
  const cellsWith = (unit: number[], digit: number): number[] =>
    unit.filter((c) => !value[c] && cand[c] & (1 << digit));

  const singles = (): boolean => {
    for (let i = 0; i < 81; i++) {
      if (!value[i] && popcount(cand[i]) === 1) {
        place(i, digitsOf(cand[i])[0]);
        return true;
      }
    }
    for (const unit of UNITS) {
      for (const d of DIGITS) {
        const where = cellsWith(unit, d);
        if (where.length === 1) {
          place(where[0], d);
          return true;
        }
      }
    }
    return false;
  };

  const lockedCandidates = (): boolean => {
    for (let u = 0; u < UNITS.length; u++) {
      for (const d of DIGITS) {
        const where = cellsWith(UNITS[u], d);
        if (where.length < 2) continue;
        for (let v = 0; v < UNITS.length; v++) {
          if (v === u || !where.every((c) => UNIT_SETS[v].has(c))) continue;
          if (
            eliminate(
              UNITS[v].filter((c) => !where.includes(c)),
              1 << d
            )
          )
            return true;
        }
      }
    }
    return false;
  };

  const subsets = (): boolean => {
    for (const unit of UNITS) {
      const empty = unit.filter((c) => !value[c]);
      const missing = DIGITS.filter((d) => !unit.some((c) => value[c] === d));
      for (const k of [2, 3]) {
        for (const group of combinations(empty, k)) {
          const mask = group.reduce((acc, c) => acc | cand[c], 0);
          if (
            popcount(mask) === k &&
            eliminate(
              empty.filter((c) => !group.includes(c)),
              mask
            )
          )
            return true;
        }
        for (const digitGroup of combinations(missing, k)) {
          const mask = digitGroup.reduce((acc, d) => acc | (1 << d), 0);
          const cells = empty.filter((c) => cand[c] & mask);
          if (cells.length !== k) continue;
          let changed = false;
          for (const c of cells) {
            if (cand[c] & ~mask) {
              cand[c] &= mask;
              changed = true;
            }
          }
          if (changed) return true;
        }
      }
    }
    return false;
  };

  const fish = (): boolean => {
    for (const [base, cover] of [
      [ROWS, COLS],
      [COLS, ROWS],
    ]) {
      for (const d of DIGITS) {
        const lines = base.map((unit) => cellsWith(unit, d));
        for (const k of [2, 3]) {
          const eligible = lines.flatMap((line, i) => (line.length >= 2 && line.length <= k ? [i] : []));
          for (const group of combinations(eligible, k)) {
            const coverLines = new Set<number>();
            for (const i of group)
              for (const c of lines[i]) coverLines.add(cover.findIndex((unit) => unit.includes(c)));
            if (coverLines.size !== k) continue;
            const baseCells = new Set(group.flatMap((i) => base[i]));
            const targets = [...coverLines].flatMap((i) => cover[i]).filter((c) => !baseCells.has(c));
            if (eliminate(targets, 1 << d)) return true;
          }
        }
      }
    }
    return false;
  };

  const xyWing = (): boolean => {
    const bivalue = cand.flatMap((mask, i) => (!value[i] && popcount(mask) === 2 ? [i] : []));
    for (const pivot of bivalue) {
      const [x, y] = digitsOf(cand[pivot]);
      const wings = bivalue.filter((w) => PEERS[pivot].has(w));
      for (const a of wings) {
        for (const b of wings) {
          if (a >= b) continue;
          for (const [u, v] of [
            [x, y],
            [y, x],
          ]) {
            // Wing a holds {u, z}, wing b holds {v, z}.
            const za = cand[a] & ~(1 << u);
            const zb = cand[b] & ~(1 << v);
            if (!(cand[a] & (1 << u)) || !(cand[b] & (1 << v)) || za !== zb) continue;
            if (cand[a] & (1 << v) || cand[b] & (1 << u)) continue;
            const targets = [...PEERS[a]].filter((c) => c !== pivot && PEERS[b].has(c));
            if (eliminate(targets, za)) return true;
          }
        }
      }
    }
    return false;
  };

  const steps: [Tier, () => boolean][] = [
    [Tier.Singles, singles],
    [Tier.LockedCandidates, lockedCandidates],
    [Tier.Subsets, subsets],
    [Tier.FishAndWings, fish],
    [Tier.FishAndWings, xyWing],
  ];
  let hardest: Tier = Tier.Singles;
  progress: while (value.some((v) => !v)) {
    for (const [tier, step] of steps) {
      if (step()) {
        if (tier > hardest) hardest = tier;
        continue progress;
      }
    }
    return Tier.Advanced;
  }
  return hardest;
}
