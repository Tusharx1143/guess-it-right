import { useState } from 'react';
import type { MultiplayerGameActions } from '../hooks/useMultiplayerGame';
import styles from './HomeScreen.module.css';

interface Props {
  actions: MultiplayerGameActions;
  isLoading: boolean;
  error: string | null;
}

type Mode = 'create' | 'join';

export function HomeScreen({ actions, isLoading, error }: Props) {
  const [name, setName] = useState('');
  const [mode, setMode] = useState<Mode>('create');
  const [code, setCode] = useState('');

  function handleSubmit() {
    const trimmedName = name.trim();
    if (!trimmedName) return;
    if (mode === 'create') {
      actions.createRoom(trimmedName);
    } else {
      const trimmedCode = code.trim().toUpperCase();
      if (trimmedCode.length !== 6) return;
      actions.joinRoom(trimmedCode, trimmedName);
    }
  }

  const canSubmit =
    name.trim().length > 0 &&
    (mode === 'create' || code.trim().length === 6) &&
    !isLoading;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Guess It Right! 🎮</h1>
        <p className={styles.subtitle}>2-player party game</p>
      </div>

      <div className={styles.form}>
        <div className={styles.field}>
          <input
            className={styles.input}
            type="text"
            placeholder="Your name"
            value={name}
            onChange={e => setName(e.target.value)}
            maxLength={20}
            disabled={isLoading}
            autoComplete="off"
            autoFocus
          />
        </div>

        <div className={styles.cards}>
          <button
            className={`${styles.modeCard} ${mode === 'create' ? styles.modeCardActive : ''}`}
            onClick={() => setMode('create')}
            disabled={isLoading}
            type="button"
          >
            <span className={styles.modeIcon}>🎲</span>
            <span className={styles.modeTitle}>Create Room</span>
            <span className={styles.modeDesc}>
              Start a new party and share the code with your friend
            </span>
          </button>

          <button
            className={`${styles.modeCard} ${mode === 'join' ? styles.modeCardActive : ''}`}
            onClick={() => setMode('join')}
            disabled={isLoading}
            type="button"
          >
            <span className={styles.modeIcon}>🔗</span>
            <span className={styles.modeTitle}>Join Room</span>
            <span className={styles.modeDesc}>
              Enter your friend's party code to join
            </span>
          </button>
        </div>

        {mode === 'join' && (
          <div className={styles.codeField}>
            <input
              className={`${styles.input} ${styles.codeInput}`}
              type="text"
              placeholder="Enter 6-char code"
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              maxLength={6}
              disabled={isLoading}
              autoComplete="off"
              spellCheck={false}
            />
          </div>
        )}

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        <button
          className={styles.submitBtn}
          onClick={handleSubmit}
          disabled={!canSubmit}
          type="button"
        >
          {isLoading ? (
            <span className={styles.spinner} aria-hidden="true" />
          ) : null}
          {isLoading
            ? 'Please wait...'
            : mode === 'create'
            ? 'Create Game'
            : 'Join Game'}
        </button>
      </div>
    </div>
  );
}
