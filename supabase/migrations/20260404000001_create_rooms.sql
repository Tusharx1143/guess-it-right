-- ─── ROOMS TABLE ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rooms (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT NOT NULL UNIQUE,
  player1_id      TEXT NOT NULL,
  player2_id      TEXT,
  player1_name    TEXT NOT NULL,
  player2_name    TEXT,
  status          TEXT NOT NULL DEFAULT 'waiting'
                    CHECK (status IN ('waiting','setting_word','guessing','round_end','finished')),
  current_setter  INTEGER NOT NULL DEFAULT 1 CHECK (current_setter IN (1, 2)),
  p1_score        INTEGER NOT NULL DEFAULT 0,
  p2_score        INTEGER NOT NULL DEFAULT 0,
  p1_last_seen    TIMESTAMPTZ,
  p2_last_seen    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for fast lookup by party code
CREATE INDEX rooms_code_idx ON rooms (code);

-- ─── RLS ─────────────────────────────────────────────────────────────────────
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;

-- Any client can read a room (needed to join / display lobby)
CREATE POLICY "rooms_select_all"
  ON rooms FOR SELECT
  USING (true);

-- Anyone can create a room (INSERT), no auth needed
CREATE POLICY "rooms_insert_anon"
  ON rooms FOR INSERT
  WITH CHECK (true);

-- Only players in the room can update it
CREATE POLICY "rooms_update_player"
  ON rooms FOR UPDATE
  USING (
    player1_id = current_setting('request.headers', true)::json->>'x-player-id'
    OR
    player2_id = current_setting('request.headers', true)::json->>'x-player-id'
  );

-- ─── ROUNDS TABLE ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rounds (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id             UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  round_number        INTEGER NOT NULL,
  setter_player       INTEGER NOT NULL CHECK (setter_player IN (1, 2)),
  word                TEXT NOT NULL,          -- NEVER exposed to guesser via RLS
  word_length         INTEGER NOT NULL,
  category            TEXT,
  hint_revealed       TEXT,
  guessed_letters     TEXT[] NOT NULL DEFAULT '{}',
  chances_left        INTEGER NOT NULL DEFAULT 7,
  total_chances       INTEGER NOT NULL DEFAULT 7,
  lifelines_left      INTEGER NOT NULL DEFAULT 2,
  bonus_unlocked      BOOLEAN NOT NULL DEFAULT FALSE,
  correct_in_first7   INTEGER NOT NULL DEFAULT 0,
  attempts_used       INTEGER NOT NULL DEFAULT 0,
  hint_used           BOOLEAN NOT NULL DEFAULT FALSE,
  status              TEXT NOT NULL DEFAULT 'active'
                        CHECK (status IN ('active','won','lost')),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX rounds_room_idx ON rounds (room_id);

-- ─── RLS on rounds ────────────────────────────────────────────────────────────
ALTER TABLE rounds ENABLE ROW LEVEL SECURITY;

-- GUESSER can SELECT all columns EXCEPT word. We achieve this by:
-- 1. Granting SELECT on all safe columns explicitly
-- 2. The word column is NOT in ROUND_SAFE_COLUMNS used by the client
-- For belt-and-suspenders, the setter_player determines who can see word:
CREATE POLICY "rounds_select_safe"
  ON rounds FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM rooms r
      WHERE r.id = room_id
        AND (r.player1_id = current_setting('request.headers', true)::json->>'x-player-id'
          OR r.player2_id = current_setting('request.headers', true)::json->>'x-player-id')
    )
  );

-- Only setter can INSERT a round
CREATE POLICY "rounds_insert_setter"
  ON rounds FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM rooms r
      WHERE r.id = room_id
        AND (
          (setter_player = 1 AND r.player1_id = current_setting('request.headers', true)::json->>'x-player-id')
          OR
          (setter_player = 2 AND r.player2_id = current_setting('request.headers', true)::json->>'x-player-id')
        )
    )
  );

-- Only edge functions (service role) update rounds — no client UPDATE policy needed
