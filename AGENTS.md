# AGENTS.md

## Session contract

1. One task per session. Do not batch unrelated work.
2. Edit only the files named in the task. No drive-by edits.
3. No new dependencies without explicit approval.
4. Database migrations only through reviewed files in `supabase/migrations`. Never author a migration inline in a shell command.
5. Never touch production or production keys. Local/staging only.
6. Never commit `.env` files. `.env` and `.env.*` are ignored except `.env.example`.
7. Paste raw command output as proof. Do not paraphrase or summarize output that was not produced by a command you ran.
8. End every task with four lines: `changed`, `passed`, `failed`, `remaining`.
9. If a precondition or any step fails, stop and report. Do not improvise a workaround.
10. Never claim a command passed without running it.
11. First action of every task: read `AGENTS.md`, `docs/PRODUCT.md`, and `docs/STATE.md`.
12. Run the precondition commands named in the task. If output contradicts the task, reply `WRONG STATE` and stop.
13. Never run `git commit`, `git push`, `supabase login`, `supabase link`, `supabase db push`. The user runs them.
14. Take versions from `npm view`, never from memory.
15. Chat reply 10 lines max. Long output goes to the docs file named in the task.
16. Do not edit `AGENTS.md`, `scripts/verify.sh` or `docs/DECISIONS.md` unless named.
17. Never add a file the task did not name.
18. Never read, print or ask for secrets. Do not open .env files. Never paste keys or tokens into chat.

## Product & Engineering Rules

19. Product decisions live in `docs/PRODUCT.md`. Do not invent features, screens, or copy. If it isn't in the spec, ask.
20. Never hardcode external IDs or remote URLs for seed data. Seed data must make zero network calls.
21. State a cause only with evidence. If you do not know why something failed, say "I don't know" rather than guessing.
22. Use semantic design tokens. Do not hardcode colors, shadows or fonts in components. Add new tokens only when the task names them.
