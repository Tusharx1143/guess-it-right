import { useState } from 'react';
import { type Category, type Difficulty, CATEGORY_LABELS, DIFFICULTY_LABELS } from '../data/words';
import { type GameActions } from '../hooks/useGame';
import styles from './MenuScreen.module.css';

interface Props {
  onStart: GameActions['startGame'];
}

const CATEGORIES: Category[] = ['animals', 'plants', 'fruits', 'vegetables', 'bollywood'];
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

const DIFFICULTY_DESC: Record<Difficulty, string> = {
  easy: '3–4 letters · more common words',
  medium: '5–6 letters · moderate words',
  hard: '7+ letters · rare or tricky words',
};

export function MenuScreen({ onStart }: Props) {
  const [category, setCategory] = useState<Category | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);

  function handleStart() {
    if (category && difficulty) onStart(category, difficulty);
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Guess It Right!</h1>
        <p className={styles.subtitle}>Pick a category and test your knowledge</p>
      </div>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Choose Category</h2>
        <div className={styles.grid}>
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              className={`${styles.card} ${category === cat ? styles.selected : ''}`}
              onClick={() => setCategory(cat)}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Choose Difficulty</h2>
        <div className={styles.diffGrid}>
          {DIFFICULTIES.map(diff => (
            <button
              key={diff}
              className={`${styles.diffCard} ${styles[diff]} ${difficulty === diff ? styles.selectedDiff : ''}`}
              onClick={() => setDifficulty(diff)}
            >
              <span className={styles.diffLabel}>{DIFFICULTY_LABELS[diff]}</span>
              <span className={styles.diffDesc}>{DIFFICULTY_DESC[diff]}</span>
            </button>
          ))}
        </div>
      </section>

      <div className={styles.rulesBox}>
        <h3 className={styles.rulesTitle}>How to Play</h3>
        <ul className={styles.rules}>
          <li>Guess letters one at a time — 7 starting chances</li>
          <li>Get 3+ correct in the first 7 → unlock 5 bonus chances</li>
          <li>Use up to 2 lifelines, each gives 2 extra chances</li>
          <li>Type the full word anytime to win instantly</li>
        </ul>
      </div>

      <button
        className={styles.startBtn}
        onClick={handleStart}
        disabled={!category || !difficulty}
      >
        Start Game
      </button>
    </div>
  );
}
