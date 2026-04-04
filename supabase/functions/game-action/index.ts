import { createClient } from 'jsr:@supabase/supabase-js@2';

const INITIAL_CHANCES = 7;
const LIFELINE_ATTEMPTS = 2;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type ActionType = 'guess-letter' | 'guess-word' | 'use-hint' | 'use-lifeline';

interface ActionRequest {
  roundId: string;
  playerId: string;
  action: ActionType;
  value?: string;
}

/** Returns correct letters in word-order (unique, no repeats). */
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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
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

    // Fetch round with word + room scores
    const { data: round, error: roundErr } = await supabase
      .from('rounds')
      .select('*, room:rooms(player1_id, player2_id, current_setter, p1_score, p2_score)')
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

    const room = round.room as {
      player1_id: string;
      player2_id: string;
      current_setter: number;
      p1_score: number;
      p2_score: number;
    };

    // Verify caller is the guesser
    const setterPlayerId = room.current_setter === 1 ? room.player1_id : room.player2_id;
    if (playerId === setterPlayerId) {
      return new Response(
        JSON.stringify({ success: false, error: 'Setter cannot perform game actions' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const word: string = round.word;
    let guessed_letters: string[] = round.guessed_letters as string[];
    let correct_letters: string[] = (round.correct_letters ?? []) as string[];
    let chances_left: number = round.chances_left as number;
    let total_chances: number = round.total_chances as number;
    let lifelines_left: number = round.lifelines_left as number;
    let hint_used: boolean = round.hint_used as boolean;
    let roundStatus: 'active' | 'won' | 'lost' = 'active';
    let isCorrect: boolean | undefined;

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
      correct_letters = deriveCorrectLetters(word, guessed_letters);

      // Only wrong guesses cost a chance
      if (!isCorrect) chances_left--;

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
      // hint_revealed was already stored by submitWord — just mark it used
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

    // Persist updated round
    const safeColumns = 'id, room_id, round_number, setter_player, word_length, category, hint_revealed, guessed_letters, correct_letters, chances_left, total_chances, lifelines_left, hint_used, status, created_at';

    const { data: updatedRound, error: updateErr } = await supabase
      .from('rounds')
      .update({ guessed_letters, correct_letters, chances_left, total_chances, lifelines_left, hint_used, status: roundStatus })
      .eq('id', roundId)
      .select(safeColumns)
      .single();

    if (updateErr) {
      return new Response(
        JSON.stringify({ success: false, error: updateErr.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // If round ended, update room status + score
    if (roundStatus !== 'active') {
      const scoreUpdate: Record<string, unknown> = { status: 'round_end' };
      if (roundStatus === 'won') {
        // Guesser wins — determine which player is the guesser
        const guesserIsP1 = room.current_setter === 2;
        if (guesserIsP1) scoreUpdate['p1_score'] = room.p1_score + 1;
        else scoreUpdate['p2_score'] = room.p2_score + 1;
      }
      await supabase.from('rooms').update(scoreUpdate).eq('id', round.room_id);
    }

    const response: Record<string, unknown> = {
      success: true,
      isCorrect,
      round: updatedRound,
    };
    // Reveal word to guesser only when round ends
    if (roundStatus !== 'active') {
      response['word'] = word;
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
