# Progress tracker

Live status of the build. Plan and details: `PROJECT.md`. Tick boxes as work lands; update **Now** at the top.

**Now:** Phase 5 — judge tests on the live link (Phases 3 + 4 done, pushed)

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

## Phase 5 — Integrate & test on live link (T+1:20 → 1:50) ⬜
- ⬜ Reset demo data works
- ⬜ T1 reschedule with confirmation (English + Roman Urdu)
- ⬜ T2 reception sees change + history
- ⬜ T3 double booking blocked, alternatives, pick → confirm
- ⬜ T4 closed day · doctor not working · emergency · privacy
- ⬜ AI failure shows clear error
- ⬜ Incognito + phone on mobile data, every login

## Phase 6 — Submit (T+2:05 → 2:20) ⬜
- ⬜ README complete (team, stack, features, setup, env names, logins, links, limitations)
- ⬜ Demo video ≤ 3 min on Drive, "Anyone with link", plays in incognito
- ⬜ Repo switched to **public** (`gh repo edit Rehan00122/shifacare-clinic --visibility public --accept-visibility-change-consequences`), no secrets
- ⬜ `TeamID - TeamName` folder + SUBMISSION file in organizers' Drive
- ⬜ Code freeze — no redeploy after deadline

---

## Log
- Phases 3 + 4 done: AI chat API + all screens. T1 confirmed end-to-end in the browser; reception sees the move with history; Reset dialog works.
- Phase 2 done: auth, slot rules, booking engine, reception/patient APIs. Tested with selftest, booking e2e on Postgres, and HTTP checks on dev server (Neon reset afterwards).
- Planning docs written; design system reduced to Clean Slate.
- Scaffold done: app builds, Clean Slate theme verified in browser on /login and /patient. DB not connected yet.
- Deployed: GitHub + Vercel + Neon wired, DB seeded, live at https://shifacare-clinic-nine.vercel.app. Add the AI key with `vercel env add LLM_API_KEY` (production, preview, development) then `vercel env pull .env.local --yes`.
- Schema normalized and moved to `DB.md` (9 tables, role-safe FKs, schedules as rows, card via proposal FK, offered_slots table). Verified on local Postgres 18: setup idempotent, 16 constraint/query checks pass.
