import type { Room, PlayerIdentity } from '../types/multiplayer';
import type { MultiplayerGameActions } from '../hooks/useMultiplayerGame';
import styles from './DisconnectedScreen.module.css';

interface Props {
  room: Room;
  identity: PlayerIdentity;
  actions: MultiplayerGameActions;
}

export function DisconnectedScreen({ room, identity, actions }: Props) {
  const otherPlayerName =
    identity.playerNum === 1
      ? (room.player2_name ?? 'Other player')
      : room.player1_name;

  return (
    <div className={styles.container}>
      <div className={styles.iconWrap}>
        <span className={styles.icon}>📡</span>
        <div className={styles.pulse} aria-hidden="true" />
      </div>

      <div className={styles.textBlock}>
        <h1 className={styles.title}>Connection Lost</h1>
        <p className={styles.body}>
          <span className={styles.playerName}>{otherPlayerName}</span>
          {' '}disconnected. Waiting for them to reconnect...
        </p>
        <p className={styles.hint}>
          They have 60 seconds to reconnect before the session ends.
        </p>
      </div>

      <button
        className={styles.leaveBtn}
        onClick={actions.leaveRoom}
        type="button"
      >
        Leave Room
      </button>
    </div>
  );
}
