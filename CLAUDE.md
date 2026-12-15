# CLAUDE.md

ShifaCare AI Clinic Booking Assistant — hackathon project (2.5 h build, judged live on Vercel).
**Full plan, schema, types, flows and judge checklist: `PROJECT.md`. Read it before any change.**
**UI: Midnight Teal theme** (navy brand `#0b1f33`, teal primary `#0e7490`, cyan accent `#38bdf8`) — tokens live in `app/globals.css` `:root` (they override the Clean Slate values in `DESIGN_SYSTEM.md`; component/screen rules there still apply). Shared pieces: `PageHero`/`HeroStat` (kit), `LoginHero` (animated, CSS-only, `hero-*` classes respect reduced motion).
**Database: `DB.md`** (schema, relations, normalization, query cookbook). `scripts/schema.sql` is its runnable copy — change both together, keep it normalized (no arrays/JSON for relational data, no derivable columns except the documented snapshots).

## Stack
Next.js (App Router, TypeScript) · Tailwind + shadcn/ui · Neon Postgres via `postgres` (raw SQL, no ORM) · DeepSeek via `openai` SDK (JSON mode) · bcryptjs + `sessions` table cookie auth · Vercel.

@AGENTS.md — this is **Next.js 16**: check `node_modules/next/dist/docs/` before using an API you're unsure of (`cookies()` is async). Cache Components is **off** on purpose (`next.config.ts`).

## Commands
```bash
npm run dev        # local dev (needs .env.local — copy .env.example)
npm run db:setup   # create tables + seed (idempotent), reads .env.local
npm run selftest   # assert-based checks for lib/clinic.ts
npm run test:booking  # e2e checks for lib/booking.ts — ⚠ RESETS the DB in DATABASE_URL
npm run evals      # 49 AI intent cases against real DeepSeek — rerun after any prompt change
npm run test:chat  # chat edge cases — ⚠ RESETS the DB in DATABASE_URL (use a local DB)
npm run build      # must pass before pushing (Vercel deploys main)
```

## Where things are
- `lib/schedule.ts` — doctor hours in `doctor_schedules`: `loadHours()` (run by `route()` on every API call) puts them into `DOCTORS`; `saveHours()` (doctor screen, `/api/doctor/hours`). `DEFAULT_HOURS` = §3 hours, restored by Reset.
- `lib/clinic.ts` — CLINIC_TODAY, DOCTORS, date helpers, `formatFull` / `formatShort` / `CLINIC_DATE_LABEL`, pure rules `checkRules` / `freeTimesOn` / `rankAlternatives`
- `lib/booking.ts` — all appointment DB work: `validateSlot`, proposals, `confirmProposal` (only place appointments change)
- `lib/ai.ts` — DeepSeek → `Intent` only (prompt + shape check); `lib/chat.ts` — chat storage, yes/no + emergency shortcuts, intent → checked reply / proposal / offered slots
- `lib/api.ts` — browser fetch helper (`{error}` → thrown message)
- Patient pages (sidebar shell `components/kit/app-shell.tsx`): `/patient` dashboard (server), `/patient/appointments` (`components/patient/appointments-view.tsx`, details + history), `/patient/chat` (`components/chat/patient-app.tsx`: chat, New chat, saved chats, `?q=` prefill, `?c=` continue a saved chat). `components/appointments/appointments-board.tsx` (reception + doctor)
- Chats: `conversations` table; current chat = most recently opened. "New chat" (`/api/chat/new`) and continuing a saved chat (`/api/chat/open`) close any open card; the AI sees only the current chat.
- `lib/auth.ts` — `getUser`, `requireRole` (API), `requirePage` (pages); `lib/http.ts` — wrap every route in `route()`, throw `HttpError`
- `lib/types.ts` — shared contract; `lib/db.ts` — `sql`; `lib/seed.ts` — `seed()` (setup + Reset button)
- `components/kit/` — PageContainer, PageHeader, SectionCard, EmptyState, FormAlert, EyebrowPill, StatusBadge, ConfirmDialog, AppShell (sidebar + profile + logout; bottom tabs on phones)
- shadcn here imports `cn` from the `cn` package (`import { cn } from "cn"`), and uses Base UI (`render` prop, not `asChild`)
- `PROGRESS.md` — live phase checklist; tick items as they land

## Non-negotiable rules
1. **AI only produces an `Intent` (JSON).** It never checks availability, never writes to the DB, never decides the patient. All validation and writes live in `lib/clinic.ts` / `lib/booking.ts`.
2. **Patient identity comes only from the session** (`lib/auth.ts`). Every patient query filters by the session user id. Never return another patient's name or appointments; "booked" never says by whom.
3. **Nothing changes without Confirm.** Chat creates a `proposals` row; only `/api/chat/confirm` applies it, after re-validating.
4. **Double booking is blocked by the DB**: partial unique index `one_booking_per_slot (doctor_id, start) where status='BOOKED'`. Catch error `23505` → "slot was just taken" + alternatives. Use the confirm queries in `DB.md` §7 (they require `appointments.start = proposals.old_start`).
5. **`CLINIC_TODAY` is read in `lib/clinic.ts` only.** Clinic now = that date at 09:00 Asia/Karachi. Don't use `new Date()` for clinic logic.
6. **Times are strings**, Karachi local: `YYYY-MM-DD`, `HH:MM`, `YYYY-MM-DDTHH:MM`. Read DB times with `to_char(...)`. No JS `Date` for clinic times except `Date.UTC` date math inside `clinic.ts`.
7. **Demo logins, seed data and doctor hours must match `PROJECT.md` §3 exactly.** Never add signup, OTP, captcha or verification.
8. **Every reply states the full date**: `formatFull()` → "Friday 18 December 2026 at 11:00".
9. No diagnosis, medicine names or doses. Emergency → fixed 1122 message, no booking.
10. **No secrets in the repo.** Only `.env.example` with placeholders.

## Conventions
- Shared types in `lib/types.ts`; API routes return JSON matching them.
- API errors: `{ error: string }` with a proper status; UI shows them as a red message, never a blank screen.
- Confirm / Cancel / slot-chip clicks never call the AI.
- Keep files owned by one teammate (see `PROJECT.md` §11) to avoid merge conflicts.
- Smallest change that works; no new dependencies without a reason.

## Before saying something works
Run the judge script in `PROJECT.md` §13 on the deployed link, after pressing **Reset demo data**.
