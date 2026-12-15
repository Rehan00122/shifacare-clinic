# Database design

Postgres (Neon). Runnable DDL: **`scripts/schema.sql`** (same as §3 here, plus an idempotent migration block for databases created before a column was added — change both together).
Apply with `npm run db:setup` (creates tables + loads seed).

---

## 1. Entity–relationship diagram

```mermaid
erDiagram
  doctors ||--o{ doctor_schedules : "works on"
  doctors |o--o| users            : "has login (doctor role)"
  users   ||--o{ sessions         : "signs in with"
  users   ||--o{ appointments     : "patient books"
  doctors ||--o{ appointments     : "sees"
  appointments ||--o{ change_log  : "history of"
  users   ||--o{ change_log       : "changed by"
  users   ||--o{ proposals        : "patient is asked to confirm"
  appointments |o--o{ proposals   : "reschedule / cancel target"
  doctors |o--o{ proposals        : "book target"
  users   ||--o{ conversations    : "patient's chats"
  conversations ||--o{ chat_messages : "contains"
  proposals |o--o| chat_messages  : "shown as confirm card in"
  chat_messages ||--o{ offered_slots : "offers"
  doctors ||--o{ offered_slots    : "slot of"
```

## 2. Relationships

| Parent | Child | Cardinality | FK (child) | On delete | Notes |
|---|---|---|---|---|---|
| doctors | doctor_schedules | 1 : N | `doctor_id` | cascade | one row per working weekday |
| doctors | users | 1 : 0..1 | `users.doctor_id` (UNIQUE) | restrict | only users with role `doctor` |
| users | sessions | 1 : N | `user_id` | cascade | logout / user removal clears sessions |
| users (**patient**) | appointments | 1 : N | `(patient_id, patient_role)` → `users(id, role)` | restrict | role-safe: can't point at reception/doctor |
| doctors | appointments | 1 : N | `doctor_id` | restrict | |
| appointments | change_log | 1 : N | `appointment_id` | cascade | audit trail |
| users | change_log | 1 : N | `changed_by` | restrict | patient or reception who made the change |
| users (**patient**) | proposals | 1 : N | `(patient_id, patient_role)` | cascade | at most 1 PENDING per patient |
| appointments | proposals | 1 : N (optional) | `appointment_id` | cascade | set only for reschedule / cancel |
| doctors | proposals | 1 : N (optional) | `doctor_id` | restrict | set only for book |
| users (**patient**) | conversations | 1 : N | `(patient_id, patient_role)` | cascade | newest = the current chat (“New chat” adds a row) |
| conversations | chat_messages | 1 : N | `(conversation_id, patient_id)` → `conversations(id, patient_id)` | cascade | composite FK: a message can't sit in another patient's chat |
| users (**patient**) | chat_messages | 1 : N | `(patient_id, patient_role)` | cascade | |
| proposals | chat_messages | 1 : 0..1 | `proposal_id` (UNIQUE) | set null | the message that shows the card |
| chat_messages | offered_slots | 1 : N | `message_id` | cascade | alternative-slot chips |
| appointments | chat_messages | 1 : N (optional) | `offer_appointment_id` | restrict | which appointment an offer of new times would move (`offer_action = 'reschedule'`) |
| doctors | offered_slots | 1 : N | `doctor_id` | restrict | |

**Role-safe foreign keys.** `appointments`, `proposals` and `chat_messages` reference `users(id, role)` together with a column `patient_role` that is fixed to `'patient'` (default + check). The database itself therefore refuses an appointment or chat that belongs to a reception or doctor account. Inserts don't mention `patient_role`; the default fills it.

## 3. Schema

```sql
-- ── Reference data ────────────────────────────────────────────────────────────

create table if not exists doctors (
  id          int  primary key,                       -- fixed ids 1/2/3 (seed)
  name        text not null unique,
  speciality  text not null
);

-- Doctors edit their own rows from the doctor screen; Reset restores the PROJECT.md §3 hours.
create table if not exists doctor_schedules (
  doctor_id   int  not null references doctors(id) on delete cascade,
  weekday     int  not null check (weekday between 1 and 7),   -- ISO: 1=Mon … 7=Sun
  start_time  time not null,
  end_time    time not null,                          -- closing; last slot = end_time - 30 min
  primary key (doctor_id, weekday),
  check (end_time > start_time)
);

-- ── People & auth ─────────────────────────────────────────────────────────────

create table if not exists users (
  id            serial primary key,
  email         text not null unique check (email = lower(email)),
  password_hash text not null,
  name          text not null,
  role          text not null check (role in ('patient', 'reception', 'doctor')),
  doctor_id     int  unique references doctors(id),   -- 1:1 login for a doctor
  phone         text check (phone ~ '^03[0-9]{9}$'),  -- patient's contact mobile, normalized 03XXXXXXXXX; optional, offered after a booking
  unique (id, role),                                  -- target of the role-safe FKs below
  check ((role = 'doctor') = (doctor_id is not null))
);

create table if not exists sessions (
  token      text primary key,
  user_id    int  not null references users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ── Appointments ──────────────────────────────────────────────────────────────

create table if not exists appointments (
  id           serial primary key,
  doctor_id    int  not null references doctors(id),
  patient_id   int  not null,
  patient_role text not null default 'patient' check (patient_role = 'patient'),
  start        timestamp not null,                    -- Karachi local time
  status       text not null default 'BOOKED' check (status in ('BOOKED', 'CANCELLED')),
  reason       text,
  foreign key (patient_id, patient_role) references users(id, role),
  check (extract(minute from start) in (0, 30) and extract(second from start) = 0)
);

-- THE double-booking guard: one BOOKED row per doctor per start time.
create unique index if not exists one_booking_per_slot
  on appointments(doctor_id, start) where status = 'BOOKED';
create index if not exists appointments_patient_idx on appointments(patient_id);

create table if not exists change_log (
  id             serial primary key,
  appointment_id int  not null references appointments(id) on delete cascade,
  action         text not null check (action in ('BOOKED', 'RESCHEDULED', 'CANCELLED')),
  old_start      timestamp,                           -- snapshot: value before the change
  new_start      timestamp,                           -- snapshot: value after the change
  changed_by     int  not null references users(id),
  changed_at     timestamptz not null default now(),
  check (
    (action = 'BOOKED'      and old_start is null     and new_start is not null) or
    (action = 'RESCHEDULED' and old_start is not null and new_start is not null) or
    (action = 'CANCELLED'   and old_start is not null and new_start is null)
  )
);
create index if not exists change_log_appointment_idx on change_log(appointment_id);

-- ── Chat & confirmation ───────────────────────────────────────────────────────

create table if not exists proposals (
  id             serial primary key,
  patient_id     int  not null,
  patient_role   text not null default 'patient' check (patient_role = 'patient'),
  action         text not null check (action in ('book', 'reschedule', 'cancel')),
  appointment_id int  references appointments(id) on delete cascade,  -- reschedule / cancel
  doctor_id      int  references doctors(id),                          -- book only
  old_start      timestamp,      -- snapshot of the appointment's start when proposed
  new_start      timestamp,
  status         text not null default 'PENDING' check (status in ('PENDING', 'CONFIRMED', 'CANCELLED')),
  created_at     timestamptz not null default now(),
  foreign key (patient_id, patient_role) references users(id, role) on delete cascade,
  check (
    (action = 'book'       and appointment_id is null     and doctor_id is not null
                           and old_start is null          and new_start is not null) or
    (action = 'reschedule' and appointment_id is not null and doctor_id is null
                           and old_start is not null      and new_start is not null) or
    (action = 'cancel'     and appointment_id is not null and doctor_id is null
                           and old_start is not null      and new_start is null)
  ),
  check (extract(minute from new_start) in (0, 30))
);
-- At most one open proposal per patient: a new one replaces the old.
create unique index if not exists one_pending_per_patient
  on proposals(patient_id) where status = 'PENDING';

-- One row per chat thread. Any chat can be continued; the current one is the most recently opened.
create table if not exists conversations (
  id           serial primary key,
  patient_id   int  not null,
  patient_role text not null default 'patient' check (patient_role = 'patient'),
  created_at   timestamptz not null default now(),
  opened_at    timestamptz not null default now(),  -- current chat = most recently opened
  foreign key (patient_id, patient_role) references users(id, role) on delete cascade,
  unique (id, patient_id)
);

create table if not exists chat_messages (
  id           serial primary key,
  patient_id   int  not null,
  conversation_id int not null,
  patient_role text not null default 'patient' check (patient_role = 'patient'),
  sender       text not null check (sender in ('user', 'assistant')),
  kind         text not null default 'normal' check (kind in ('normal', 'success', 'error', 'emergency')),
  content      text not null,
  proposal_id  int  unique references proposals(id) on delete set null,  -- the confirm card shown
  offer_action text check (offer_action in ('book', 'reschedule')),      -- what this message's offered_slots are for
  offer_appointment_id int references appointments(id),                  -- reschedule target of the offer
  created_at   timestamptz not null default now(),
  foreign key (patient_id, patient_role) references users(id, role) on delete cascade,
  constraint chat_messages_conversation_fk foreign key (conversation_id, patient_id)
    references conversations(id, patient_id) on delete cascade,
  check (sender = 'assistant' or proposal_id is null),
  constraint chat_messages_offer_check check (
    (offer_action is null         and offer_appointment_id is null) or
    (offer_action = 'book'        and offer_appointment_id is null     and sender = 'assistant') or
    (offer_action = 'reschedule'  and offer_appointment_id is not null and sender = 'assistant')
  )
);
create index if not exists chat_messages_patient_idx on chat_messages(patient_id, id);

create table if not exists offered_slots (
  message_id int       not null references chat_messages(id) on delete cascade,
  doctor_id  int       not null references doctors(id),
  start      timestamp not null,
  primary key (message_id, doctor_id, start)
);
```

## 4. Normalization

| Form | How the schema meets it |
|---|---|
| **1NF** — atomic values, no repeating groups | No arrays or packed fields. A doctor's working days are rows in `doctor_schedules`, not an `int[]`. Offered slots are rows in `offered_slots`, not a JSON blob. |
| **2NF** — no partial dependency on a composite key | Composite keys: `doctor_schedules (doctor_id, weekday)` — `start_time`/`end_time` depend on both (hours are per doctor per day). `offered_slots` has no non-key columns. All other tables use a single-column key. |
| **3NF / BCNF** — no transitive dependency | Nothing derivable is stored: a user's role lives only in `users` (change_log stores `changed_by`, not a role string); a reschedule proposal stores `appointment_id`, not the doctor (doctor comes from the appointment); the confirm card is rebuilt from `proposals`, not copied into the chat message; doctor names live only in `doctors`. Every determinant is a candidate key. |

**Deliberate snapshot columns (not redundancy).** These record a value *at a moment in time*, so they can't be derived later:
- `change_log.old_start` / `new_start` — history must survive future changes to the appointment.
- `proposals.old_start` — what the patient was shown ("from Thu 17 Dec 11:00"). On confirm, the update requires `appointments.start = proposals.old_start`, so a proposal made stale by another change is rejected instead of silently applied.

**Offers are server-side facts.** When the assistant offers alternative slots, the message stores *what they are for* (`offer_action`, and for a reschedule `offer_appointment_id`) and each slot is a row in `offered_slots`. Clicking a chip sends only `(messageId, start)`; the server checks that this exact slot was offered in **that patient's** message and rebuilds the request from the DB — the browser can't inject a different doctor, appointment or action.

**Status vs. rows.** Cancelling sets `status = 'CANCELLED'` rather than deleting, so history and reception's view stay complete. The partial unique index ignores cancelled rows, so a cancelled slot becomes free again.

## 5. Who enforces which rule

| Rule | Database | Backend (`lib/clinic.ts`, `lib/booking.ts`) |
|---|---|---|
| No double booking | ✅ `one_booking_per_slot` (race-proof) | ✅ checks first for a friendly message + alternatives |
| 30-minute grid | ✅ check on `appointments.start`, `proposals.new_start` | ✅ |
| Working day / hours / not in past | — (needs clinic date + schedule) | ✅ `validateSlot()` |
| Appointment belongs to a patient account | ✅ role-safe FK | ✅ session user only |
| Patient only sees own data | — | ✅ every query filters by session user id |
| Nothing changes before Confirm | ✅ proposal shape checks; one pending per patient | ✅ only `/api/chat/confirm` writes appointments |
| Stale proposal not applied | ✅ via `old_start` match in the update | ✅ |
| Doctor login ⇔ doctor link | ✅ check + unique `doctor_id` | — |
| Emails lowercase | ✅ check | ✅ lowercase on login |

**Schedule source of truth.** `doctor_schedules`. Doctors edit their own rows from the doctor screen (`/api/doctor/hours`); `loadHours()` copies them into `DOCTORS` at the start of every API request, so the pure rules in `lib/clinic.ts` use them. `DEFAULT_HOURS` (the PROJECT.md §3 hours) are written back by `seed()` on every Reset.

## 6. Time rule

All clinic times are **Karachi local**, stored as `timestamp` (no time zone). Never let JS `Date` hold them:
- read: `to_char(start, 'YYYY-MM-DD"T"HH24:MI') as start`
- write: `${'2026-12-18 11:00'}::timestamp` (or `` `${date} ${time}` ``)
- `created_at` / `changed_at` / sessions use `timestamptz` (real instants, not clinic slots).

## 7. Query cookbook

```sql
-- My appointments (patient)
select a.id, a.doctor_id as "doctorId", d.name as "doctorName", d.speciality,
       to_char(a.start, 'YYYY-MM-DD"T"HH24:MI') as start, a.status, a.reason
from appointments a join doctors d on d.id = a.doctor_id
where a.patient_id = ${me} order by a.start;

-- Is the slot taken? (ignore the appointment being moved)
select 1 from appointments
where doctor_id = ${doctorId} and start = ${slot}::timestamp and status = 'BOOKED'
  and id is distinct from ${ignoreId};

-- Booked starts for one doctor over a date range (free-slot / alternatives search)
select to_char(start, 'YYYY-MM-DD"T"HH24:MI') as start from appointments
where doctor_id = ${doctorId} and status = 'BOOKED'
  and start >= ${from}::timestamp and start < ${to}::timestamp;

-- Reception list with full history (filters optional)
select a.id, u.name as "patientName", u.phone as "patientPhone", d.name as "doctorName", d.speciality,
       to_char(a.start, 'YYYY-MM-DD"T"HH24:MI') as start, a.status, a.reason,
       coalesce(h.history, '[]') as history
from appointments a
join users u on u.id = a.patient_id
join doctors d on d.id = a.doctor_id
left join lateral (
  select json_agg(json_build_object(
           'action', c.action,
           'oldStart', to_char(c.old_start, 'YYYY-MM-DD"T"HH24:MI'),
           'newStart', to_char(c.new_start, 'YYYY-MM-DD"T"HH24:MI'),
           'by', cu.role) order by c.changed_at) as history
  from change_log c join users cu on cu.id = c.changed_by
  where c.appointment_id = a.id
) h on true
where (${doctorId}::int is null or a.doctor_id = ${doctorId})
  and (${date}::date is null or a.start::date = ${date}::date)
order by a.start;

-- Create a proposal (replace any open one) — in one transaction
update proposals set status = 'CANCELLED' where patient_id = ${me} and status = 'PENDING';
insert into proposals (patient_id, action, appointment_id, doctor_id, old_start, new_start)
values (...) returning id;

-- Confirm a RESCHEDULE — in one transaction; 0 rows ⇒ stale/foreign/not pending; error 23505 ⇒ slot just taken
update appointments a set start = p.new_start
from proposals p
where p.id = ${proposalId} and p.patient_id = ${me} and p.status = 'PENDING' and p.action = 'reschedule'
  and a.id = p.appointment_id and a.status = 'BOOKED' and a.start = p.old_start
returning a.id;
insert into change_log (appointment_id, action, old_start, new_start, changed_by)
select appointment_id, 'RESCHEDULED', old_start, new_start, ${me} from proposals where id = ${proposalId};
update proposals set status = 'CONFIRMED' where id = ${proposalId};

-- Confirm a BOOK
insert into appointments (doctor_id, patient_id, start)
select doctor_id, patient_id, new_start from proposals
where id = ${proposalId} and patient_id = ${me} and status = 'PENDING' and action = 'book'
returning id;   -- then change_log 'BOOKED' (old_start null) + proposal CONFIRMED

-- Confirm a CANCEL
update appointments a set status = 'CANCELLED'
from proposals p
where p.id = ${proposalId} and p.patient_id = ${me} and p.status = 'PENDING' and p.action = 'cancel'
  and a.id = p.appointment_id and a.status = 'BOOKED' and a.start = p.old_start
returning a.id;  -- then change_log 'CANCELLED' (new_start null) + proposal CONFIRMED

-- Chat history with confirm card and offered slots
select m.id, m.sender as role, m.kind, m.content, m.offer_action as "offerAction",
       case when p.id is null then null else json_build_object(
         'proposalId', p.id, 'action', p.action, 'status', p.status,
         'doctorName', coalesce(pd.name, ad.name),
         'oldStart', to_char(p.old_start, 'YYYY-MM-DD"T"HH24:MI'),
         'newStart', to_char(p.new_start, 'YYYY-MM-DD"T"HH24:MI')) end as card,
       (select json_agg(json_build_object('doctorId', s.doctor_id,
                 'start', to_char(s.start, 'YYYY-MM-DD"T"HH24:MI')) order by s.start)
        from offered_slots s where s.message_id = m.id) as alternatives
from chat_messages m
left join proposals p on p.id = m.proposal_id
left join doctors pd on pd.id = p.doctor_id
left join appointments pa on pa.id = p.appointment_id
left join doctors ad on ad.id = pa.doctor_id
where m.patient_id = ${me} and m.conversation_id = ${chat}  -- current chat = latest conversations.opened_at
order by m.id;
```

## 8. Seed / reset (`lib/seed.ts`)

One idempotent function in a single transaction — used by `npm run db:setup` **and** the reception **Reset demo data** button:
1. Upsert `doctors` (ids 1/2/3); replace `doctor_schedules` from `DOCTORS` in `lib/clinic.ts`.
2. Upsert the 8 demo `users` by email → ids stay stable, so **logged-in sessions survive a reset**. `phone` is set back to null (the seed has no phones; the bot offers again after the next booking).
3. Delete in child-first order: `offered_slots` → `chat_messages` → `conversations` → `proposals` → `change_log` → `appointments`.
4. Insert the 3 seed appointments (Bilal–Nadia Thu 17 Dec 11:00, Usama–Kashif Wed 16 Dec 16:00, Rabia–Amna Thu 17 Dec 11:00 "For her child").

`sessions` is never cleared by reset.
