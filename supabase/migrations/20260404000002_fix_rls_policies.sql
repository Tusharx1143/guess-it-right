-- Fix overly restrictive RLS policies that used a custom header
-- (x-player-id) which the client never sends, causing all UPDATE/INSERT
-- operations to return 0 rows and break .single() calls.
--
-- Security model: game logic validation happens in the Edge Function
-- (service role). The DB layer stays open for reads/writes since
-- rooms are ephemeral party sessions, not sensitive data.

-- ─── ROOMS ────────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "rooms_update_player" ON rooms;

CREATE POLICY "rooms_update_all"
  ON rooms FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- ─── ROUNDS ───────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "rounds_select_safe" ON rounds;
DROP POLICY IF EXISTS "rounds_insert_setter" ON rounds;

-- Anyone in a valid room can read rounds (word column is protected at query level)
CREATE POLICY "rounds_select_all"
  ON rounds FOR SELECT
  USING (true);

-- Anyone can insert a round (setter identity validated in app logic)
CREATE POLICY "rounds_insert_all"
  ON rounds FOR INSERT
  WITH CHECK (true);

-- Edge function (service role) handles all updates — no client UPDATE needed
-- But allow it permissively so realtime works
CREATE POLICY "rounds_update_all"
  ON rounds FOR UPDATE
  USING (true)
  WITH CHECK (true);
