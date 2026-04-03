import { useState } from 'react';
import { type GameState, type GameActions } from '../hooks/useGame';
import { CATEGORY_LABELS, DIFFICULTY_LABELS } from '../data/words';
import { Keyboard } from './Keyboard';
import styles from './GameBoard.module.css';

interface Props {
  state: GameState;
  actions: GameActions;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function GameBoard({ state, actions }: Props) {
  const [showHint, setShowHint] = useState(false);

  const {
    entry,
    category,
    difficulty,
    correctLetters,
    guessedLetters,
    chancesLeft,
    totalChances,
    lifelinesLeft,
    bonusUnlocked,
    hintUsed,
    wordGuessInput,
    wordGuessError,
    phase,
  } = state;

  if (!entry || !category || !difficulty) return null;

  const chanceFill = Math.max(0, chancesLeft / totalChances);
  const isWon = phase === 'won';
  const isLost = phase === 'lost';
  const gameOver = isWon || isLost;

  function handleLetterKey(letter: string) {
    if (!gameOver) actions.guessLetter(letter);
  }

  function handleHintClick() {
    if (!hintUsed && !gameOver) {
      setShowHint(true);
      actions.useHint();
    } else {
      setShowHint(true);
    }
  }

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={actions.returnToMenu}>← Menu</button>
        <div className={styles.meta}>
          <span className={styles.badge}>{CATEGORY_LABELS[category]}</span>
          <span className={`${styles.badge} ${styles[difficulty]}`}>{DIFFICULTY_LABELS[difficulty]}</span>
        </div>
      </div>

      {/* Chances bar */}
      <div className={styles.chancesSection}>
        <div className={styles.chancesRow}>
          <span className={styles.chancesLabel}>Chances</span>
          <span className={styles.chancesCount}>
            <span className={chancesLeft <= 2 ? styles.danger : ''}>{chancesLeft}</span>
            <span className={styles.chancesTotal}> / {totalChances}</span>
          </span>
        </div>
        <div className={styles.progressTrack}>
          <div
            className={styles.progressFill}
            style={{
              width: `${chanceFill * 100}%`,
              background: chanceFill > 0.5 ? '#34d399' : chanceFill > 0.25 ? '#fbbf24' : '#f87171',
            }}
          />
        </div>
        {bonusUnlocked && (
          <p className={styles.bonusTag}>+5 Bonus Unlocked!</p>
        )}
      </div>

      {/* Word length hint */}
      <div className={styles.wordMeta}>
        <span className={styles.wordLengthHint}>{entry.word.length}-letter word</span>
      </div>

      {/* Correct letters display */}
      <div className={styles.lettersDisplay}>
        {correctLetters.length === 0 ? (
          <span className={styles.noLetters}>Guess letters to reveal them here</span>
        ) : (
          correctLetters.map((ch, i) => (
            <span key={`${ch}-${i}`} className={styles.letter}>{ch}</span>
          ))
        )}
      </div>

      {/* Game over overlay */}
      {gameOver && (
        <div className={`${styles.resultBanner} ${isWon ? styles.won : styles.lost}`}>
          {isWon ? (
            <>
              <span className={styles.resultIcon}>🎉</span>
              <span className={styles.resultText}>You got it! The word was</span>
              <span className={styles.resultWord}>{entry.word}</span>
            </>
          ) : (
            <>
              <span className={styles.resultIcon}>💀</span>
              <span className={styles.resultText}>The word was</span>
              <span className={styles.resultWord}>{entry.word}</span>
            </>
          )}
          <button className={styles.playAgainBtn} onClick={actions.returnToMenu}>
            Play Again
          </button>
        </div>
      )}

      {/* Controls row */}
      {!gameOver && (
        <div className={styles.controls}>
          {/* Lifelines */}
          <div className={styles.lifelineRow}>
            <button
              className={styles.lifelineBtn}
              onClick={actions.useLifeline}
              disabled={lifelinesLeft <= 0}
              title="Use lifeline (+2 chances)"
            >
              💊 Lifeline {lifelinesLeft > 0 ? `(${lifelinesLeft} left)` : '(used up)'}
            </button>

            <button
              className={`${styles.hintBtn} ${hintUsed ? styles.hintUsed : ''}`}
              onClick={handleHintClick}
              title={hintUsed ? 'Hint already used' : 'Get a hint (-1 chance)'}
            >
              💡 {hintUsed ? 'Hint used' : 'Hint (-1 chance)'}
            </button>
          </div>

          {showHint && (
            <div className={styles.hintBox}>
              {entry.hint}
            </div>
          )}

          {/* Full word guess */}
          <div className={styles.wordGuessRow}>
            <input
              className={styles.wordInput}
              type="text"
              value={wordGuessInput}
              onChange={e => actions.setWordGuessInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && actions.submitWordGuess()}
              placeholder="Type the full word…"
              maxLength={30}
              spellCheck={false}
              autoComplete="off"
            />
            <button className={styles.guessBtn} onClick={actions.submitWordGuess}>
              Guess!
            </button>
          </div>
          {wordGuessError && <p className={styles.wordError}>{wordGuessError}</p>}
        </div>
      )}

      {/* Letter keyboard */}
      {!gameOver && (
        <Keyboard
          alphabet={ALPHABET}
          guessedLetters={guessedLetters}
          word={entry.word}
          onLetter={handleLetterKey}
          disabled={gameOver}
        />
      )}
    </div>
  );
}
