// ─── Room & Player Types ───────────────────────────────────────────────────

export type RoomStatus =
  | 'waiting'       // P1 created, waiting for P2 to join
  | 'setting_word'  // Both joined; current setter must set a word
  | 'guessing'      // Word set; guesser is playing
  | 'round_end'     // Round completed (won or lost)
  | 'finished';     // One player left permanently

export interface Room {
  id: string;
  code: string;
  player1_id: string;
  player2_id: string | null;
  player1_name: string;
  player2_name: string | null;
  status: RoomStatus;
  current_setter: 1 | 2;   // whose turn it is to SET the word
  p1_score: number;
  p2_score: number;
  p1_last_seen: string | null;
  p2_last_seen: string | null;
  created_at: string;
}

// ─── Round Types ───────────────────────────────────────────────────────────

export type RoundStatus = 'active' | 'won' | 'lost';

/** What the guesser's browser receives — the `word` column is NEVER fetched client-side */
export interface Round {
  id: string;
  room_id: string;
  round_number: number;
  setter_player: 1 | 2;
  // word is stored in DB but never selected in client queries
  word_length: number;
  category: string | null;       // set if auto-picked from word bank
  hint_revealed: string | null;  // populated by edge function when hint is used
  guessed_letters: string[];
  correct_letters: string[];   // correct guesses in word-order — safe to send to guesser
  chances_left: number;
  total_chances: number;
  lifelines_left: number;
  hint_used: boolean;
  final_word_attempts: number | null; // null = letter phase, 1-3 = final word-guess phase
  status: RoundStatus;
  created_at: string;
}

// ─── Edge Function Types ───────────────────────────────────────────────────

export type GameActionType =
  | 'guess-letter'
  | 'guess-word'
  | 'use-hint'
  | 'use-lifeline';

export interface GameActionRequest {
  roundId: string;
  playerId: string;
  action: GameActionType;
  value?: string;  // letter or full-word guess
}

export interface GameActionResponse {
  success: boolean;
  isCorrect?: boolean;
  round?: Round;
  error?: string;
}

// ─── App Phase ────────────────────────────────────────────────────────────

export type AppPhase =
  | 'home'              // enter name, create or join room
  | 'lobby'             // waiting for P2 to join / room code display
  | 'set-word'          // I am the setter — type or pick category
  | 'waiting-for-word'  // I am the guesser — waiting for setter to submit
  | 'guessing'          // Active guessing game
  | 'round-end'         // Round over, show result + scoreboard
  | 'disconnected';     // Other player disconnected, waiting to reconnect

// ─── Local Player Identity (stored in localStorage) ────────────────────────

export interface PlayerIdentity {
  playerId: string;       // UUID, stable per browser
  playerNum: 1 | 2;      // role in the current room
  roomId: string;
  roomCode: string;
  playerName: string;
}
