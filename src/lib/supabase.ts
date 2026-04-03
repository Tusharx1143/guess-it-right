import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env.local'
  );
}

// Using untyped client — tables are cast at call-site using .returns<T>() or `as`
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/** Columns we select for rounds — explicitly excludes the `word` column */
export const ROUND_SAFE_COLUMNS =
  'id, room_id, round_number, setter_player, word_length, category, hint_revealed, guessed_letters, chances_left, total_chances, lifelines_left, bonus_unlocked, correct_in_first7, attempts_used, hint_used, status, created_at';
