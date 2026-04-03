import { useState } from 'react';
import type { Room, PlayerIdentity } from '../types/multiplayer';
import type { MultiplayerGameActions } from '../hooks/useMultiplayerGame';
import styles from './LobbyScreen.module.css';

interface Props {
  room: Room;
  identity: PlayerIdentity;
  actions: MultiplayerGameActions;
}

export function LobbyScreen({ room, identity, actions }: Props) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback: select text manually
    }
  }

  const bothJoined = room.player2_id !== null && room.player2_name !== null;
  const isWaiting = room.status === 'waiting';

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Party Lobby</h1>
        <button
          className={styles.leaveBtn}
          onClick={actions.leaveRoom}
          type="button"
        >
          ← Leave
        </button>
      </div>

      <div className={styles.codeSection}>
        <p className={styles.codeLabel}>ROOM CODE</p>
        <div className={styles.codeRow}>
          <div className={styles.codeBox}>{room.code}</div>
          <button
            className={`${styles.copyBtn} ${copied ? styles.copyBtnCopied : ''}`}
            onClick={handleCopy}
            type="button"
            aria-label="Copy room code"
          >
            {copied ? '✓' : '📋'}
          </button>
        </div>
        <p className={styles.codeHint}>Share this code with your friend</p>
      </div>

      <div className={styles.playersSection}>
        <h2 className={styles.sectionTitle}>Players</h2>
        <div className={styles.playerSlots}>
          <div className={`${styles.playerSlot} ${styles.playerSlotReady}`}>
            <div className={`${styles.avatar} ${styles.avatarP1}`}>P1</div>
            <div className={styles.playerInfo}>
              <span className={styles.playerName}>{room.player1_name}</span>
              {identity.playerNum === 1 && (
                <span className={styles.youTag}>You</span>
              )}
              <span className={styles.readyBadge}>Ready</span>
            </div>
          </div>

          <div
            className={`${styles.playerSlot} ${bothJoined ? styles.playerSlotReady : styles.playerSlotWaiting}`}
          >
            {bothJoined ? (
              <>
                <div className={`${styles.avatar} ${styles.avatarP2}`}>P2</div>
                <div className={styles.playerInfo}>
                  <span className={styles.playerName}>{room.player2_name}</span>
                  {identity.playerNum === 2 && (
                    <span className={styles.youTag}>You</span>
                  )}
                  <span className={styles.readyBadge}>Ready</span>
                </div>
              </>
            ) : (
              <>
                <div className={`${styles.avatar} ${styles.avatarEmpty}`}>?</div>
                <div className={styles.playerInfo}>
                  <span className={styles.waitingName}>
                    Waiting for player
                    <span className={styles.dots}>
                      <span>.</span>
                      <span>.</span>
                      <span>.</span>
                    </span>
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className={styles.status}>
        {isWaiting && !bothJoined ? (
          <p className={styles.statusText}>Share the code above with your friend!</p>
        ) : (
          <p className={`${styles.statusText} ${styles.statusReady}`}>
            Both players ready! Starting...
          </p>
        )}
      </div>
    </div>
  );
}
