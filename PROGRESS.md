# Progress tracker

Live status of the build. Plan and details: `PROJECT.md`. Tick boxes as work lands; update **Now** at the top.

**Now:** Phase 1 — push to GitHub, create Vercel + Neon, run `npm run db:setup`
**Legend:** ✅ done · 🟡 in progress · ⬜ not started · ⛔ blocked

---

## Phase 0 — Planning ✅
- ✅ Read challenge pack, understand judging
- ✅ `PROJECT.md` — full plan
- ✅ `DB.md` — normalized schema, relations, query cookbook (verified on Postgres)
- ✅ `CLAUDE.md` — coding rules
- ✅ `DESIGN_SYSTEM.md` — Clean Slate, Next.js edition

## Phase 1 — Scaffold (T+0:00 → 0:20) 🟡
- ✅ Next.js 16 app created (TypeScript, Tailwind v4, App Router, Cache Components off)
- ✅ shadcn init (Base UI, Nova) + 13 components added
- ✅ Clean Slate `globals.css`, Plus Jakarta Sans, sonner + button + field fixes
- ✅ `lib/types.ts`, `lib/clinic.ts` (date helpers), `lib/db.ts`, `lib/seed.ts`, `scripts/schema.sql`, `scripts/setup.ts`, `.env.example`
- ✅ `npm run selftest` passes (date helpers)
- ✅ Design kit (`components/kit/*`) + placeholder pages (/login, /patient, /reception)
- ✅ `npm run build` + lint pass
- ⬜ `npm run db:setup` run against Neon (needs DATABASE_URL)
- ⬜ GitHub repo (public) pushed
- ⬜ Vercel project + Neon DB + env vars, hello-world deployed, Deployment Protection OFF

## Phase 2 — Backend core (Person A) ⬜
- ⬜ `lib/auth.ts` + `/api/login`, `/api/logout` (all 8 demo logins work)
- ⬜ `lib/clinic.ts` — validateSlot, freeSlots, alternatives, formatFull
- ⬜ `scripts/selftest.ts` passes
- ⬜ `lib/booking.ts` — apply proposal in transaction + change_log
- ⬜ `/api/me/appointments`, `/api/reception/appointments`, `/api/reception/reset`

## Phase 3 — AI + chat API (Person B) ⬜
- ⬜ `lib/ai.ts` — DeepSeek JSON intent, error/timeout handling
- ⬜ `/api/chat/parse` — yes/no shortcut, emergency keywords, loadingText
- ⬜ `/api/chat/check` — ownership, validation, proposal + card / alternatives
- ⬜ `/api/chat/confirm`, `/api/chat/cancel`, `/api/chat/history`
- ⬜ Roman Urdu phrases tested

## Phase 4 — UI (Persons C + D) ⬜
- ⬜ Login page (brand panel + demo accounts list)
- ⬜ Patient page — My appointments panel
- ⬜ Patient page — chat (bubbles, loading bubble, confirm card, slot chips, success/error/emergency)
- ⬜ Reception page — table, filters, history, Reset button
- ⬜ Mobile layout check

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
- ⬜ Repo public, no secrets
- ⬜ `TeamID - TeamName` folder + SUBMISSION file in organizers' Drive
- ⬜ Code freeze — no redeploy after deadline

---

## Log
- Planning docs written; design system reduced to Clean Slate.
- Scaffold done: app builds, Clean Slate theme verified in browser on /login and /patient. DB not connected yet.
- Schema normalized and moved to `DB.md` (9 tables, role-safe FKs, schedules as rows, card via proposal FK, offered_slots table). Verified on local Postgres 18: setup idempotent, 16 constraint/query checks pass.
