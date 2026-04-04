import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase, ROUND_SAFE_COLUMNS } from '../lib/supabase';
import { useRoom } from './useRoom';
import type { AppPhase, Room, Round, PlayerIdentity, GameActionType } from '../types/multiplayer';

const IDENTITY_KEY = 'gir_identity';
const HEARTBEAT_INTERVAL_MS = 30_000;
const DISCONNECT_THRESHOLD_MS = 60_000;
const INITIAL_CHANCES = 7;

// ─── State & Action Shapes ─────────────────────────────────────────────────

export interface MultiplayerGameState {
  appPhase: AppPhase;
  room: Room | null;
  round: Round | null;
  identity: PlayerIdentity | null;
  revealedWord: string | null;
  wordGuessInput: string;
  wordGuessError: string;
  isLoading: boolean;
  error: string | null;
  otherPlayerDisconnected: boolean;
}

export interface MultiplayerGameActions {
  createRoom: (playerName: string) => Promise<void>;
  joinRoom: (code: string, playerName: string) => Promise<void>;
  submitWord: (word: string, hint: string, category: string | null) => Promise<void>;
  guessLetter: (letter: string) => Promise<void>;
  guessWord: () => Promise<void>;
  useHint: () => Promise<void>;
  useLifeline: () => Promise<void>;
  setWordGuessInput: (val: string) => void;
  startNextRound: () => Promise<void>;
  tryReconnect: () => Promise<boolean>;
  leaveRoom: () => void;
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function loadIdentityFromStorage(): PlayerIdentity | null {
  try {
    const raw = localStorage.getItem(IDENTITY_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PlayerIdentity;
  } catch {
    return null;
  }
}

function saveIdentityToStorage(identity: PlayerIdentity): void {
  localStorage.setItem(IDENTITY_KEY, JSON.stringify(identity));
}

function clearIdentityFromStorage(): void {
  localStorage.removeItem(IDENTITY_KEY);
}

function isOtherPlayerDisconnected(room: Room, myPlayerNum: 1 | 2): boolean {
  const otherLastSeen = myPlayerNum === 1 ? room.p2_last_seen : room.p1_last_seen;
  if (!otherLastSeen) return false;
  const elapsed = Date.now() - new Date(otherLastSeen).getTime();
  return elapsed > DISCONNECT_THRESHOLD_MS;
}

function derivePhase(
  room: Room,
  identity: PlayerIdentity,
  currentPhase: AppPhase
): AppPhase {
  const iAmSetter = room.current_setter === identity.playerNum;

  switch (room.status) {
    case 'waiting':
      return 'lobby';
    case 'setting_word':
      return iAmSetter ? 'set-word' : 'waiting-for-word';
    case 'guessing':
      return 'guessing';
    case 'round_end':
      return 'round-end';
    case 'finished':
      return currentPhase; // preserve — handled separately
    default:
      return currentPhase;
  }
}

// ─── Hook ─────────────────────────────────────────────────────────────────

export function useMultiplayerGame(): MultiplayerGameState & MultiplayerGameActions {
  const roomOps = useRoom();

  const [appPhase, setAppPhase] = useState<AppPhase>('home');
  const [room, setRoom] = useState<Room | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  const [identity, setIdentity] = useState<PlayerIdentity | null>(null);
  const [revealedWord, setRevealedWord] = useState<string | null>(null);
  const [wordGuessInput, setWordGuessInput] = useState('');
  const [wordGuessError, setWordGuessError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [otherPlayerDisconnected, setOtherPlayerDisconnected] = useState(false);

  // Refs so callbacks always see latest values without stale closures
  const identityRef = useRef<PlayerIdentity | null>(identity);
  const roomRef = useRef<Room | null>(room);
  const appPhaseRef = useRef<AppPhase>(appPhase);
  // Ref to the active realtime channel — used to broadcast game moves instantly
  const roundChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => { identityRef.current = identity; }, [identity]);
  useEffect(() => { roomRef.current = room; }, [room]);
  useEffect(() => { appPhaseRef.current = appPhase; }, [appPhase]);

  // ─── Fetch the latest round (safe columns only) ───────────────────────

  const fetchLatestRound = useCallback(async (roomId: string): Promise<Round | null> => {
    const { data, error: fetchError } = await supabase
      .from('rounds')
      .select(ROUND_SAFE_COLUMNS)
      .eq('room_id', roomId)
      .order('round_number', { ascending: false })
      .limit(1)
      .single();

    if (fetchError) return null;
    return data as Round;
  }, []);

  // ─── Handle room updates (Realtime + initial load) ────────────────────

  const handleRoomUpdate = useCallback(async (updatedRoom: Room) => {
    const currentIdentity = identityRef.current;
    if (!currentIdentity) return;

    const disconnected = updatedRoom.player2_id !== null
      ? isOtherPlayerDisconnected(updatedRoom, currentIdentity.playerNum)
      : false;

    setOtherPlayerDisconnected(disconnected);
    setRoom(updatedRoom);

    if (disconnected) {
      setAppPhase('disconnected');
      return;
    }

    const newPhase = derivePhase(updatedRoom, currentIdentity, appPhaseRef.current);

    // When transitioning to guessing, always fetch the latest round
    if (updatedRoom.status === 'guessing') {
      const latestRound = await fetchLatestRound(updatedRoom.id);
      if (latestRound) setRound(latestRound);
    }

    setAppPhase(newPhase);
  }, [fetchLatestRound]);

  // ─── Subscribe to rounds table ────────────────────────────────────────

  const applyRoundUpdate = useCallback((incoming: Record<string, unknown>) => {
    const safe: Round = {
      id: incoming['id'] as string,
      room_id: incoming['room_id'] as string,
      round_number: incoming['round_number'] as number,
      setter_player: incoming['setter_player'] as 1 | 2,
      word_length: incoming['word_length'] as number,
      category: incoming['category'] as string | null,
      hint_revealed: incoming['hint_revealed'] as string | null,
      guessed_letters: (incoming['guessed_letters'] as string[]) ?? [],
      correct_letters: (incoming['correct_letters'] as string[]) ?? [],
      chances_left: incoming['chances_left'] as number,
      total_chances: incoming['total_chances'] as number,
      lifelines_left: incoming['lifelines_left'] as number,
      hint_used: incoming['hint_used'] as boolean,
      final_word_attempts: incoming['final_word_attempts'] as number | null ?? null,
      status: incoming['status'] as Round['status'],
      created_at: incoming['created_at'] as string,
    };
    setRound(safe);
    if (safe.status !== 'active' && appPhaseRef.current === 'guessing') {
      setAppPhase('round-end');
    }
  }, []);

  const subscribeToRound = useCallback((roomId: string): (() => void) => {
    const channel = supabase
      .channel(`game:${roomId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rounds', filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            applyRoundUpdate(payload.new as Record<string, unknown>);
          }
        }
      )
      // Broadcast: fast path — guesser pushes updates directly after edge fn responds
      .on('broadcast', { event: 'round_update' }, ({ payload }: { payload: Record<string, unknown> }) => {
        applyRoundUpdate(payload);
      })
      .subscribe();

    roundChannelRef.current = channel;

    return () => {
      void supabase.removeChannel(channel);
      roundChannelRef.current = null;
    };
  }, [applyRoundUpdate]);

  // ─── Realtime subscriptions + heartbeat ───────────────────────────────

  useEffect(() => {
    const currentIdentity = identity;
    if (!currentIdentity) return;

    const unsubRoom = roomOps.subscribeToRoom(currentIdentity.roomId, (updatedRoom) => {
      void handleRoomUpdate(updatedRoom);
    });

    const unsubRound = subscribeToRound(currentIdentity.roomId);

    const heartbeatId = setInterval(() => {
      void roomOps.updateLastSeen(currentIdentity.roomId, currentIdentity.playerNum);
    }, HEARTBEAT_INTERVAL_MS);

    // Fire an immediate heartbeat on mount
    void roomOps.updateLastSeen(currentIdentity.roomId, currentIdentity.playerNum);

    // Periodic state sync — polls DB directly to recover from missed Realtime
    // events and detect disconnects without relying on roomRef being fresh
    const disconnectCheckId = setInterval(() => {
      void (async () => {
        const { data } = await supabase
          .from('rooms')
          .select()
          .eq('id', currentIdentity.roomId)
          .single();

        if (!data) return;
        const freshRoom = data as Room;

        // Check for disconnect using authoritative DB data
        if (freshRoom.player2_id !== null) {
          const disconnected = isOtherPlayerDisconnected(freshRoom, currentIdentity.playerNum);
          if (disconnected) {
            const phase = appPhaseRef.current;
            if (phase === 'guessing') {
              setOtherPlayerDisconnected(true);
              setAppPhase('disconnected');
            } else if (
              phase === 'waiting-for-word' ||
              phase === 'lobby' ||
              phase === 'set-word' ||
              phase === 'round-end'
            ) {
              clearIdentityFromStorage();
              setIdentity(null);
              setRoom(null);
              setRound(null);
              setRevealedWord(null);
              setWordGuessInput('');
              setWordGuessError('');
              setOtherPlayerDisconnected(false);
              setError('The other player disconnected.');
              setAppPhase('home');
            }
            return;
          }
        }

        // Apply fresh room state — heals missed Realtime phase transitions
        void handleRoomUpdate(freshRoom);
      })();
    }, HEARTBEAT_INTERVAL_MS);

    return () => {
      unsubRoom();
      unsubRound();
      clearInterval(heartbeatId);
      clearInterval(disconnectCheckId);
    };
  }, [identity, roomOps, handleRoomUpdate, subscribeToRound]);

  // ─── tryReconnect ─────────────────────────────────────────────────────

  const tryReconnect = useCallback(async (): Promise<boolean> => {
    const stored = loadIdentityFromStorage();
    if (!stored) return false;

    const { data, error: fetchError } = await supabase
      .from('rooms')
      .select()
      .eq('id', stored.roomId)
      .single();

    if (fetchError || !data) return false;

    const existingRoom = data as Room;

    // Verify the player still belongs to this room
    const isStillInRoom =
      (stored.playerNum === 1 && existingRoom.player1_id === stored.playerId) ||
      (stored.playerNum === 2 && existingRoom.player2_id === stored.playerId);

    if (!isStillInRoom || existingRoom.status === 'finished') {
      clearIdentityFromStorage();
      return false;
    }

    setIdentity(stored);
    setRoom(existingRoom);

    if (existingRoom.status === 'guessing' || existingRoom.status === 'round_end') {
      const latestRound = await fetchLatestRound(existingRoom.id);
      if (latestRound) setRound(latestRound);
    }

    const disconnected = existingRoom.player2_id !== null
      ? isOtherPlayerDisconnected(existingRoom, stored.playerNum)
      : false;

    setOtherPlayerDisconnected(disconnected);

    if (disconnected) {
      setAppPhase('disconnected');
    } else {
      setAppPhase(derivePhase(existingRoom, stored, 'home'));
    }

    return true;
  }, [fetchLatestRound]);

  // ─── On mount: attempt reconnect ─────────────────────────────────────

  useEffect(() => {
    void tryReconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── createRoom ──────────────────────────────────────────────────────

  const createRoom = useCallback(async (playerName: string): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const { room: newRoom, identity: newIdentity } = await roomOps.createRoom(playerName);
      saveIdentityToStorage(newIdentity);
      setIdentity(newIdentity);
      setRoom(newRoom);
      setAppPhase('lobby');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room');
    } finally {
      setIsLoading(false);
    }
  }, [roomOps]);

  // ─── joinRoom ────────────────────────────────────────────────────────

  const joinRoom = useCallback(async (code: string, playerName: string): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const { room: newRoom, identity: newIdentity } = await roomOps.joinRoom(code, playerName);
      saveIdentityToStorage(newIdentity);
      setIdentity(newIdentity);
      setRoom(newRoom);
      // P2 joins → status becomes 'setting_word', P1 is setter by default (current_setter=1)
      // So P2 (guesser) waits; phase derived from room status + role
      setAppPhase(derivePhase(newRoom, newIdentity, 'home'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join room');
    } finally {
      setIsLoading(false);
    }
  }, [roomOps]);

  // ─── submitWord ──────────────────────────────────────────────────────

  const submitWord = useCallback(async (
    word: string,
    hint: string,
    category: string | null
  ): Promise<void> => {
    const currentIdentity = identityRef.current;
    const currentRoom = roomRef.current;
    if (!currentIdentity || !currentRoom) return;

    setIsLoading(true);
    setError(null);
    try {
      // Determine next round number
      const { data: existingRounds } = await supabase
        .from('rounds')
        .select('round_number')
        .eq('room_id', currentRoom.id)
        .order('round_number', { ascending: false })
        .limit(1);

      const nextRoundNumber =
        existingRounds && existingRounds.length > 0
          ? (existingRounds[0] as { round_number: number }).round_number + 1
          : 1;

      // The insert payload includes `word`, which is intentionally absent from
      // the Round interface (never selected client-side after insert).  We cast
      // to a plain object so TypeScript doesn't reject the extra column.
      const insertPayload: Record<string, unknown> = {
        id: crypto.randomUUID(),
        room_id: currentRoom.id,
        round_number: nextRoundNumber,
        setter_player: currentIdentity.playerNum,
        word,
        hint_revealed: hint || null,
        word_length: word.length,
        category,
        guessed_letters: [],
        correct_letters: [],
        chances_left: INITIAL_CHANCES,
        total_chances: INITIAL_CHANCES,
        lifelines_left: 2,
        hint_used: false,
        final_word_attempts: null,
        status: 'active',
      };
      // Setter stores the word so it can be shown on RoundEndScreen
      setRevealedWord(word);

      const { error: insertError } = await supabase
        .from('rounds')
        .insert(insertPayload as unknown as Omit<Round, 'created_at'>);

      if (insertError) throw new Error(insertError.message);

      // Transition room to guessing
      const { error: roomUpdateError } = await supabase
        .from('rooms')
        .update({ status: 'guessing' })
        .eq('id', currentRoom.id);

      if (roomUpdateError) throw new Error(roomUpdateError.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit word');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ─── Edge function invoker ────────────────────────────────────────────

  const invokeGameAction = useCallback(async (
    action: GameActionType,
    value?: string
  ): Promise<void> => {
    const currentIdentity = identityRef.current;
    const currentRound = round;
    if (!currentIdentity || !currentRound) return;

    setIsLoading(true);
    setWordGuessError('');
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke<{
        success: boolean;
        isCorrect?: boolean;
        round?: Round;
        word?: string;
        error?: string;
      }>('game-action', {
        body: {
          roundId: currentRound.id,
          playerId: currentIdentity.playerId,
          action,
          ...(value !== undefined ? { value } : {}),
        },
      });

      if (fnError) throw new Error(fnError.message);
      if (!data) throw new Error('No response from game-action');
      if (!data.success) throw new Error(data.error ?? 'Action failed');

      if (data.round) {
        setRound(data.round);
        // If the round just ended, transition immediately — don't wait for Realtime
        if (data.round.status !== 'active' && appPhaseRef.current === 'guessing') {
          setAppPhase('round-end');
        }
        // Broadcast the new round state to the other player instantly (fast path)
        if (roundChannelRef.current) {
          void roundChannelRef.current.send({
            type: 'broadcast',
            event: 'round_update',
            payload: data.round as unknown as Record<string, unknown>,
          });
        }
      }
      if (data.word) setRevealedWord(data.word);
    } catch (err) {
      if (action === 'guess-word') {
        setWordGuessError(err instanceof Error ? err.message : 'Guess failed');
      } else {
        setError(err instanceof Error ? err.message : 'Action failed');
      }
    } finally {
      setIsLoading(false);
    }
  }, [round]);

  const guessLetter = useCallback(async (letter: string): Promise<void> => {
    await invokeGameAction('guess-letter', letter);
  }, [invokeGameAction]);

  const guessWord = useCallback(async (): Promise<void> => {
    await invokeGameAction('guess-word', wordGuessInput.trim());
  }, [invokeGameAction, wordGuessInput]);

  const useHint = useCallback(async (): Promise<void> => {
    await invokeGameAction('use-hint');
  }, [invokeGameAction]);

  const useLifeline = useCallback(async (): Promise<void> => {
    await invokeGameAction('use-lifeline');
  }, [invokeGameAction]);

  // ─── startNextRound ──────────────────────────────────────────────────

  const startNextRound = useCallback(async (): Promise<void> => {
    const currentRoom = roomRef.current;
    const currentIdentity = identityRef.current;
    if (!currentRoom || !currentIdentity) return;

    setIsLoading(true);
    setError(null);
    try {
      setRound(null);
      setRevealedWord(null);
      setWordGuessInput('');
      setWordGuessError('');
      await roomOps.startNextRound(currentRoom.id, currentRoom.current_setter);
      // Optimistically update local state — don't wait for Realtime
      const nextSetter: 1 | 2 = currentRoom.current_setter === 1 ? 2 : 1;
      const optimisticRoom: Room = { ...currentRoom, status: 'setting_word', current_setter: nextSetter };
      setRoom(optimisticRoom);
      setAppPhase(derivePhase(optimisticRoom, currentIdentity, appPhaseRef.current));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start next round');
    } finally {
      setIsLoading(false);
    }
  }, [roomOps]);

  // ─── leaveRoom ───────────────────────────────────────────────────────

  const leaveRoom = useCallback((): void => {
    clearIdentityFromStorage();
    setIdentity(null);
    setRoom(null);
    setRound(null);
    setRevealedWord(null);
    setWordGuessInput('');
    setWordGuessError('');
    setError(null);
    setOtherPlayerDisconnected(false);
    setAppPhase('home');
  }, []);

  return {
    // State
    appPhase,
    room,
    round,
    identity,
    revealedWord,
    wordGuessInput,
    wordGuessError,
    isLoading,
    error,
    otherPlayerDisconnected,
    // Actions
    createRoom,
    joinRoom,
    submitWord,
    guessLetter,
    guessWord,
    useHint,
    useLifeline,
    setWordGuessInput,
    startNextRound,
    tryReconnect,
    leaveRoom,
  };
}
