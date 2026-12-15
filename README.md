# Memoize

[![CI](https://github.com/ptnghia-j/Memoize/actions/workflows/ci.yml/badge.svg)](https://github.com/ptnghia-j/Memoize/actions/workflows/ci.yml) · [Live app](https://memoize-rho.vercel.app)

Memoize turns your notes into flashcards, schedules them with spaced repetition, and lets you drill them from inside a 2D game world. Build a collection, review what's due each day, and the SM-2 algorithm spaces every card further out each time you recall it easily.

![Memoize dashboard](public/demo1.png)

## What it does

**A study loop that actually schedules.** Flip a card, grade yourself (again / hard / good / easy), and Memoize records the review and computes the next interval per card. The dashboard counts what's due today, and the statistics page shows review activity over the last two weeks, grade distribution, cards learned, and mastery per collection — with plain-language feedback on what needs attention.

**Quizzes made from your own cards.** The quiz generator turns your flashcards into multiple-choice questions — across everything, or from a collection you pick — with per-question feedback and a final score.

**A game world worth visiting.** An explorable 2D world where a portal starts a flashcard quiz and a tic-tac-toe board pits you against a full-minimax AI that never loses. Enemy characters wander, and the world is where study and play meet.

**Collections, cards, and search.** Create collections, add cards with uploaded images, drag to reorder, and search across everything you own.

**AI-generated images.** Illustrate cards with OpenAI's image models — optional, and the app degrades gracefully without a key.

**A shell that stays out of the way.** The app runs inside a CSS 3D perspective shell with animated route transitions, dark mode, a mobile drawer, and reduced-motion fallbacks. No 3D rendering dependency — just CSS.

![Game world](public/game_world_day.png)

## Tech stack

Next.js (App Router) · React · TypeScript · Tailwind CSS · shadcn/ui · Kaplay · Prisma · PostgreSQL · NextAuth (Google sign-in) · UploadThing · OpenAI

## Run it locally

**Prerequisites:** Node.js 20 or later, npm, a PostgreSQL database, and a Google OAuth app for sign-in.

1. Clone the repository:

   ```bash
   git clone https://github.com/ptnghia-j/Memoize.git
   cd Memoize
   ```

2. Install dependencies:

   ```bash
   npm install --legacy-peer-deps
   ```

   The `--legacy-peer-deps` flag is required for now: a drag-and-drop dependency has not yet declared React 19 peer support, and plain `npm install` fails with an ERESOLVE error.

3. Configure environment variables in `.env` (see [`.env.example`](.env.example)). The app needs `DATABASE_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `NEXTAUTH_SECRET` at minimum. Image generation needs an `OPENAI_API_KEY`, and uploads need an `UPLOADTHING_TOKEN`.

4. Apply the database schema:

   ```bash
   npx prisma db push
   ```

5. Start the dev server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Testing

```bash
npm test
```

The Jest suite covers the scheduler, API routes, and game logic. GitHub Actions runs it on every pull request into `main`.
