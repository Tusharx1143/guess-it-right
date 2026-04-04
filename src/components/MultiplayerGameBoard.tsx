import { useState } from 'react';
import type { MultiplayerGameState, MultiplayerGameActions } from '../hooks/useMultiplayerGame';
import { Keyboard } from './Keyboard';
import styles from './GameBoard.module.css';

interface Props {
  state: MultiplayerGameState;
  actions: MultiplayerGameActions;
}

export function MultiplayerGameBoard({ state, actions }: Props) {
  const [showHint, setShowHint] = useState(false);
  const { round, identity, room, wordGuessInput, wordGuessError, isLoading } = state;

  if (!round || !identity || !room) return null;

  const isGuesser = round.setter_player !== identity.playerNum;
  const gameOver = round.status !== 'active';
  const inFinalPhase = round.final_word_attempts !== null;
  const chanceFill = Math.max(0, round.chances_left / round.total_chances);

  function handleHintClick() {
    if (!isGuesser || !round || round.hint_used || gameOver) return;
    setShowHint(true);
    void actions.useHint();
  }

  const opponentName = identity.playerNum === 1 ? room.player2_name : room.player1_name;

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={actions.leaveRoom}>← Leave</button>
        <div className={styles.meta}>
          <span className={styles.badge}>
            {isGuesser ? `${identity.playerName} guessing` : `${opponentName ?? 'Opponent'} guessing`}
          </span>
          <span className={styles.badge}>Round {round.round_number}</span>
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
      </div>

      {/* Word info */}
      <div className={styles.wordMeta}>
        <span className={styles.wordLengthHint}>{round.word_length}-letter word</span>
        {round.category && (
          <span className={styles.wordLengthHint} style={{ marginLeft: '0.75rem', opacity: 0.7 }}>
            · {round.category}
          </span>
        )}
      </div>

      {/* Correct letters (green) and wrong letters (separate row) */}
      <div className={styles.lettersDisplay}>
        {round.correct_letters.length === 0 && round.guessed_letters.length === 0 ? (
          <span className={styles.noLetters}>
            {isGuesser ? 'Guess letters — correct ones appear here' : `Watching ${opponentName ?? 'opponent'} guess…`}
          </span>
        ) : (
          <>
            {round.correct_letters.length > 0 && (
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                {round.correct_letters.map((ch, i) => (
                  <span key={`correct-${ch}-${i}`} className={styles.letter}>{ch}</span>
                ))}
              </div>
            )}
            {round.guessed_letters.filter(l => !round.correct_letters.includes(l)).length > 0 && (
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'center', marginTop: round.correct_letters.length > 0 ? '0.5rem' : 0 }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', width: '100%', textAlign: 'center' }}>Not in word:</span>
                {round.guessed_letters
                  .filter(l => !round.correct_letters.includes(l))
                  .map((ch, i) => (
                    <span key={`wrong-${ch}-${i}`} style={{
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      width: '36px', height: '40px', borderRadius: '8px',
                      background: 'rgba(71,85,105,0.3)', border: '1px solid transparent',
                      color: 'var(--text-muted)', fontWeight: 700, fontSize: '1rem',
                      textDecoration: 'line-through',
                    }}>
                      {ch}
                    </span>
                  ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Final phase banner */}
      {isGuesser && !gameOver && inFinalPhase && (
        <div style={{
          width: '100%', background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.4)',
          borderRadius: '12px', padding: '0.75rem 1rem', textAlign: 'center',
        }}>
          <p style={{ margin: 0, color: '#fbbf24', fontWeight: 700, fontSize: '0.9rem' }}>
            ⚠️ No letter guesses left — {round.final_word_attempts} word guess{round.final_word_attempts === 1 ? '' : 'es'} remaining!
          </p>
        </div>
      )}

      {/* Controls — guesser only, active only */}
      {isGuesser && !gameOver && (
        <div className={styles.controls}>
          <div className={styles.lifelineRow}>
            <button
              className={styles.lifelineBtn}
              onClick={() => void actions.useLifeline()}
              disabled={round.lifelines_left <= 0 || inFinalPhase}
            >
              💊 Lifeline {round.lifelines_left > 0 ? `(${round.lifelines_left} left)` : '(used up)'}
            </button>
            <button
              className={`${styles.hintBtn} ${round.hint_used ? styles.hintUsed : ''}`}
              onClick={round.hint_used ? () => setShowHint(true) : handleHintClick}
            >
              💡 {round.hint_used ? 'Show Hint' : 'Hint (-1 chance)'}
            </button>
          </div>

          {showHint && round.hint_revealed && (
            <div className={styles.hintBox}>{round.hint_revealed}</div>
          )}

          <div className={styles.wordGuessRow}>
            <input
              className={styles.wordInput}
              type="text"
              value={wordGuessInput}
              onChange={e => actions.setWordGuessInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !isLoading) void actions.guessWord(); }}
              placeholder="Type the full word…"
              maxLength={30}
              spellCheck={false}
              autoComplete="off"
              disabled={isLoading}
            />
            <button className={styles.guessBtn} onClick={() => void actions.guessWord()} disabled={isLoading}>
              {isLoading ? '…' : 'Guess!'}
            </button>
          </div>
          {wordGuessError && <p className={styles.wordError}>{wordGuessError}</p>}
        </div>
      )}

      {/* Setter watching */}
      {!isGuesser && !gameOver && (
        <div className={styles.controls}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', textAlign: 'center', margin: 0 }}>
            {opponentName ?? 'Opponent'} is guessing your word…
          </p>
        </div>
      )}

      {/* QWERTY keyboard — guesser only, disabled in final phase */}
      {isGuesser && !gameOver && (
        <Keyboard
          guessedLetters={round.guessed_letters}
          correctLetters={round.correct_letters}
          onLetter={l => void actions.guessLetter(l)}
          disabled={inFinalPhase || isLoading}
        />
      )}
    </div>
  );
}
