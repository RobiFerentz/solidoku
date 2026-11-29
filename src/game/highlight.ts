export type Coords = { x: number; y: number };

/**
 * How a cell is highlighted relative to the selected cell.
 * - `same`: shows the same known digit as the selected cell. Takes precedence over `peer`.
 * - `peer`: shares the selected cell's row, column or 3x3 box.
 */
export type Highlight = 'same' | 'peer' | null;

export function isPeer(a: Coords, b: Coords): boolean {
  if (a.x === b.x || a.y === b.y) return true;
  return Math.floor(a.x / 3) === Math.floor(b.x / 3) && Math.floor(a.y / 3) === Math.floor(b.y / 3);
}

/**
 * Highlight for `cell` given the current selection. `isKnown(row, col)` says whether a
 * cell's value is trustworthy: a clue or a correctly solved square. Only known values
 * take part in same-value matching, on both the selected cell and the candidate cell.
 * The selected cell itself returns null; it has its own selected style.
 */
export function getHighlight(
  selected: Coords | null,
  cell: Coords,
  board: number[][],
  isKnown: (row: number, col: number) => boolean
): Highlight {
  if (!selected) return null;
  if (selected.x === cell.x && selected.y === cell.y) return null;

  const selectedValue = board[selected.y]?.[selected.x];
  if (
    selectedValue &&
    isKnown(selected.y, selected.x) &&
    board[cell.y]?.[cell.x] === selectedValue &&
    isKnown(cell.y, cell.x)
  ) {
    return 'same';
  }

  return isPeer(selected, cell) ? 'peer' : null;
}
