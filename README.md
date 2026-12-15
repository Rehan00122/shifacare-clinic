# ShifaCare — AI Clinic Booking Assistant

Patients book, reschedule or cancel appointments by chatting in plain English or Roman Urdu. The AI only understands the request; the backend and database check real schedules, block double bookings and save changes — only after the patient confirms. Reception sees every appointment and change.

- **Live demo:** https://shifacare-clinic-nine.vercel.app
- **Demo video:** _TODO (Google Drive, "Anyone with the link")_
- **Repository:** https://github.com/Rehan00122/shifacare-clinic

## Team
_TODO: team name, team ID, university, members_

## Demo logins (password for all: `Demo123!`)

| Email | Role |
|---|---|
| reception@shifacare.example | Reception (admin) |
| bilal@shifacare.example | Patient — Bilal Hassan |
| usama@shifacare.example | Patient — Usama Tariq |
| rabia@shifacare.example | Patient — Rabia Anwar |
| hira@shifacare.example | Patient — Hira Siddiqui |
| nadia@ / kashif@ / amna@shifacare.example | Doctors |

Clinic date is fixed to **Tue 15 Dec 2026, 09:00 (Asia/Karachi)** via `CLINIC_TODAY`.

## Stack
Next.js 16 (App Router, TypeScript) · Tailwind CSS v4 · shadcn/ui (Base UI) · Neon Postgres (`postgres`, raw SQL) · DeepSeek (`deepseek-chat`, via the OpenAI SDK, JSON mode) · Vercel.

## Features
_TODO: fill in as built — see PROGRESS.md_

## Setup

```bash
npm install
cp .env.example .env.local   # or: vercel env pull .env.local
npm run db:setup             # create tables + seed data
npm run dev                  # http://localhost:3000
```

Other scripts: `npm run selftest` (clinic date/rule checks), `npm run build`, `npm run lint`.

### Environment variables
`DATABASE_URL`, `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `CLINIC_TODAY` — placeholders in `.env.example`. Never commit real values.

## Docs
- `PROJECT.md` — full plan, flows, judge checklist
- `DB.md` — normalized schema, relations, query cookbook
- `DESIGN_SYSTEM.md` — Clean Slate design tokens and screen specs
- `PROGRESS.md` — live build status

## Known limitations
_TODO_
