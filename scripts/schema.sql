-- Runnable copy of the schema documented in DB.md. Change both together.
-- Idempotent (create ... if not exists). To rebuild from scratch, in Neon's SQL editor:
--   drop schema public cascade; create schema public;   then: npm run db:setup

-- ── Reference data ────────────────────────────────────────────────────────────

create table if not exists doctors (
  id          int  primary key,                       -- fixed ids 1/2/3 (seed)
  name        text not null unique,
  speciality  text not null
);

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
  phone         text check (phone ~ '^03[0-9]{9}$'),  -- patient's contact mobile, normalized 03XXXXXXXXX; asked by the bot before a booking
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
  unique (id, patient_id)  -- lets chat_messages prove its conversation belongs to the same patient
);
create index if not exists conversations_patient_idx on conversations(patient_id, id);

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

-- Migration: patient contact phone (idempotent; no-op on a fresh DB).
alter table users add column if not exists phone text check (phone ~ '^03[0-9]{9}$');

-- Migration for databases created before the offer columns existed (idempotent; no-op on a fresh DB).
alter table chat_messages add column if not exists offer_action text check (offer_action in ('book', 'reschedule'));
alter table chat_messages add column if not exists offer_appointment_id int references appointments(id);
do $$ begin
  alter table chat_messages add constraint chat_messages_offer_check check (
    (offer_action is null         and offer_appointment_id is null) or
    (offer_action = 'book'        and offer_appointment_id is null     and sender = 'assistant') or
    (offer_action = 'reschedule'  and offer_appointment_id is not null and sender = 'assistant')
  );
exception when duplicate_object then null;
end $$;

-- Migration: conversations (idempotent). Existing messages go into one conversation per patient.
alter table chat_messages add column if not exists conversation_id int;
alter table conversations add column if not exists opened_at timestamptz not null default now();
insert into conversations (patient_id)
  select distinct patient_id from chat_messages where conversation_id is null;
update chat_messages m set conversation_id = (select max(c.id) from conversations c where c.patient_id = m.patient_id)
  where conversation_id is null;
alter table chat_messages alter column conversation_id set not null;
do $$ begin
  alter table chat_messages add constraint chat_messages_conversation_fk foreign key (conversation_id, patient_id)
    references conversations(id, patient_id) on delete cascade;
exception when duplicate_object then null;
end $$;
create index if not exists chat_messages_conversation_idx on chat_messages(conversation_id, id);

create table if not exists offered_slots (
  message_id int       not null references chat_messages(id) on delete cascade,
  doctor_id  int       not null references doctors(id),
  start      timestamp not null,
  primary key (message_id, doctor_id, start)
);
