-- When letter chances hit 0, activate a final word-guess phase.
-- NULL = not activated. 1–3 = active (attempts remaining). 0 = exhausted → lost.
ALTER TABLE rounds ADD COLUMN IF NOT EXISTS final_word_attempts INTEGER;
