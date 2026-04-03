import { useState, useCallback } from 'react';
import { type Category, type Difficulty, type WordEntry, getWord } from '../data/words';

export type GamePhase = 'menu' | 'playing' | 'won' | 'lost';

const INITIAL_CHANCES = 7;
const BONUS_CHANCES = 5;
const BONUS_THRESHOLD = 3; // correct guesses needed in first 7
const LIFELINE_COUNT = 2;
const LIFELINE_ATTEMPTS = 2;

export interface GameState {
  phase: GamePhase;
  category: Category | null;
  difficulty: Difficulty | null;
  entry: WordEntry | null;
  guessedLetters: string[];   // all letters tried
  correctLetters: string[];   // correct letters in word-order
  chancesLeft: number;
  totalChances: number;
  lifelinesLeft: number;
  bonusUnlocked: boolean;
  // first-7 tracking
  correctInFirst7: number;
  attemptsUsed: number;       // counts only within the first 7
  hintUsed: boolean;
  wordGuessInput: string;
  wordGuessError: string;
}

export interface GameActions {
  startGame: (category: Category, difficulty: Difficulty) => void;
  guessLetter: (letter: string) => void;
  useLifeline: () => void;
  setWordGuessInput: (val: string) => void;
  submitWordGuess: () => void;
  returnToMenu: () => void;
  useHint: () => void;
}

function deriveCorrectLetters(word: string, guessedLetters: string[]): string[] {
  // Return letters from word (in word order, unique) that have been guessed
  const seen = new Set<string>();
  const result: string[] = [];
  for (const ch of word) {
    if (!seen.has(ch) && guessedLetters.includes(ch)) {
      seen.add(ch);
      result.push(ch);
    }
  }
  return result;
}

function checkWin(word: string, guessedLetters: string[]): boolean {
  const uniqueLetters = new Set(word.split(''));
  return [...uniqueLetters].every(ch => guessedLetters.includes(ch));
}

export function useGame(): [GameState, GameActions] {
  const [state, setState] = useState<GameState>({
    phase: 'menu',
    category: null,
    difficulty: null,
    entry: null,
    guessedLetters: [],
    correctLetters: [],
    chancesLeft: INITIAL_CHANCES,
    totalChances: INITIAL_CHANCES,
    lifelinesLeft: LIFELINE_COUNT,
    bonusUnlocked: false,
    correctInFirst7: 0,
    attemptsUsed: 0,
    hintUsed: false,
    wordGuessInput: '',
    wordGuessError: '',
  });

  const startGame = useCallback((category: Category, difficulty: Difficulty) => {
    const entry = getWord(category, difficulty);
    setState({
      phase: 'playing',
      category,
      difficulty,
      entry,
      guessedLetters: [],
      correctLetters: [],
      chancesLeft: INITIAL_CHANCES,
      totalChances: INITIAL_CHANCES,
      lifelinesLeft: LIFELINE_COUNT,
      bonusUnlocked: false,
      correctInFirst7: 0,
      attemptsUsed: 0,
      hintUsed: false,
      wordGuessInput: '',
      wordGuessError: '',
    });
  }, []);

  const guessLetter = useCallback((letter: string) => {
    setState(prev => {
      if (prev.phase !== 'playing' || !prev.entry) return prev;
      const L = letter.toUpperCase();
      if (prev.guessedLetters.includes(L)) return prev;
      if (prev.chancesLeft <= 0) return prev;

      const word = prev.entry.word;
      const isCorrect = word.includes(L);
      const newGuessed = [...prev.guessedLetters, L];
      const newCorrect = deriveCorrectLetters(word, newGuessed);

      // Track first-7 bonus logic
      let { correctInFirst7, attemptsUsed, bonusUnlocked, totalChances } = prev;
      const stillInFirst7 = attemptsUsed < INITIAL_CHANCES;

      if (!isCorrect) {
        // wrong guess costs a chance
        if (stillInFirst7) attemptsUsed++;
      } else {
        // correct guess in first 7 tracking
        if (stillInFirst7) {
          correctInFirst7++;
          attemptsUsed++; // a correct guess also counts toward the 7
        }
      }

      // Unlock bonus if threshold hit exactly now
      if (!bonusUnlocked && correctInFirst7 >= BONUS_THRESHOLD) {
        bonusUnlocked = true;
        totalChances = INITIAL_CHANCES + BONUS_CHANCES;
      }

      const chancesLeft = isCorrect ? prev.chancesLeft : prev.chancesLeft - 1;
      const won = checkWin(word, newGuessed);
      const lost = !won && chancesLeft <= 0;

      return {
        ...prev,
        guessedLetters: newGuessed,
        correctLetters: newCorrect,
        chancesLeft,
        totalChances,
        bonusUnlocked,
        correctInFirst7,
        attemptsUsed,
        phase: won ? 'won' : lost ? 'lost' : 'playing',
        wordGuessError: '',
      };
    });
  }, []);

  const useLifeline = useCallback(() => {
    setState(prev => {
      if (prev.phase !== 'playing' || prev.lifelinesLeft <= 0) return prev;
      return {
        ...prev,
        lifelinesLeft: prev.lifelinesLeft - 1,
        chancesLeft: prev.chancesLeft + LIFELINE_ATTEMPTS,
        totalChances: prev.totalChances + LIFELINE_ATTEMPTS,
      };
    });
  }, []);

  const useHint = useCallback(() => {
    setState(prev => {
      if (prev.phase !== 'playing' || prev.hintUsed || prev.chancesLeft <= 1) return prev;
      return {
        ...prev,
        hintUsed: true,
        chancesLeft: prev.chancesLeft - 1,
      };
    });
  }, []);

  const setWordGuessInput = useCallback((val: string) => {
    setState(prev => ({ ...prev, wordGuessInput: val.toUpperCase(), wordGuessError: '' }));
  }, []);

  const submitWordGuess = useCallback(() => {
    setState(prev => {
      if (prev.phase !== 'playing' || !prev.entry) return prev;
      const guess = prev.wordGuessInput.trim().toUpperCase();
      if (!guess) return { ...prev, wordGuessError: 'Please type a word first.' };

      if (guess === prev.entry.word) {
        return { ...prev, phase: 'won', wordGuessError: '' };
      } else {
        const chancesLeft = prev.chancesLeft - 1;
        const lost = chancesLeft <= 0;
        return {
          ...prev,
          chancesLeft,
          phase: lost ? 'lost' : 'playing',
          wordGuessError: lost ? '' : 'Wrong word! Try again.',
          wordGuessInput: '',
        };
      }
    });
  }, []);

  const returnToMenu = useCallback(() => {
    setState(prev => ({ ...prev, phase: 'menu' }));
  }, []);

  const actions: GameActions = {
    startGame,
    guessLetter,
    useLifeline,
    setWordGuessInput,
    submitWordGuess,
    returnToMenu,
    useHint,
  };

  return [state, actions];
}
