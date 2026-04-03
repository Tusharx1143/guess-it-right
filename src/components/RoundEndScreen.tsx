import type { Room, Round, PlayerIdentity } from '../types/multiplayer';
import type { MultiplayerGameActions } from '../hooks/useMultiplayerGame';
import styles from './RoundEndScreen.module.css';

interface Props {
  room: Room;
  round: Round;
  identity: PlayerIdentity;
  revealedWord: string | null;
  actions: MultiplayerGameActions;
}

export function RoundEndScreen({ room, round, identity, revealedWord, actions }: Props) {
  const isGuesser = round.setter_player !== identity.playerNum;
  const guesserWon = round.status === 'won';

  // From guesser's perspective: won = guesser won, lost = setter won
  const iWon = isGuesser ? guesserWon : !guesserWon;

  const otherName =
    identity.playerNum === 1
      ? (room.player2_name ?? 'Player 2')
      : room.player1_name;

  // Next round: setter swaps
  const nextSetterNum = identity.playerNum === round.setter_player ? identity.playerNum : round.setter_player;
  const nextSetterName =
    nextSetterNum === 1 ? room.player1_name : (room.player2_name ?? 'Player 2');

  const p1Leading = room.p1_score > room.p2_score;
  const p2Leading = room.p2_score > room.p1_score;

  return (
    <div className={styles.container}>
      <div className={styles.resultBanner}>
        <span className={styles.resultEmoji}>{iWon ? '🎉' : '😔'}</span>
        <h1 className={`${styles.resultText} ${iWon ? styles.resultWon : styles.resultLost}`}>
          {iWon ? 'You Won!' : 'You Lost!'}
        </h1>
      </div>

      {revealedWord && (
        <div className={styles.wordReveal}>
          <p className={styles.wordRevealLabel}>The word was:</p>
          <p className={styles.wordRevealWord}>{revealedWord}</p>
        </div>
      )}

      <div className={styles.scoreboard}>
        <h2 className={styles.scoreTitle}>Scoreboard</h2>
        <div className={styles.scoreRow}>
          <div className={`${styles.scoreCol} ${p1Leading ? styles.scoreLeading : ''}`}>
            <p className={styles.scoreName}>{room.player1_name}</p>
            <p className={styles.scoreNum}>{room.p1_score}</p>
            {p1Leading && <span className={styles.leadBadge}>Leading</span>}
          </div>
          <div className={styles.scoreDivider}>vs</div>
          <div className={`${styles.scoreCol} ${p2Leading ? styles.scoreLeading : ''}`}>
            <p className={styles.scoreName}>{room.player2_name ?? 'Player 2'}</p>
            <p className={styles.scoreNum}>{room.p2_score}</p>
            {p2Leading && <span className={styles.leadBadge}>Leading</span>}
          </div>
        </div>
      </div>

      <div className={styles.nextSection}>
        <p className={styles.roleSwap}>
          Next: <span className={styles.roleSwapName}>{nextSetterName}</span> sets the word
        </p>
        <button
          className={styles.nextBtn}
          onClick={actions.startNextRound}
          type="button"
        >
          Next Round →
        </button>
        <div className={styles.footer}>
          <button
            className={styles.leaveLink}
            onClick={actions.leaveRoom}
            type="button"
          >
            Leave game
          </button>
          <span className={styles.leaveSep}>·</span>
          <span className={styles.otherPlayerNote}>playing with {otherName}</span>
        </div>
      </div>
    </div>
  );
}
