import { createClient } from 'jsr:@supabase/supabase-js@2';

// ─── Constants (mirrored from client) ────────────────────────────────────────
const INITIAL_CHANCES = 7;
const BONUS_CHANCES = 5;
const BONUS_THRESHOLD = 3;
const LIFELINE_ATTEMPTS = 2;

// ─── Types ───────────────────────────────────────────────────────────────────
type ActionType = 'guess-letter' | 'guess-word' | 'use-hint' | 'use-lifeline';

interface ActionRequest {
  roundId: string;
  playerId: string;
  action: ActionType;
  value?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function deriveCorrectLetters(word: string, guessed: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const ch of word) {
    if (!seen.has(ch) && guessed.includes(ch)) {
      seen.add(ch);
      result.push(ch);
    }
  }
  return result;
}

function allLettersGuessed(word: string, guessed: string[]): boolean {
  return [...new Set(word)].every(ch => guessed.includes(ch));
}

// ─── CORS headers ────────────────────────────────────────────────────────────
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ─── Handler ─────────────────────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Service-role client — can read the word column
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const body = await req.json() as ActionRequest;
    const { roundId, playerId, action, value } = body;

    if (!roundId || !playerId || !action) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // ── Fetch the round WITH the word (service role bypasses RLS) ────────────
    const { data: round, error: roundErr } = await supabase
      .from('rounds')
      .select('*, room:rooms(player1_id, player2_id, current_setter)')
      .eq('id', roundId)
      .single();

    if (roundErr || !round) {
      return new Response(
        JSON.stringify({ success: false, error: 'Round not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (round.status !== 'active') {
      return new Response(
        JSON.stringify({ success: false, error: 'Round is not active' }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Verify the caller is the guesser (not the setter)
    const room = round.room as { player1_id: string; player2_id: string; current_setter: number };
    const setterPlayerId = room.current_setter === 1 ? room.player1_id : room.player2_id;
    if (playerId === setterPlayerId) {
      return new Response(
        JSON.stringify({ success: false, error: 'Setter cannot perform game actions' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const word: string = round.word;
    let {
      guessed_letters,
      chances_left,
      total_chances,
      lifelines_left,
      bonus_unlocked,
      correct_in_first7,
      attempts_used,
      hint_used,
      hint_revealed,
    } = round as {
      guessed_letters: string[];
      chances_left: number;
      total_chances: number;
      lifelines_left: number;
      bonus_unlocked: boolean;
      correct_in_first7: number;
      attempts_used: number;
      hint_used: boolean;
      hint_revealed: string | null;
    };

    let roundStatus: 'active' | 'won' | 'lost' = 'active';
    let isCorrect: boolean | undefined;

    // ── Process action ────────────────────────────────────────────────────────
    if (action === 'guess-letter') {
      const letter = (value ?? '').toUpperCase();
      if (!letter || letter.length !== 1 || guessed_letters.includes(letter)) {
        return new Response(
          JSON.stringify({ success: false, error: 'Invalid or duplicate letter' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }

      isCorrect = word.includes(letter);
      guessed_letters = [...guessed_letters, letter];

      const stillInFirst7 = attempts_used < INITIAL_CHANCES;
      if (!isCorrect) {
        chances_left--;
        if (stillInFirst7) attempts_used++;
      } else {
        if (stillInFirst7) {
          correct_in_first7++;
          attempts_used++;
        }
      }

      // Unlock bonus
      if (!bonus_unlocked && correct_in_first7 >= BONUS_THRESHOLD) {
        bonus_unlocked = true;
        total_chances = INITIAL_CHANCES + BONUS_CHANCES;
        chances_left = Math.min(chances_left + BONUS_CHANCES, total_chances);
      }

      const won = allLettersGuessed(word, guessed_letters);
      const lost = !won && chances_left <= 0;
      if (won) roundStatus = 'won';
      else if (lost) roundStatus = 'lost';

    } else if (action === 'guess-word') {
      const guess = (value ?? '').toUpperCase().trim();
      if (!guess) {
        return new Response(
          JSON.stringify({ success: false, error: 'No word provided' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }
      isCorrect = guess === word;
      if (isCorrect) {
        roundStatus = 'won';
      } else {
        chances_left--;
        if (chances_left <= 0) roundStatus = 'lost';
      }

    } else if (action === 'use-hint') {
      if (hint_used || chances_left <= 1) {
        return new Response(
          JSON.stringify({ success: false, error: 'Cannot use hint' }),
          { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }
      hint_used = true;
      hint_revealed = round.hint ?? null;
      chances_left--;

    } else if (action === 'use-lifeline') {
      if (lifelines_left <= 0) {
        return new Response(
          JSON.stringify({ success: false, error: 'No lifelines left' }),
          { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }
      lifelines_left--;
      chances_left += LIFELINE_ATTEMPTS;
      total_chances += LIFELINE_ATTEMPTS;
    }

    // ── Persist updated round ─────────────────────────────────────────────────
    const updates = {
      guessed_letters,
      chances_left,
      total_chances,
      lifelines_left,
      bonus_unlocked,
      correct_in_first7,
      attempts_used,
      hint_used,
      hint_revealed,
      status: roundStatus,
    };

    const { data: updatedRound, error: updateErr } = await supabase
      .from('rounds')
      .update(updates)
      .eq('id', roundId)
      .select('id, room_id, round_number, setter_player, word_length, category, hint_revealed, guessed_letters, chances_left, total_chances, lifelines_left, bonus_unlocked, correct_in_first7, attempts_used, hint_used, status, created_at')
      .single();

    if (updateErr) {
      return new Response(
        JSON.stringify({ success: false, error: updateErr.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // ── If round ended, update room status and scores ─────────────────────────
    if (roundStatus !== 'active') {
      const roomUpdates: Record<string, unknown> = { status: 'round_end' };
      if (roundStatus === 'won') {
        // Guesser wins
        const guesserIsP1 = room.current_setter === 2;
        if (guesserIsP1) roomUpdates['p1_score'] = round.room.p1_score + 1;
        else roomUpdates['p2_score'] = round.room.p2_score + 1;
      }
      await supabase.from('rooms').update(roomUpdates).eq('id', round.room_id);
    }

    // Return the round (without word) + word if it's over
    const response: Record<string, unknown> = {
      success: true,
      isCorrect,
      round: updatedRound,
    };
    if (roundStatus !== 'active') {
      response['word'] = word; // reveal word only when round ends
    }

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
