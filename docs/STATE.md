# STATE

Phase: Release 1 (BetaAchilles) — READY FOR DEPLOYMENT.
Current task: v1.2.0: Switch to Google Books API & Fix Seed Covers.

## Done

- M0 Foundation: tooling, strict TS 7, Tailwind 4 tokens, CI, supabase init.
- M1 Design system and shell: warm tokens, PageTitle, SegmentedControl, contrast gate, AppShell, Greek Lexicon.
- M2 Auth, legal, and onboarding: Zod env, Supabase client, AuthContext, Demo sandbox, Login/Signup with Age 16 gate, Legal readers, 3-step Onboarding, Playwright E2E, What's New changelog (UP1–3).
- M3 Data core: Postgres schema, 40 pgTAP RLS tests, generated types, 1600px WebP compressor, 3-min audio recorder, 25MB storage quota check.
- M4 Cultural archive: Books shelves, Movies shelves, BookDetailModal, TitleDetailModal, EpisodeStepper, AddMediaModal, ReviewMatchesPage, offline queue, media-search Edge Function.
- M5 Practice and focus: Habits (6 types, HoldButton ring, streaks, heatmap) and Focus timer (split-flap, Web Audio chime chord, session history, book/title linking).
- M6 Hypomnemata: Journal entries stream, distraction-free editor with debounced autosave and version concurrency, 3 daily questions (150-question bank), photo of the day, voice notes, mentions, Private toggle.
- M7 PWA & Performance Polish: code splitting, PWA manifest and iOS metadata, safe-area support.
- Desktop Bento Grid Polish (COMPLETE).
- M9.1 HIG Refinement Pass (COMPLETE).
- M9.5 Visual Polish (COMPLETE).
- R1.0 Post-Launch Signup Logic & UI Fix: session-aware signup (Confirm Email off redirects to dashboard), resend flow, editorial SignupPage matching Login.

## Next

- Deploy Release 1 to Vercel; configure dev and prod Supabase, TMDB key, Sentry.

## Open

- Create GitHub repo, dev and prod Supabase projects, Vercel, TMDB key, Sentry.
- Check Achilles domain and handle availability.
