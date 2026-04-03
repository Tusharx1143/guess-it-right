import { useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Room, PlayerIdentity } from '../types/multiplayer';

const PLAYER_ID_KEY = 'gir_player_id';
const IDENTITY_KEY = 'gir_identity';

function getOrCreatePlayerId(): string {
  const existing = localStorage.getItem(PLAYER_ID_KEY);
  if (existing) return existing;
  const fresh = generateUUID();
  localStorage.setItem(PLAYER_ID_KEY, fresh);
  return fresh;
}

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function saveIdentityToStorage(identity: PlayerIdentity): void {
  localStorage.setItem(IDENTITY_KEY, JSON.stringify(identity));
}

export interface UseRoomReturn {
  createRoom: (playerName: string) => Promise<{ room: Room; identity: PlayerIdentity }>;
  joinRoom: (code: string, playerName: string) => Promise<{ room: Room; identity: PlayerIdentity }>;
  subscribeToRoom: (roomId: string, onUpdate: (room: Room) => void) => () => void;
  updateLastSeen: (roomId: string, playerNum: 1 | 2) => Promise<void>;
  startNextRound: (roomId: string, currentSetter: 1 | 2) => Promise<void>;
}

export function useRoom(): UseRoomReturn {
  const createRoom = useCallback(async (
    playerName: string
  ): Promise<{ room: Room; identity: PlayerIdentity }> => {
    const playerId = getOrCreatePlayerId();
    const code = generateRoomCode();

    const { data, error } = await supabase
      .from('rooms')
      .insert({
        id: generateUUID(),
        code,
        player1_id: playerId,
        player1_name: playerName,
        player2_id: null,
        player2_name: null,
        status: 'waiting',
        current_setter: 1,
        p1_score: 0,
        p2_score: 0,
        p1_last_seen: new Date().toISOString(),
        p2_last_seen: null,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    if (!data) throw new Error('Failed to create room');

    const room = data as Room;
    const identity: PlayerIdentity = {
      playerId,
      playerNum: 1,
      roomId: room.id,
      roomCode: room.code,
      playerName,
    };

    saveIdentityToStorage(identity);
    return { room, identity };
  }, []);

  const joinRoom = useCallback(async (
    code: string,
    playerName: string
  ): Promise<{ room: Room; identity: PlayerIdentity }> => {
    const playerId = getOrCreatePlayerId();
    const upperCode = code.toUpperCase();

    const { data: fetchedRoom, error: fetchError } = await supabase
      .from('rooms')
      .select()
      .eq('code', upperCode)
      .single();

    if (fetchError) throw new Error(fetchError.message);
    if (!fetchedRoom) throw new Error('Room not found');

    const existing = fetchedRoom as Room;
    if (existing.status !== 'waiting') {
      throw new Error('Room is not accepting new players');
    }
    if (existing.player2_id !== null) {
      throw new Error('Room is already full');
    }

    const { data: updatedRoom, error: updateError } = await supabase
      .from('rooms')
      .update({
        player2_id: playerId,
        player2_name: playerName,
        status: 'setting_word',
        p2_last_seen: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select()
      .single();

    if (updateError) throw new Error(updateError.message);
    if (!updatedRoom) throw new Error('Failed to join room');

    const room = updatedRoom as Room;
    const identity: PlayerIdentity = {
      playerId,
      playerNum: 2,
      roomId: room.id,
      roomCode: room.code,
      playerName,
    };

    saveIdentityToStorage(identity);
    return { room, identity };
  }, []);

  const subscribeToRoom = useCallback((
    roomId: string,
    onUpdate: (room: Room) => void
  ): (() => void) => {
    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rooms',
          filter: `id=eq.${roomId}`,
        },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            onUpdate(payload.new as Room);
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  const updateLastSeen = useCallback(async (
    roomId: string,
    playerNum: 1 | 2
  ): Promise<void> => {
    const column = playerNum === 1 ? 'p1_last_seen' : 'p2_last_seen';
    const { error } = await supabase
      .from('rooms')
      .update({ [column]: new Date().toISOString() })
      .eq('id', roomId);

    if (error) throw new Error(error.message);
  }, []);

  const startNextRound = useCallback(async (
    roomId: string,
    currentSetter: 1 | 2
  ): Promise<void> => {
    const nextSetter: 1 | 2 = currentSetter === 1 ? 2 : 1;

    const { error } = await supabase
      .from('rooms')
      .update({
        status: 'setting_word',
        current_setter: nextSetter,
      })
      .eq('id', roomId);

    if (error) throw new Error(error.message);
  }, []);

  return {
    createRoom,
    joinRoom,
    subscribeToRoom,
    updateLastSeen,
    startNextRound,
  };
}
