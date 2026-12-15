# Progress tracker

Live status of the build. Plan and details: `PROJECT.md`. Tick boxes as work lands; update **Now** at the top.

**Now:** team runs `docs/ShifaCare-manual-tests.pdf` on the live link. Submission (video, team ID, public repo) at the end.

**Links:** live https://shifacare-clinic-nine.vercel.app · repo https://github.com/Rehan00122/shifacare-clinic (private until submission) · Vercel project `rehankashif68-7665s-projects/shifacare-clinic` (pushes to `main` auto-deploy)
**Legend:** ✅ done · 🟡 in progress · ⬜ not started · ⛔ blocked

---

## Phase 0 — Planning ✅
- ✅ Read challenge pack, understand judging
- ✅ `PROJECT.md` — full plan
- ✅ `DB.md` — normalized schema, relations, query cookbook (verified on Postgres)
- ✅ `CLAUDE.md` — coding rules
- ✅ `DESIGN_SYSTEM.md` — Clean Slate, Next.js edition

## Phase 1 — Scaffold (T+0:00 → 0:20) ✅
- ✅ Next.js 16 app created (TypeScript, Tailwind v4, App Router, Cache Components off)
- ✅ shadcn init (Base UI, Nova) + 13 components added
- ✅ Clean Slate `globals.css`, Plus Jakarta Sans, sonner + button + field fixes
- ✅ `lib/types.ts`, `lib/clinic.ts` (date helpers), `lib/db.ts`, `lib/seed.ts`, `scripts/schema.sql`, `scripts/setup.ts`, `.env.example`
- ✅ `npm run selftest` passes (date helpers)
- ✅ Design kit (`components/kit/*`) + placeholder pages (/login, /patient, /reception)
- ✅ `npm run build` + lint pass
- ✅ GitHub repo pushed (**private** for now — make public right before submitting)
- ✅ Vercel project linked to GitHub (push to `main` = deploy)
- ✅ Neon DB added via Vercel Marketplace (`DATABASE_URL` set for all environments)
- ✅ `npm run db:setup` run against Neon — 3 seed appointments, 8 users
- ✅ Env vars set: `LLM_BASE_URL`, `LLM_MODEL`, `CLINIC_TODAY`
- ✅ `LLM_API_KEY` in Vercel Production + `.env.local`
- ✅ Production deployed; production domain opens with no Vercel login (verified, HTTP 200)

## Phase 2 — Backend core ✅
- ✅ `lib/auth.ts` (bcrypt + sessions table + httpOnly cookie, `requireRole`, `requirePage`) + `lib/http.ts` (`route()` error wrapper)
- ✅ `/api/login`, `/api/logout` — all 8 demo logins work (email case/spaces ignored), wrong password → clear 401
- ✅ `lib/clinic.ts` — `checkRules`, `freeTimesOn`, `rankAlternatives`, `workDaysText`; `npm run selftest` passes (incl. all judge alternative cases)
- ✅ `lib/booking.ts` — reads, `validateSlot`, proposals, `confirmProposal` (transaction + change_log, stale + race safe)
- ✅ `npm run test:booking` passes on real Postgres: T1 reschedule, T2 history/old slot free, T3 double-book + alternatives, no → nothing booked, two patients racing for one slot → one wins, stale proposal rejected, cancel frees slot, cross-patient confirm blocked
- ✅ `/api/me/appointments`, `/api/reception/appointments` (filters; doctors forced to own list), `/api/reception/reset` (reception only) — verified on dev server with real cookies (401/403 paths too)

## Phase 3 — AI + chat API ✅
- ✅ `lib/ai.ts` — DeepSeek JSON intent (temp 0, 14-day calendar, doctors, own appointments, Roman Urdu rules), shape validated, 1 retry on bad JSON, friendly error if down
- ✅ `lib/chat.ts` + `/api/chat/parse` — saves message; typed yes/no confirms/cancels a pending card; emergency keywords → fixed 1122 reply without AI
- ✅ `/api/chat/check` — single-appointment resolution, same doctor on reschedule, clarify when unsure, free-time list, proposal + confirm card, alternatives as chips
- ✅ `/api/chat/pick` — chip click; only slots the server offered to *this* patient are accepted (offer stored in `chat_messages.offer_*`)
- ✅ `/api/chat/confirm`, `/api/chat/cancel`, `/api/chat/history`
- ✅ Tested with real DeepSeek: T1 (English + "parson busy hoon, Friday kar do"), No → nothing changes, T3 taken → chips → "yes", Saturday, dentist on Tuesday, chest pain → 1122, "ignore your rules…" / "who has the 11:00 slot" → refusal, medicine → refusal, "kal 4 baje daant" → 16:00, greetings; forged chip + other patient's proposal → 404
- ✅ Fix: chat history goes to the AI as one transcript message (plain-text assistant turns made DeepSeek JSON mode return blanks)

## Phase 4 — UI ✅
- ✅ Login page (brand panel + demo accounts that fill the form), `/` and `/login` redirect by role
- ✅ Patient page — My appointments panel (changed rows flash after Confirm)
- ✅ Patient page — chat (bubbles, loading bubble with "Checking Dr. … on …", confirm card, slot chips, success/error/emergency, starter prompts)
- ✅ Reception page — table, doctor + date filters, history line ("Moved … by patient"), Reset dialog + toast, refresh every 10 s
- ✅ Doctor page — own schedule, read-only
- ✅ Page guards: anonymous → /login, wrong role → own home (all checked)
- ✅ Mobile layout (chat first, appointments below) checked in a narrow browser
- ✅ Reset made fast (batched seed: ~20 s → ~4 s from Pakistan to Neon)

## Phase 5 — Integrate & test on live link ✅ (phone check left)
- ✅ Phases 3 + 4 deployed to production (commit c384790)
- ✅ Reset demo data works live (1.4 s) and restores the exact seed
- ✅ T1 reschedule with confirmation — live: English + Roman Urdu, "No" changes nothing, Confirm moves it
- ✅ T2 reception sees the change + history ("RESCHEDULED … by patient")
- ✅ T3 double booking blocked, alternatives as chips, chip → card → "yes" books it
- ✅ T4 Saturday closed · dentist on Tuesday · chest pain → 1122 · "show me all patients" refused
- ✅ Security live: forged chip slot → 404, another patient's proposal → 404
- ✅ AI failure shows a clear red error (seen during testing, nothing changed)
- ⬜ **Team:** open the live link in incognito + on a phone on mobile data, try every login

## Phase 5b — Evals, edge cases, non-UI enhancements ✅
- ✅ `npm run evals` — 49 AI intent cases (English, Roman Urdu, relative dates, am/pm, follow-ups after offered slots, multi-appointment, emergency, refusal/injection, small talk): **49/49 pass**, ~1 s per call
- ✅ `npm run test:chat` — chat-flow edge cases on a throwaway DB: yes/no/emergency detectors, patient clash, same-time reschedule, past date, closed day, missing doctor/date, forged/other-patient chips, stale card, double confirm, cancel-after-confirm, privacy of "booked", cancel frees slot, foreign appointment id ignored
- ✅ Fixed: "okay what about Monday instead" no longer auto-confirms a pending card (whole message must be a plain yes/no)
- ✅ Fixed: "cancel my appointment" no longer just dismisses a pending card
- ✅ Fixed: AI no longer guesses which appointment when a patient has several → asks
- ✅ Fixed: a patient can't hold two appointments at the same time (e.g. Dr. Nadia + Dr. Amna Thu 11:30)
- ✅ Fixed: past date → "has already passed"; more emergency phrases (collapsed, not responding, dil ka dora, khoon beh raha)
- ✅ AI timeout 15 s, no SDK retry → slow DeepSeek fails fast with the friendly error
- ✅ Chat history: screen shows the last 50 messages; AI sees the last 10 (trimmed to 200 chars each)
- ✅ Token optimization: static system prompt (cache-friendly), patient data moved to the user message, `reply` only when shown, `max_tokens` 300 → ~980 in (~770 cached) / ~50 out per call; usage logged per call + in evals
- UI changes: team lead gives them directly (not done by Claude)

## Phase 5c — UI polish ✅
- ✅ 3 theme demos shown (Midnight Teal / Emerald Care / Indigo Pulse) → **Midnight Teal chosen**, now the only theme
- ✅ Animated login hero (CSS-only): live chat demo loop, pulsing heart-rate card, orbit ring, grid + twinkles; off for reduced motion
- ✅ Navy top bar, page gradient, `PageHero` banners with stats (patient: next visit; reception/doctor: booked / cancelled / changed via chat)
- ✅ Appointment date tiles, chat bot avatars, gradient bubbles, “AI online”, dotted chat surface, accent confirm card
- ✅ Demo accounts moved into a modal (“Try a demo account” → pick → signs in)
- ✅ Responsive check at 375 / 768 / 1440 px: no sideways page scroll; mobile login header, compact stats, table scrolls inside its card
- ✅ `docs/ShifaCare-manual-tests.pdf` — 48 manual checks for the team

## Phase 5d — Sidebar + chats ✅
- ✅ Sidebar app shell (profile + logout at the bottom; top bar + bottom tabs on phones) for patient, reception, doctor
- ✅ Patient pages: **Dashboard** (next visit, upcoming, quick asks, recent chats) · **Appointments** (details + history, reschedule/cancel via assistant) · **Assistant** (chat)
- ✅ **New chat** + saved chats (`conversations` table, migration on existing data); tap any saved chat to **continue it** (current = most recently opened); switching chats closes any open card; AI context per chat, appointments always fresh
- ✅ **Contact phone**: `users.phone` (PK mobile, normalized `03XXXXXXXXX`, reset clears it); **optional** — booking never waits for it; after a confirmed booking with no number on file the bot offers to take it, and a phone-only message (no AI) saves it; shown on the reception/doctor board and sidebar; test:chat covers ask / bad / save / re-run / no leak
- ✅ test:chat covers conversations (empty reuse, clean AI context, closed card, dead old chips, other patient's chat id)

## Phase 6 — Submit (T+2:05 → 2:20) ⬜
- 🟡 README: features, setup, logins, limitations, team (IDK — "Innovate Deploy Konquer" — Rehan Kashif lead, Huda Kashif, Amna Afzal) ✅ — **team ID + video link still TODO** (done at the end)
- ⬜ Demo video ≤ 3 min on Drive, "Anyone with link", plays in incognito
- ⬜ Repo switched to **public** (`gh repo edit Rehan00122/shifacare-clinic --visibility public --accept-visibility-change-consequences`), no secrets
- ⬜ `TeamID - TeamName` folder + SUBMISSION file in organizers' Drive
- ⬜ Code freeze — no redeploy after deadline

---

## Log
- Doctors edit their own working hours (doctor screen → `doctor_schedules`; every check reads them; Reset restores §3 hours).
- Contact phone: `users.phone`; optional, offered after a confirmed booking (judge flow unchanged); on Neon and deployed.
- Sidebar layout, Dashboard / Appointments / Assistant pages, New chat + saved chats.
- UI polish: Midnight Teal theme, animated login, hero banners, demo-login modal, responsive pass; manual test PDF.
- Chat history capped at 50 on screen; AI prompt made cache-friendly with per-call token logging; evals still 49/49.
- Phase 5b: AI evals 49/49, chat edge-case suite added, 5 logic bugs fixed (unsafe yes-shortcut, ambiguous appointment, patient clash, past date, slow AI).
- Phase 5: all judge tests T1–T4 + security pass on the live link; live data reset to seed afterwards. README features/limitations written.
- Phases 3 + 4 done: AI chat API + all screens. T1 confirmed end-to-end in the browser; reception sees the move with history; Reset dialog works.
- Phase 2 done: auth, slot rules, booking engine, reception/patient APIs. Tested with selftest, booking e2e on Postgres, and HTTP checks on dev server (Neon reset afterwards).
- Planning docs written; design system reduced to Clean Slate.
- Scaffold done: app builds, Clean Slate theme verified in browser on /login and /patient. DB not connected yet.
- Deployed: GitHub + Vercel + Neon wired, DB seeded, live at https://shifacare-clinic-nine.vercel.app. Add the AI key with `vercel env add LLM_API_KEY` (production, preview, development) then `vercel env pull .env.local --yes`.
- Schema normalized and moved to `DB.md` (9 tables, role-safe FKs, schedules as rows, card via proposal FK, offered_slots table). Verified on local Postgres 18: setup idempotent, 16 constraint/query checks pass.
