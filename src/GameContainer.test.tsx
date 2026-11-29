import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@solidjs/web';
import { flush } from 'solid-js';
import { GameContainer } from './GameContainer';
import { gameController } from './stores/GameStore';

describe('GameContainer with NumberPad', () => {
  beforeEach(() => {
    localStorage.clear();
    gameController.createGame('Easy');
  });

  it('renders GameContainer with Sudoku board and NumberPad', () => {
    const container = document.createElement('div');
    document.body.append(container);
    const dispose = render(() => <GameContainer onGameSolved={() => {}} />, container);

    try {
      const grid = container.querySelector('[role="grid"]');
      expect(grid).toBeTruthy();

      const toolbar = container.querySelector('[role="toolbar"]');
      expect(toolbar).toBeTruthy();
    } finally {
      dispose();
      container.remove();
    }
  });

  it('inputs number into selected cell via NumberPad and updates board value', () => {
    const container = document.createElement('div');
    document.body.append(container);
    const dispose = render(() => <GameContainer onGameSolved={() => {}} />, container);

    try {
      // Find an empty non-fixed cell
      let targetRow = -1;
      let targetCol = -1;
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (!gameController.isFixedValue(r, c)) {
            targetRow = r;
            targetCol = c;
            break;
          }
        }
        if (targetRow !== -1) break;
      }

      // Click on target square to select it
      const targetIndex = targetRow * 9 + targetCol;
      const squares = container.querySelectorAll<HTMLDivElement>('[role="gridcell"]');
      squares[targetIndex].click();
      flush();

      // Click on digit 8 on NumberPad
      const padButtons = container.querySelectorAll<HTMLButtonElement>('[role="toolbar"] button');
      const btn8 = Array.from(padButtons).find((b) => b.textContent?.trim() === '8');
      expect(btn8).toBeTruthy();
      btn8?.click();

      // Verify board value updated, in the store and in the same cell element
      expect(gameController.currentBoard[targetRow][targetCol]).toBe(8);
      const cell = container.querySelectorAll<HTMLDivElement>('[role="gridcell"]')[targetIndex];
      expect(cell).toBe(squares[targetIndex]);
      expect(cell.textContent).toBe('8');
      expect(cell.getAttribute('aria-label')).toBe(`Row ${targetRow + 1}, Column ${targetCol + 1}, value 8`);
      const isRight = gameController.solutionBoard[targetRow][targetCol] === 8;
      expect(cell.className).toMatch(isRight ? /correct/ : /mistake/);
      expect(container.querySelector('[class*="info"]')!.textContent).toContain(`Mistakes: ${isRight ? 0 : 1}`);

      // Click Erase button on NumberPad
      const eraseBtn = Array.from(padButtons).find((b) => b.getAttribute('aria-label') === 'Erase');
      expect(eraseBtn).toBeTruthy();
      eraseBtn?.click();

      // Verify cell cleared
      expect(gameController.currentBoard[targetRow][targetCol]).toBe(0);
      expect(cell.textContent).toBe('');
      expect(cell.className).not.toMatch(/correct|mistake/);
    } finally {
      dispose();
      container.remove();
    }
  });

  it('displays timer MM:SS and advances each second while unsolved', async () => {
    vi.useFakeTimers();
    try {
      const container = document.createElement('div');
      document.body.append(container);
      const dispose = render(() => <GameContainer onGameSolved={() => {}} />, container);
      try {
        const info = container.querySelector('[class*="info"]')!.textContent;
        expect(info).toMatch(/00:00/);
        const before = gameController.elapsedSeconds;
        await vi.advanceTimersByTimeAsync(3000);
        expect(gameController.elapsedSeconds).toBe(before + 3);
        expect(container.querySelector('[class*="info"]')!.textContent).toMatch(/00:0/);
      } finally {
        dispose();
        container.remove();
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not stack intervals under rapid blur/focus cycles', async () => {
    vi.useFakeTimers();
    try {
      const container = document.createElement('div');
      document.body.append(container);
      const dispose = render(() => <GameContainer onGameSolved={() => {}} />, container);
      try {
        const before = gameController.elapsedSeconds;
        for (let i = 0; i < 5; i++) {
          window.dispatchEvent(new Event('blur'));
          window.dispatchEvent(new Event('focus'));
        }
        await vi.advanceTimersByTimeAsync(3000);
        expect(gameController.elapsedSeconds).toBe(before + 3);
      } finally {
        dispose();
        container.remove();
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('stops ticking after unmount (exit to menu)', async () => {
    vi.useFakeTimers();
    try {
      const container = document.createElement('div');
      document.body.append(container);
      const dispose = render(() => <GameContainer onGameSolved={() => {}} />, container);
      const before = gameController.elapsedSeconds;
      dispose();
      await vi.advanceTimersByTimeAsync(5000);
      expect(gameController.elapsedSeconds).toBe(before);
      container.remove();
    } finally {
      vi.useRealTimers();
    }
  });

  it('highlights peers and same-value squares around the selection', () => {
    const container = document.createElement('div');
    document.body.append(container);
    const dispose = render(() => <GameContainer onGameSolved={() => {}} />, container);

    try {
      // Select a clue cell.
      let row = -1;
      let col = -1;
      for (let i = 0; i < 81 && row === -1; i++) {
        if (gameController.isFixedValue(Math.floor(i / 9), i % 9)) {
          row = Math.floor(i / 9);
          col = i % 9;
        }
      }
      const value = gameController.currentBoard[row][col];
      const squares = container.querySelectorAll<HTMLDivElement>('[role="gridcell"]');
      squares[row * 9 + col].click();
      flush();

      expect(squares[row * 9 + col].className).toMatch(/selected/);
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (r === row && c === col) continue;
          const cls = squares[r * 9 + c].className;
          const same = gameController.isFixedValue(r, c) && gameController.currentBoard[r][c] === value;
          const peer =
            r === row ||
            c === col ||
            (Math.floor(r / 3) === Math.floor(row / 3) && Math.floor(c / 3) === Math.floor(col / 3));
          expect(/sameValue/.test(cls), `cell ${r},${c} sameValue`).toBe(same);
          expect(/peer/.test(cls), `cell ${r},${c} peer`).toBe(peer && !same);
        }
      }
    } finally {
      dispose();
      container.remove();
    }
  });

  it('selects a square when it receives keyboard focus', () => {
    const container = document.createElement('div');
    document.body.append(container);
    const dispose = render(() => <GameContainer onGameSolved={() => {}} />, container);

    try {
      const squares = container.querySelectorAll<HTMLDivElement>('[role="gridcell"]');
      squares[40].focus();
      flush();
      expect(squares[40].className).toMatch(/selected/);
      expect(squares[36].className).toMatch(/peer|sameValue/);
    } finally {
      dispose();
      container.remove();
    }
  });
});
