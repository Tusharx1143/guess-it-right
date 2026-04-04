import type { Room, PlayerIdentity } from '../types/multiplayer';
import styles from './WaitingScreen.module.css';

interface Props {
  room: Room;
  identity: PlayerIdentity;
  onLeave: () => void;
}

export function WaitingScreen({ room, identity, onLeave }: Props) {
  const setterName =
    identity.playerNum === 2 ? room.player1_name : (room.player2_name ?? 'Other player');

  return (
    <div className={styles.container}>
      <div style={{ display: 'flex', justifyContent: 'flex-start', width: '100%', marginBottom: '0.5rem' }}>
        <button
          onClick={onLeave}
          style={{
            background: 'none', border: '1px solid rgba(148,163,184,0.3)',
            borderRadius: '8px', color: 'var(--text-muted)', cursor: 'pointer',
            fontSize: '0.85rem', padding: '0.4rem 0.9rem',
          }}
        >
          ← Leave
        </button>
      </div>
      <div className={styles.spinnerWrap}>
        <div className={styles.spinnerOuter}>
          <div className={styles.spinnerInner} />
        </div>
      </div>

      <div className={styles.textBlock}>
        <p className={styles.waitingText}>
          Waiting for{' '}
          <span className={styles.setterName}>{setterName}</span>{' '}
          to set a word
          <span className={styles.dots}>
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        </p>
      </div>

      <div className={styles.rulesBox}>
        <h2 className={styles.rulesTitle}>How It Works</h2>
        <ul className={styles.rulesList}>
          <li>7 chances to guess letters</li>
          <li>Get 3+ right → unlock 5 bonus chances</li>
          <li>2 lifelines for +2 chances each</li>
          <li>Guess the full word anytime to win</li>
        </ul>
      </div>
    </div>
  );
}
