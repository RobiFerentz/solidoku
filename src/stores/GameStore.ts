import { createSignal, createStore, flush, reconcile, snapshot } from 'solid-js';
import { generateSudoku } from '../game/generate';
import { Difficulty, Game } from '../game/types';
import { isSolvedBoard } from '../game/win-check';

// Solid 2 queues writes until the next microtask. GameController is an
// imperative API whose callers (and saveGame) read state straight after
// writing it, so its mutators flush to commit synchronously.
//
// loadGame is the exception and must stay that way: App calls it from
// onSettled, where flush() throws and halts the whole reactive system
// (App.test.tsx covers this). Its other callers, App's storage and back
// handlers, only read the loaded state reactively, so the queued commit is
// enough. For the same reason, never call the flushing mutators from
// onSettled or an effect.

const [puzzle, setPuzzle] = createStore<number[][]>([]);
const [solution, setSolution] = createStore<number[][]>([]);
const [current, setCurrent] = createStore<number[][]>([]);
const [difficulty, setDifficulty] = createSignal<Difficulty>('Easy');
const [mistakes, setMistakes] = createSignal<number>(0);
const [elapsed, setElapsed] = createSignal<number>(0);

class GameController {
  private storeGame(game: Game) {
    // Boards have no ids, so match cells by position.
    setSolution(reconcile(game.solution, null));
    setPuzzle(reconcile(game.puzzle, null));
    setCurrent(reconcile(game.current, null));
    setDifficulty(game.difficulty);
    setMistakes(game.mistakes);
    const e = (game as { elapsed?: unknown }).elapsed;
    setElapsed(typeof e === 'number' && Number.isFinite(e) && e >= 0 ? Math.floor(e) : 0);
  }
  createGame(difficulty: Difficulty): void {
    const game = generateSudoku(difficulty);
    this.storeGame(game);
    flush();
    this.saveGame();
  }

  get currentBoard(): number[][] {
    return current;
  }

  get solutionBoard(): number[][] {
    return solution;
  }

  get puzzleBoard(): number[][] {
    return puzzle;
  }

  get difficulty(): Difficulty {
    return difficulty();
  }

  get mistakes(): number {
    return mistakes();
  }

  get elapsedSeconds(): number {
    return elapsed();
  }

  tickSecond(): void {
    setElapsed((seconds) => seconds + 1);
    flush();
  }

  incrementMistakes(): void {
    setMistakes((count) => count + 1);
    flush();
  }

  get isSolved(): boolean {
    return isSolvedBoard(gameController.currentBoard, gameController.solutionBoard);
  }

  setCurrentBoardValue(row: number, col: number, value: number): void {
    setCurrent((board) => {
      board[row][col] = value;
    });
    flush();
  }

  saveGame(): void {
    if (!this.currentBoard.length) return;
    localStorage.setItem(
      'game',
      btoa(
        JSON.stringify({
          solution: snapshot(solution),
          puzzle: snapshot(puzzle),
          current: snapshot(current),
          difficulty: difficulty(),
          mistakes: mistakes(),
          elapsed: elapsed(),
        })
      )
    );
  }

  /**
   * Loads the saved game, returning whether one was found. The loaded state
   * commits on the next flush; do not add flush() here (see the note at the
   * top of this file).
   */
  loadGame(): boolean {
    const raw = localStorage.getItem('game');
    if (!raw) return false;

    try {
      const parsed = JSON.parse(atob(raw));
      if (
        !parsed ||
        !Array.isArray(parsed.solution) ||
        !Array.isArray(parsed.puzzle) ||
        !Array.isArray(parsed.current) ||
        typeof parsed.difficulty !== 'string' ||
        typeof parsed.mistakes !== 'number'
      ) {
        localStorage.removeItem('game');
        return false;
      }

      this.storeGame(parsed);
      return true;
    } catch {
      localStorage.removeItem('game');
      return false;
    }
  }

  deleteGame(): void {
    localStorage.removeItem('game');
    this.storeGame({
      solution: [],
      puzzle: [],
      current: [],
      difficulty: 'Easy',
      mistakes: 0,
      elapsed: 0,
    });
    flush();
  }

  isCorrectGuess(row: number, col: number, value: number): boolean {
    if (!value) return false;
    const correctAnswer = this.solutionBoard[row][col];
    return value === correctAnswer;
  }

  isMistakenGuess(row: number, col: number, value: number): boolean {
    if (!value) return false;
    return !this.isCorrectGuess(row, col, value);
  }

  isFixedValue(row: number, col: number): boolean {
    return this.puzzleBoard[row][col] !== 0;
  }
}

export const gameController = new GameController();
