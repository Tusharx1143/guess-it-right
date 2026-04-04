import { useState } from 'react';
import type { PlayerIdentity } from '../types/multiplayer';
import type { MultiplayerGameActions } from '../hooks/useMultiplayerGame';
import { type Category, CATEGORY_LABELS, getWord } from '../data/words';
import styles from './SetWordScreen.module.css';

interface Props {
  identity: PlayerIdentity;
  actions: MultiplayerGameActions;
  isLoading: boolean;
}

type Tab = 'type' | 'category';

const CATEGORIES: Category[] = ['animals', 'plants', 'fruits', 'vegetables', 'bollywood'];

export function SetWordScreen({ identity, actions, isLoading }: Props) {
  const [tab, setTab] = useState<Tab>('type');

  // Type-a-word state
  const [typedWord, setTypedWord] = useState('');
  const [typedHint, setTypedHint] = useState('');

  // Pick-from-category state
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [pickedWord, setPickedWord] = useState('');
  const [pickedHint, setPickedHint] = useState('');

  function handleWordInput(value: string) {
    const cleaned = value.toUpperCase().replace(/[^A-Z]/g, '');
    setTypedWord(cleaned.slice(0, 20));
  }

  function handleCategorySelect(cat: Category) {
    const entry = getWord(cat, 'medium');
    setSelectedCategory(cat);
    setPickedWord(entry.word);
    setPickedHint(entry.hint);
  }

  function handleReRoll(cat: Category) {
    const entry = getWord(cat, 'medium');
    setPickedWord(entry.word);
    setPickedHint(entry.hint);
  }

  function handleSubmit() {
    if (tab === 'type' && typedWord.length > 0) {
      actions.submitWord(typedWord, typedHint, null);
    } else if (tab === 'category' && pickedWord && selectedCategory) {
      actions.submitWord(pickedWord, pickedHint, selectedCategory);
    }
  }

  const canSubmit =
    !isLoading &&
    (tab === 'type' ? typedWord.length > 0 : pickedWord.length > 0);

  const wordPreview =
    tab === 'type'
      ? typedWord
          .split('')
          .map(() => '_')
          .join(' ') || '_ _ _ _ _'
      : pickedWord
          .split('')
          .map(() => '_')
          .join(' ') || '';

  return (
    <div className={styles.container}>
      <div style={{ display: 'flex', justifyContent: 'flex-start', width: '100%', marginBottom: '0.5rem' }}>
        <button
          onClick={() => actions.leaveRoom()}
          style={{
            background: 'none', border: '1px solid rgba(148,163,184,0.3)',
            borderRadius: '8px', color: 'var(--text-muted)', cursor: 'pointer',
            fontSize: '0.85rem', padding: '0.4rem 0.9rem',
          }}
          disabled={isLoading}
          type="button"
        >
          ← Leave
        </button>
      </div>
      <div className={styles.header}>
        <h1 className={styles.title}>Your Turn to Set a Word!</h1>
        <p className={styles.playerTag}>{identity.playerName}</p>
      </div>

      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${tab === 'type' ? styles.tabActive : ''}`}
          onClick={() => setTab('type')}
          type="button"
          disabled={isLoading}
        >
          Type a Word
        </button>
        <button
          className={`${styles.tab} ${tab === 'category' ? styles.tabActive : ''}`}
          onClick={() => setTab('category')}
          type="button"
          disabled={isLoading}
        >
          Pick from Category
        </button>
      </div>

      {tab === 'type' ? (
        <div className={styles.typePanel}>
          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="word-input">
              Your Word
            </label>
            <input
              id="word-input"
              className={`${styles.input} ${styles.wordInput}`}
              type="text"
              placeholder="TYPE A WORD"
              value={typedWord}
              onChange={e => handleWordInput(e.target.value)}
              disabled={isLoading}
              autoComplete="off"
              spellCheck={false}
              autoFocus
            />
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="hint-input">
              Hint <span className={styles.optional}>(optional)</span>
            </label>
            <input
              id="hint-input"
              className={styles.input}
              type="text"
              placeholder="Add a hint (optional)"
              value={typedHint}
              onChange={e => setTypedHint(e.target.value)}
              maxLength={80}
              disabled={isLoading}
              autoComplete="off"
            />
          </div>

          <div className={styles.previewBox}>
            <p className={styles.previewLabel}>Word Preview</p>
            <p className={styles.previewLetters}>{wordPreview}</p>
            {typedWord.length > 0 && (
              <p className={styles.previewMeta}>{typedWord.length} letters</p>
            )}
          </div>
        </div>
      ) : (
        <div className={styles.categoryPanel}>
          <div className={styles.categoryGrid}>
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                className={`${styles.categoryCard} ${selectedCategory === cat ? styles.categoryCardActive : ''}`}
                onClick={() =>
                  selectedCategory === cat
                    ? handleReRoll(cat)
                    : handleCategorySelect(cat)
                }
                type="button"
                disabled={isLoading}
              >
                <span className={styles.categoryLabel}>{CATEGORY_LABELS[cat]}</span>
                {selectedCategory === cat && (
                  <span className={styles.reRollHint}>Click to re-roll</span>
                )}
              </button>
            ))}
          </div>

          {pickedWord && selectedCategory && (
            <div className={styles.pickedWordBox}>
              <p className={styles.pickedLabel}>Word for guesser:</p>
              <p className={styles.pickedWord}>{pickedWord}</p>
              {pickedHint && (
                <p className={styles.pickedHint}>"{pickedHint}"</p>
              )}
            </div>
          )}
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
        {isLoading ? 'Submitting...' : 'Let Them Guess! →'}
      </button>
    </div>
  );
}
