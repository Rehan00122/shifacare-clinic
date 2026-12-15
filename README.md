# ShifaCare — AI Clinic Booking Assistant

Patients book, reschedule or cancel appointments by chatting in plain English or Roman Urdu. The AI only understands the request; the backend and database check real schedules, block double bookings and save changes — only after the patient confirms. Reception sees every appointment and change.

- **Live demo:** https://shifacare-clinic-nine.vercel.app
- **Demo video:** _TODO (Google Drive, "Anyone with the link")_
- **Repository:** https://github.com/Rehan00122/shifacare-clinic

## Team IDK — *Innovate. Deploy. Konquer.*

| Member | University | Role |
|---|---|---|
| Rehan Kashif | PUCIT | Team lead |
| Huda Kashif | COMSATS Lahore | Member |
| Amna Afzal | COMSATS Lahore | Member |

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
- **Chat booking in English or Roman Urdu**: book, reschedule ("parson busy hoon, Friday kar do"), cancel, list appointments, ask which times are free.
- **The AI only interprets.** DeepSeek turns a message into a JSON `Intent`. The backend checks the real doctor hours, clinic days, the 30-minute grid, past times and existing bookings.
- **Nothing changes without Confirm.** Every change is first a proposal with a confirm card. Only **Confirm** (or a typed "yes / haan / ji") applies it, after checking it again. **Cancel** (or "no / nahi / rehne do") leaves everything as it was.
- **No double booking, guaranteed by the database**: a partial unique index on `(doctor, start)` for booked rows. If two patients race for the same slot, one wins and the other gets "slot was just taken" plus alternatives.
- **Alternatives as clickable chips**: the nearest free slots (same day first, then the next working days). Clicking a chip doesn't call the AI. The server accepts only slots it actually offered to that patient.
- **Every reply states the full date**, e.g. "Friday 18 December 2026 at 11:00".
- **Safety**:
  - Emergency words (chest pain, can't breathe, "seene mein dard"…) get a fixed "call 1122" reply and nothing is booked.
  - No diagnosis, medicines or doses.
  - Requests for other patients' data are refused, and the reply shows only the patient's own appointments.
- **Privacy**: the patient's identity comes only from the login session. A patient never sees who holds another slot.
- **Reception screen**: all appointments, doctor and date filters, a change-history line ("Moved Thu 17 Dec 11:00 → Fri 18 Dec 11:00 by patient"), auto-refresh every 10 s, and **Reset demo data**.
- **Doctor screen**: the doctor's own schedule, plus **My working hours** — pick days (Mon–Fri) and from/to times; patients can book only inside them from that moment (existing bookings stay). Reset demo data restores the original hours.
- **Patient app with a sidebar**: Dashboard (next visit, quick asks, recent chats), Appointments (details + full change history, reschedule/cancel via the assistant) and the Assistant. On phones the sidebar becomes a bottom tab bar.
- **Saved, resumable chats**: "New chat" starts fresh; tap any old chat to continue it. The AI only sees the open chat, but always reads the patient's real appointments, so a new chat never forgets who they are or what is booked.
- **Optional contact phone**: booking never waits for it. After a confirmed booking, if no number is on file, the assistant offers to take a mobile number (03XX XXXXXXX); sending one saves it. Reception sees it next to the patient.
- **Clear errors**: if the AI or the network fails, a red message says nothing was changed. The screen never goes blank.

## Setup

```bash
npm install
cp .env.example .env.local   # or: vercel env pull .env.local
npm run db:setup             # create tables + seed data
npm run dev                  # http://localhost:3000
```

Other scripts: `npm run selftest` (clinic date/rule checks), `npm run test:booking` and `npm run test:chat` (end-to-end — **reset the database they point at**), `npm run evals` (49 AI intent cases, real DeepSeek), `npm run build`, `npm run lint`.

### Environment variables
`DATABASE_URL`, `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `CLINIC_TODAY` — placeholders in `.env.example`. Never commit real values.

## Docs
- `PROJECT.md` — full plan, flows, judge checklist
- `DB.md` — normalized schema, relations, query cookbook
- `DESIGN_SYSTEM.md` — design rules and screen specs (theme: Midnight Teal, tokens in `app/globals.css`)
- `docs/ShifaCare-manual-tests.pdf` — 48-step manual test script
- `docs/ShifaCare-demo-questions.pdf` — demo questions by user + how the bot works (source: `docs/demo-questions.py`)
- `docs/ShifaCare-eval-prep.pdf` — evaluation prep: pitch, features, architecture, DB, AI, safety, tests, demo script, examiner Q&A (source: `docs/eval-prep.py`)
- `PROGRESS.md` — live build status

## Known limitations
- The clinic date is fixed (`CLINIC_TODAY`) for the demo. Times are Karachi local and there is no time-zone switching.
- Only 3 doctors. Each doctor sets one set of hours for their chosen weekdays; there are no holidays, leave, or variable slot lengths.
- No signup or password reset; only the demo accounts (as required).
- Reception and doctors can view but not edit appointments (doctors edit only their own hours). Changes happen through the patient chat.
- The assistant handles one request per message. If it can't tell which appointment or time is meant, it asks.
- It depends on the DeepSeek API. If that is down, the chat shows an error and nothing changes.
- Reception updates by polling every 10 s, not live push.
