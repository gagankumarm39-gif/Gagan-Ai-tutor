# Gagan AI Tutor

A new, independent Next.js application for NEET UG study. Demo mode works without credentials and labels its illustrative tutor responses and sample progress. OpenAI responses use a server-only key and stream into the tutor as they arrive.

## Run locally

```bash
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Without credentials, the interactive demo runs locally. `npm run build` creates a production build.

## Configure live AI

Set `OPENAI_API_KEY` and optionally `OPENAI_MODEL` in `.env.local`. The key is read only in the server route. The current provider adapter is OpenAI; the async provider boundary is in `src/lib/ai/service.ts`. Add another adapter there to support another provider.

## Configure Supabase

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` to enable the email/password account page at `/login`. Apply `supabase/migrations/001_initial.sql` and then `002_teaching_classroom.sql` in the Supabase SQL editor or via Supabase CLI. The additive migration creates course, teaching-event, diagram, and room tables with RLS and an invite-code join function. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only; browser access uses the anon key with RLS. The base migration creates a private `question-images` bucket.

The current learning UI remains usable in demo mode. The Supabase migration and auth client establish the storage/auth foundation; wiring every UI feature to per-user persistence is future work. Never put the service-role key in a `NEXT_PUBLIC_` variable.

## What works now

- Responsive dashboard and navigation across overview, tutor, library, solver, practice, planner, progress, whiteboard, and settings.
- Tutor modes, local browser conversation history, server-side request validation/rate limiting, live OpenAI streaming when configured, and clearly labelled offline demo answers otherwise.
- A sentence-synchronised teaching player with OpenAI-generated speech (`tts-1-hd`, Nova voice) when `OPENAI_API_KEY` is configured; otherwise it clearly falls back to the browser's `en-IN` device voice. Pause, interrupt, resume, continue, and restart controls preserve the current sentence.
- Progressive ruled-notebook writing with sentence highlighting, key-term emphasis, and a model-selected labelled photosynthesis diagram cue that animates its scientific stages. Device speech remains sentence-synchronised; browser word-boundary timing is not presented as exact. Lesson notes save locally and export as formatted, paginated PDF files.
- Signed-in Supabase users can load their latest tutor session and save new user/assistant turns under the existing RLS policies. Without credentials or a signed-in user, conversation history stays in local storage. Apply the migrations before enabling account persistence.
- Live OpenAI vision input for validated PNG/JPEG/WebP question images when a server API key is configured. Demo mode explicitly reports that it did not inspect the image.
- Text extraction from PDFs under 5 MB and 25 pages, with a 6,000-character reviewable excerpt sent as a question.
- Original NCERT-topic study notes with local keyword retrieval and source labels; library search and topic-to-tutor handoff. Demo explanations use structured sections and a meaningful checkpoint.
- NEET-style demo quiz questions, timer, configurable length/subject, scoring (+4/−1/0), and explanations.
- Interactive SVG free-body diagram, cell diagram, and DNA pairing diagram with zoom and animation.
- Responsive study planner, sample analytics, settings, and optional Supabase email/password sign-in.

## Current limits

- Sample dashboard, learning memory, and study plan values are demonstration data; they are not a signed-in user's synced records yet.
- The retrieval corpus is a small set of original notes rather than a full NCERT index/vector database. Scanned PDFs need OCR, which is not included. No complete textbook chapters are reproduced.
- OpenAI-generated voice cannot be live-tested without `OPENAI_API_KEY`; the client falls back to browser speech and labels that voice source. Voice remains half-duplex rather than continuous full-duplex conversation.
- Supabase session persistence requires a configured project, authenticated account, and applied migrations. Session history is account-scoped, and uploaded image bytes are not stored with conversation history.
- Student stats, account-specific progress, memory, and room collaboration are not yet wired to Supabase in the UI. They must not be treated as real account progress; only demo/local activity is currently available.
- The quiz bank is a small demo bank. Quiz generation from OpenAI and attempt persistence are not wired.
- PWA metadata is present; an offline service worker and install icon assets are not included.

## Project layout

- `src/app` — Next.js app, pages, API routes, manifest.
- `src/components/app.tsx` — interactive learning workspace.
- `src/lib/ai` — tutor provider, demo answers, topic retrieval.
- `src/lib/data/curriculum.ts` — original sample curriculum and notes.
- `src/lib/supabase` — browser and server Supabase clients.
- `supabase/migrations` — PostgreSQL schema, indexes, RLS and storage policies.
