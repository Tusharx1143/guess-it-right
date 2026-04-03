import styles from './Keyboard.module.css';

interface Props {
  alphabet: string[];
  guessedLetters: string[];
  word: string;
  onLetter: (letter: string) => void;
  disabled: boolean;
}

const ROWS = [
  'QWERTYUIOP'.split(''),
  'ASDFGHJKL'.split(''),
  'ZXCVBNM'.split(''),
];

export function Keyboard({ guessedLetters, word, onLetter, disabled }: Props) {
  function getStatus(letter: string): 'correct' | 'wrong' | 'idle' {
    if (!guessedLetters.includes(letter)) return 'idle';
    return word.includes(letter) ? 'correct' : 'wrong';
  }

  return (
    <div className={styles.keyboard}>
      {ROWS.map((row, ri) => (
        <div key={ri} className={styles.row}>
          {row.map(letter => {
            const status = getStatus(letter);
            return (
              <button
                key={letter}
                className={`${styles.key} ${styles[status]}`}
                onClick={() => onLetter(letter)}
                disabled={disabled || status !== 'idle'}
                aria-label={`Guess letter ${letter}`}
              >
                {letter}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
