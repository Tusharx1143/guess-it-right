-- ─── Enable Realtime (CRITICAL — without this Supabase won't broadcast changes) ──
ALTER PUBLICATION supabase_realtime ADD TABLE rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE rounds;

-- ─── Add correct_letters column ───────────────────────────────────────────────
-- Tracks which guessed letters exist in the word, in word-order.
-- Safe to send to the guesser — reveals nothing about letter positions.
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS correct_letters TEXT[] NOT NULL DEFAULT '{}';

-- ─── Remove bonus system ──────────────────────────────────────────────────────
ALTER TABLE rounds DROP COLUMN IF EXISTS bonus_unlocked;
ALTER TABLE rounds DROP COLUMN IF EXISTS correct_in_first7;
ALTER TABLE rounds DROP COLUMN IF EXISTS attempts_used;
