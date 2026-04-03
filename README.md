# Guess It Right! 🎮

A real-time 2-player word guessing party game built with React, TypeScript, and Supabase.

## How It Works

1. **Player 1** creates a room and gets a 6-character party code
2. **Player 2** joins using that code on any device
3. Player 1 sets a word — type a custom word or pick from a category
4. Player 2 guesses letters one by one — **the word never leaves the server**
5. Roles swap after each round — play as many rounds as you like!

## Game Mechanics

| Rule | Detail |
|------|--------|
| Starting chances | 7 |
| Bonus chances | +5 unlocked if you get 3+ correct letters in the first 7 guesses |
| Lifelines | 2 available, each gives +2 extra chances |
| Hint | Reveals a clue, costs 1 chance |
| Full word guess | Type the whole word anytime to win instantly |
| Scoreboard | Tracks wins across all rounds |
| Disconnect | Other player gets 60 seconds to reconnect before session ends |

## Word Categories

| Category | Examples |
|----------|---------|
| Animals 🐾 | Tiger, Cheetah, Platypus |
| Plants 🌿 | Bamboo, Lavender, Sequoia |
| Fruits 🍎 | Mango, Dragonfruit, Jackfruit |
| Vegetables 🥕 | Carrot, Artichoke, Asparagus |
| Bollywood 🎬 | Amitabh, Deepika, Ranveer |

## Tech Stack

- **Frontend** — React 19 + TypeScript + Vite 8
- **Database** — Supabase Postgres with Row Level Security
- **Realtime** — Supabase Realtime (postgres_changes)
- **Backend logic** — Supabase Edge Function (Deno)
- **Styling** — CSS Modules, dark theme

## Security Model

The secret word is stored in Supabase and **never sent to the guesser's browser**. Every guess goes through a Supabase Edge Function that validates against the word using the server-side service role key. RLS policies at the database level enforce this — even if someone inspects network traffic, they will never see the word until the round ends.

## Local Setup

### 1. Clone and install

```bash
git clone https://github.com/Tusharx1143/guess-it-right.git
cd guess-it-right
npm install
```

### 2. Create a Supabase project

Go to [supabase.com](https://supabase.com) → **New Project**.

Once created, go to **Project Settings → API** and copy:
- **Project URL** → `https://xxxx.supabase.co`
- **Publishable key** → `sb_publishable_...`

### 3. Configure environment

Create `.env.local` in the project root:

```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
```

### 4. Push the database schema

```bash
npx supabase link --project-ref your-project-id
npx supabase db push
```

### 5. Deploy the edge function

```bash
npx supabase functions deploy game-action
```

### 6. Start the dev server

```bash
npm run dev
```

Open two browser tabs to simulate two players — one creates a room, the other joins with the code.

## Project Structure

```
src/
├── components/
│   ├── HomeScreen.tsx           # Name entry + create/join room
│   ├── LobbyScreen.tsx          # Party code display, waiting for P2
│   ├── SetWordScreen.tsx        # Setter types or picks a word
│   ├── WaitingScreen.tsx        # Guesser waits for word to be set
│   ├── MultiplayerGameBoard.tsx # Live guessing board
│   ├── RoundEndScreen.tsx       # Results + scoreboard
│   ├── DisconnectedScreen.tsx   # Reconnect handling
│   └── Keyboard.tsx             # QWERTY on-screen keyboard
├── hooks/
│   ├── useMultiplayerGame.ts    # Main game orchestration + all phases
│   └── useRoom.ts               # Room lifecycle + Realtime subscriptions
├── data/
│   └── words.ts                 # Word bank (5 categories × 3 difficulties)
├── lib/
│   └── supabase.ts              # Supabase client
└── types/
    └── multiplayer.ts           # Shared TypeScript types

supabase/
├── migrations/                  # DB schema: rooms + rounds tables + RLS
└── functions/
    └── game-action/             # Edge function — validates guesses server-side
```

## License

MIT
