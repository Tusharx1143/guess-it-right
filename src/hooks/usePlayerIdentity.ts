import { useState, useCallback } from 'react';
import type { PlayerIdentity } from '../types/multiplayer';

const PLAYER_ID_KEY = 'gir_player_id';
const IDENTITY_KEY = 'gir_identity';

function generateUUID(): string {
  // RFC 4122 v4 UUID
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getOrCreatePlayerId(): string {
  const existing = localStorage.getItem(PLAYER_ID_KEY);
  if (existing) return existing;
  const fresh = generateUUID();
  localStorage.setItem(PLAYER_ID_KEY, fresh);
  return fresh;
}

export interface UsePlayerIdentityReturn {
  playerId: string;
  identity: PlayerIdentity | null;
  saveIdentity: (identity: PlayerIdentity) => void;
  clearIdentity: () => void;
}

export function usePlayerIdentity(): UsePlayerIdentityReturn {
  const [playerId] = useState<string>(() => getOrCreatePlayerId());

  const [identity, setIdentity] = useState<PlayerIdentity | null>(() => {
    try {
      const raw = localStorage.getItem(IDENTITY_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as PlayerIdentity;
    } catch {
      return null;
    }
  });

  const saveIdentity = useCallback((newIdentity: PlayerIdentity): void => {
    localStorage.setItem(IDENTITY_KEY, JSON.stringify(newIdentity));
    setIdentity(newIdentity);
  }, []);

  const clearIdentity = useCallback((): void => {
    localStorage.removeItem(IDENTITY_KEY);
    setIdentity(null);
  }, []);

  return { playerId, identity, saveIdentity, clearIdentity };
}
