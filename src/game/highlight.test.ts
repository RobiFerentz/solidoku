import { describe, expect, it } from 'vitest';
import { getHighlight, isPeer } from './highlight';

const emptyBoard = () => Array.from({ length: 9 }, () => Array<number>(9).fill(0));
const allKnown = () => true;

describe('isPeer', () => {
  it('matches same row, column and box', () => {
    expect(isPeer({ x: 4, y: 4 }, { x: 0, y: 4 })).toBe(true);
    expect(isPeer({ x: 4, y: 4 }, { x: 4, y: 8 })).toBe(true);
    expect(isPeer({ x: 4, y: 4 }, { x: 3, y: 5 })).toBe(true);
  });

  it('rejects cells outside row, column and box', () => {
    expect(isPeer({ x: 4, y: 4 }, { x: 2, y: 2 })).toBe(false);
    expect(isPeer({ x: 0, y: 0 }, { x: 3, y: 3 })).toBe(false);
  });
});

describe('getHighlight', () => {
  it('returns null with no selection', () => {
    expect(getHighlight(null, { x: 0, y: 0 }, emptyBoard(), allKnown)).toBeNull();
  });

  it('returns null for the selected cell itself', () => {
    const board = emptyBoard();
    board[0][0] = 5;
    expect(getHighlight({ x: 0, y: 0 }, { x: 0, y: 0 }, board, allKnown)).toBeNull();
  });

  it('marks peers of an empty selected cell', () => {
    const board = emptyBoard();
    expect(getHighlight({ x: 4, y: 4 }, { x: 4, y: 0 }, board, allKnown)).toBe('peer');
    expect(getHighlight({ x: 4, y: 4 }, { x: 0, y: 0 }, board, allKnown)).toBeNull();
  });

  it('marks known cells with the same value, anywhere on the board', () => {
    const board = emptyBoard();
    board[0][0] = 5;
    board[8][8] = 5;
    expect(getHighlight({ x: 0, y: 0 }, { x: 8, y: 8 }, board, allKnown)).toBe('same');
  });

  it('gives same-value precedence over peer', () => {
    const board = emptyBoard();
    board[0][0] = 5;
    board[0][8] = 5;
    expect(getHighlight({ x: 0, y: 0 }, { x: 8, y: 0 }, board, allKnown)).toBe('same');
  });

  it('ignores same values when the selected cell is not known', () => {
    const board = emptyBoard();
    board[0][0] = 5;
    board[8][8] = 5;
    const isKnown = (row: number, col: number) => !(row === 0 && col === 0);
    expect(getHighlight({ x: 0, y: 0 }, { x: 8, y: 8 }, board, isKnown)).toBeNull();
  });

  it('ignores same values on cells that are not known', () => {
    const board = emptyBoard();
    board[0][0] = 5;
    board[0][8] = 5;
    board[8][8] = 5;
    const isKnown = (row: number, col: number) => row === 0 && col === 0;
    expect(getHighlight({ x: 0, y: 0 }, { x: 8, y: 8 }, board, isKnown)).toBeNull();
    // Still a peer, just not a same-value match.
    expect(getHighlight({ x: 0, y: 0 }, { x: 8, y: 0 }, board, isKnown)).toBe('peer');
  });
});
