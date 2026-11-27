# M0 — Rules of Engagement

Two sections: the agent contract (A) and the verification gate (B).

## A. AGENTS.md draft

```markdown
# AGENTS.md

## Session contract

1. One task per session. Do not batch unrelated work.
2. Edit only the files named in the task. No drive-by edits.
3. No new dependencies without explicit approval.
4. Database migrations only through reviewed files in `supabase/migrations`.
   Never author a migration inline in a shell command.
5. Never touch production or production keys. Local/staging only.
6. Never commit `.env` files. `.env` and `.env.*` are ignored except
   `.env.example`.
7. Paste raw command output as proof. Do not paraphrase or summarize output
   that was not produced by a command you ran.
8. End every task with four lines: `changed`, `passed`, `failed`, `remaining`.
9. If a precondition or any step fails, stop and report. Do not improvise a
   workaround.
10. Never claim a command passed without running it.
11. First action of every task: read `AGENTS.md` and `docs/STATE.md`.
12. Run the precondition commands named in the task. If output contradicts the
    task, reply `WRONG STATE` and stop.
13. Never run `git commit`, `git push`, `supabase login`, `supabase link`,
    `supabase db push`. The user runs them.
14. Take versions from `npm view`, never from memory.
15. Chat reply 10 lines max. Long output goes to the docs file named in the
    task.
16. Do not edit `AGENTS.md`, `scripts/verify.sh` or `docs/DECISIONS.md` unless
    named.
17. Never add a file the task did not name.
```

## B. scripts/verify.sh design

Runs the four gates in order — `typecheck`, `lint`, `test`, `build` — then a
style scan. Every gate runs even if an earlier one fails; failures are
collected, not short-circuited. Exit code is `1` if any gate failed or any
forbidden pattern matched, else `0`.

Forbidden patterns:

| label            | pattern                                                  |
| ---------------- | -------------------------------------------------------- |
| hex color        | `#[0-9a-fA-F]{3,8}\b` (excludes `src/styles/globals.css`) |
| white text       | `text-white`                                             |
| white bg alpha   | `bg-white/`                                              |
| white border     | `border-white/`                                          |
| gray text        | `text-gray-`                                             |
| backdrop blur    | `backdrop-blur`                                          |
| gradient bg      | `bg-gradient`                                            |
| em dash          | `—`                                                      |

Source of truth is `scripts/verify.sh`. Do not copy it here.