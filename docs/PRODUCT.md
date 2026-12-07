
# PRODUCT.md - Achilles (QuietHome)

## 1. Purpose
A clean, minimal app for books, journaling, focus, and films with a calm Stoic feel. 

## 2. Platforms and Launch
- Installable web app (PWA).
- Android Play Store via TWA later. 
- No native iOS app.

## 3. Data Approach
- Cloud-first with Supabase.
- Simple offline cache. Not full local-first sync.

## 4. Pricing
- Open decision [CONFIRM]. Free at launch is NOT yet confirmed.

## 5. Design Principles
- Personalized, friendly, and eye-soothing.
- No pure white/black. Text contrast at least 4.5:1.
- Gentle motion (150-250ms ease-out, none under reduced-motion).
- No harsh shadows.

## 6. Screen Priority
1. Books
2. Journal
3. Timer and tasks
4. Movies and Series

## 7. Screens (as they exist today)
- **Home:** Daily Stoic quote, Currently Reading, Watchlist, Timeline.
- **Books:** Library grid, search, reading progress.
- **Journal:** Entry list, text editor, daily prompts.
- **Timer:** Focus ring, task list.
- **Movies:** Watchlist, search.

## 8. Requirements for a Public Product
- Row-level security (RLS) on all tables.
- Export and delete data and account.
- Privacy policy and terms of service.
- Accessibility (44px targets, screen reader friendly).
- API rate-limit handling.
- First-run experience (onboarding).

## 9. Personalization and Calm
- Optional birthday with "Days Lived" on Home and a birthday greeting.
- Settings toggle for Greek navigation labels (default English).
- Journal focus mode on tablet and desktop (dim the entry list while typing).

## 10. Open Decisions
- **Pricing:** Free or paid? [CONFIRM]
- **User Name:** Should we ask for the user's name in onboarding? [CONFIRM]
- **Daily Focus:** Is the "One thing for a good day" prompt approved? [CONFIRM]

## 11. Unverified Claims
- We must verify the current state of the PWA manifest, service worker, TMDB integration, and IndexedDB in the codebase.

## 12. Working Rules for Coding Agents
- One task per run.
- Touch only named files.
- Never commit or push.
- Report `git diff --stat`.
- No hardcoded external IDs.
- State causes only with evidence.
EOF
