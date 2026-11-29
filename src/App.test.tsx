import { beforeEach, describe, expect, it } from 'vitest';
import { render } from '@solidjs/web';
import { flush } from 'solid-js';
import App from './App';
import { gameController } from './stores/GameStore';

function mountApp() {
  const container = document.createElement('div');
  document.body.append(container);
  const dispose = render(() => <App />, container);
  flush();
  return {
    container,
    button: (text: string) =>
      Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.trim() === text),
    dispose: () => {
      dispose();
      container.remove();
    },
  };
}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    gameController.deleteGame();
  });

  it('offers no resume without a saved game', () => {
    const app = mountApp();
    try {
      expect(app.button('Resume Game')).toBeUndefined();
      expect(app.button('Easy')).toBeTruthy();
    } finally {
      app.dispose();
    }
  });

  // App loads the saved game from onSettled, where flush() throws and halts
  // reactivity, so this also guards against loadGame starting to flush.
  it('loads a saved game on mount and resumes it', () => {
    gameController.createGame('Easy');
    const saved = gameController.puzzleBoard.map((row) => [...row]);
    gameController.deleteGame();
    localStorage.setItem(
      'game',
      btoa(
        JSON.stringify({ solution: saved, puzzle: saved, current: saved, difficulty: 'Hard', mistakes: 2, elapsed: 7 })
      )
    );

    const app = mountApp();
    try {
      const resume = app.button('Resume Game');
      expect(resume).toBeTruthy();

      resume!.click();
      flush();

      expect(app.container.querySelectorAll('[role="gridcell"]')).toHaveLength(81);
      const info = app.container.querySelector('[class*="info"]')!.textContent;
      expect(info).toContain('Difficulty: Hard');
      expect(info).toContain('Mistakes: 2');
    } finally {
      app.dispose();
    }
  });
});
