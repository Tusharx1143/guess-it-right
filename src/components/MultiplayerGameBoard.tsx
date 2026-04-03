import { useState } from 'react';
import type { MultiplayerGameState, MultiplayerGameActions } from '../hooks/useMultiplayerGame';
import { Keyboard } from './Keyboard';
import styles from './GameBoard.module.css';

interface Props {
  state: MultiplayerGameState;
  actions: MultiplayerGameActions;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function MultiplayerGameBoard({ state, actions }: Props) {
  const [showHint, setShowHint] = useState(false);

  const { round, identity, room, wordGuessInput, wordGuessError } = state;

  if (!round || !identity || !room) return null;

  const isGuesser = round.setter_player !== identity.playerNum;
  const gameOver = round.status !== 'active';

  // The word never leaves the server — we display all guessed letters in order.
  // Keyboard coloring relies on correct_letters stored in the round (set by edge fn).

  const chanceFill = Math.max(0, round.chances_left / round.total_chances);

  function handleHintClick() {
    if (!isGuesser || !round || round.hint_used || gameOver) return;
    setShowHint(true);
    void actions.useHint();
  }

  function handleShowHint() {
    setShowHint(true);
  }

  const setterName = identity.playerNum === 1 ? room.player2_name : room.player1_name;
  const myName = identity.playerName;

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={actions.leaveRoom}>← Leave</button>
        <div className={styles.meta}>
          <span className={styles.badge}>{isGuesser ? `${myName} guessing` : `${setterName ?? 'Opponent'} guessing`}</span>
          <span className={`${styles.badge}`}>Round {round.round_number}</span>
        </div>
      </div>

      {/* Chances bar */}
      <div className={styles.chancesSection}>
        <div className={styles.chancesRow}>
          <span className={styles.chancesLabel}>Chances</span>
          <span className={styles.chancesCount}>
            <span className={round.chances_left <= 2 ? styles.danger : ''}>{round.chances_left}</span>
            <span className={styles.chancesTotal}> / {round.total_chances}</span>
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
        {round.bonus_unlocked && (
          <p className={styles.bonusTag}>+5 Bonus Unlocked!</p>
        )}
      </div>

      {/* Word length */}
      <div className={styles.wordMeta}>
        <span className={styles.wordLengthHint}>{round.word_length}-letter word</span>
        {round.category && (
          <span className={styles.wordLengthHint} style={{ marginLeft: '0.75rem', opacity: 0.7 }}>
            · Category: {round.category}
          </span>
        )}
      </div>

      {/* Guessed letters display */}
      <div className={styles.lettersDisplay}>
        {round.guessed_letters.length === 0 ? (
          <span className={styles.noLetters}>
            {isGuesser ? 'Guess letters to reveal them here' : 'Waiting for opponent to guess…'}
          </span>
        ) : (
          round.guessed_letters.map((ch, i) => (
            <span key={`${ch}-${i}`} className={styles.letter}>{ch}</span>
          ))
        )}
      </div>

      {/* Game over overlay */}
      {gameOver && (
        <div className={`${styles.resultBanner} ${round.status === 'won' ? styles.won : styles.lost}`}>
          {round.status === 'won' ? (
            <>
              <span className={styles.resultIcon}>🎉</span>
              <span className={styles.resultText}>{isGuesser ? 'You guessed it!' : 'They got it!'}</span>
            </>
          ) : (
            <>
              <span className={styles.resultIcon}>💀</span>
              <span className={styles.resultText}>{isGuesser ? 'Out of chances!' : 'They ran out!'}</span>
            </>
          )}
        </div>
      )}

      {/* Controls — only for guesser, only when active */}
      {isGuesser && !gameOver && (
        <div className={styles.controls}>
          <div className={styles.lifelineRow}>
            <button
              className={styles.lifelineBtn}
              onClick={() => void actions.useLifeline()}
              disabled={round.lifelines_left <= 0}
              title="Use lifeline (+2 chances)"
            >
              💊 Lifeline {round.lifelines_left > 0 ? `(${round.lifelines_left} left)` : '(used up)'}
            </button>

            <button
              className={`${styles.hintBtn} ${round.hint_used ? styles.hintUsed : ''}`}
              onClick={round.hint_used ? handleShowHint : handleHintClick}
              title={round.hint_used ? 'Show hint' : 'Get a hint (-1 chance)'}
            >
              💡 {round.hint_used ? 'Show Hint' : 'Hint (-1 chance)'}
            </button>
          </div>

          {(showHint && round.hint_revealed) && (
            <div className={styles.hintBox}>{round.hint_revealed}</div>
          )}

          <div className={styles.wordGuessRow}>
            <input
              className={styles.wordInput}
              type="text"
              value={wordGuessInput}
              onChange={e => actions.setWordGuessInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') void actions.guessWord(); }}
              placeholder="Type the full word…"
              maxLength={30}
              spellCheck={false}
              autoComplete="off"
            />
            <button className={styles.guessBtn} onClick={() => void actions.guessWord()}>
              Guess!
            </button>
          </div>
          {wordGuessError && <p className={styles.wordError}>{wordGuessError}</p>}
        </div>
      )}

      {/* Setter view during guessing */}
      {!isGuesser && !gameOver && (
        <div className={styles.controls}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', textAlign: 'center', margin: 0 }}>
            Watching {room.player1_id === identity.playerId ? room.player2_name : room.player1_name} guess your word…
          </p>
        </div>
      )}

      {/* Keyboard — only for guesser */}
      {isGuesser && !gameOver && (
        <Keyboard
          alphabet={ALPHABET}
          guessedLetters={round.guessed_letters}
          word=""
          onLetter={l => void actions.guessLetter(l)}
          disabled={gameOver || !isGuesser}
        />
      )}
    </div>
  );
}
