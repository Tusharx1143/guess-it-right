import { useMultiplayerGame } from './hooks/useMultiplayerGame';
import { HomeScreen } from './components/HomeScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { SetWordScreen } from './components/SetWordScreen';
import { WaitingScreen } from './components/WaitingScreen';
import { MultiplayerGameBoard } from './components/MultiplayerGameBoard';
import { RoundEndScreen } from './components/RoundEndScreen';
import { DisconnectedScreen } from './components/DisconnectedScreen';

export default function App() {
  const game = useMultiplayerGame();
  const { appPhase, room, round, identity, revealedWord, isLoading, error } = game;

  // Build the actions object for components that only need actions
  const actions = {
    createRoom: game.createRoom,
    joinRoom: game.joinRoom,
    submitWord: game.submitWord,
    guessLetter: game.guessLetter,
    guessWord: game.guessWord,
    useHint: game.useHint,
    useLifeline: game.useLifeline,
    setWordGuessInput: game.setWordGuessInput,
    startNextRound: game.startNextRound,
    tryReconnect: game.tryReconnect,
    leaveRoom: game.leaveRoom,
  };

  switch (appPhase) {
    case 'home':
      return <HomeScreen actions={actions} isLoading={isLoading} error={error} />;

    case 'lobby':
      if (!room || !identity) return <HomeScreen actions={actions} isLoading={isLoading} error={error} />;
      return <LobbyScreen room={room} identity={identity} actions={actions} />;

    case 'set-word':
      if (!identity) return null;
      return <SetWordScreen identity={identity} actions={actions} isLoading={isLoading} />;

    case 'waiting-for-word':
      if (!room || !identity) return null;
      return <WaitingScreen room={room} identity={identity} onLeave={game.leaveRoom} />;

    case 'guessing': {
      // Build a state object shaped like MultiplayerGameState for GameBoard
      const state = {
        appPhase,
        room,
        round,
        identity,
        revealedWord,
        wordGuessInput: game.wordGuessInput,
        wordGuessError: game.wordGuessError,
        isLoading,
        error,
        otherPlayerDisconnected: game.otherPlayerDisconnected,
      };
      return <MultiplayerGameBoard state={state} actions={actions} />;
    }

    case 'round-end':
      if (!room || !round || !identity) return null;
      return (
        <RoundEndScreen
          room={room}
          round={round}
          identity={identity}
          revealedWord={revealedWord}
          actions={actions}
        />
      );

    case 'disconnected':
      if (!room || !identity) return null;
      return <DisconnectedScreen room={room} identity={identity} actions={actions} />;

    default:
      return <HomeScreen actions={actions} isLoading={isLoading} error={error} />;
  }
}
