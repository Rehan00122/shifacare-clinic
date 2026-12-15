import bcrypt from "bcryptjs"
import { applyHours, DEFAULT_HOURS, DOCTORS } from "@/lib/clinic"
import { sql } from "@/lib/db"

const DEMO_PASSWORD = "Demo123!"

// Exact demo logins from the challenge pack. Do not change spelling.
const USERS = [
  { email: "reception@shifacare.example", name: "Reception", role: "reception", doctorId: null },
  { email: "bilal@shifacare.example", name: "Bilal Hassan", role: "patient", doctorId: null },
  { email: "usama@shifacare.example", name: "Usama Tariq", role: "patient", doctorId: null },
  { email: "rabia@shifacare.example", name: "Rabia Anwar", role: "patient", doctorId: null },
  { email: "hira@shifacare.example", name: "Hira Siddiqui", role: "patient", doctorId: null },
  { email: "nadia@shifacare.example", name: "Dr. Nadia Rehman", role: "doctor", doctorId: 1 },
  { email: "kashif@shifacare.example", name: "Dr. Kashif Mir", role: "doctor", doctorId: 2 },
  { email: "amna@shifacare.example", name: "Dr. Amna Farooq", role: "doctor", doctorId: 3 },
] as const

const APPOINTMENTS = [
  { email: "bilal@shifacare.example", doctorId: 1, start: "2026-12-17 11:00", reason: null },
  { email: "usama@shifacare.example", doctorId: 2, start: "2026-12-16 16:00", reason: null },
  { email: "rabia@shifacare.example", doctorId: 3, start: "2026-12-17 11:00", reason: "For her child" },
]

/**
 * Restores exactly the seed data (DB.md §8). Used by scripts/setup.ts and the reception "Reset demo data" button.
 * Users are upserted by email so their ids (and logged-in sessions) survive a reset.
 */
export async function seed() {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10)

  // Batched multi-row statements: one round trip each, so Reset is fast even far from the DB region.
  const doctors = DOCTORS.map((d) => ({ id: d.id, name: d.name, speciality: d.speciality }))
  // Reset restores the original hours even if a doctor changed theirs.
  const schedules = DEFAULT_HOURS.flatMap((d) =>
    d.workDays.map((weekday) => ({ doctor_id: d.id, weekday, start_time: d.start, end_time: d.end })),
  )
  applyHours(DEFAULT_HOURS)
  const users = USERS.map((u) => ({ email: u.email, password_hash: hash, name: u.name, role: u.role, doctor_id: u.doctorId }))

  await sql.begin(async (tx) => {
    await tx`
      insert into doctors ${tx(doctors)}
      on conflict (id) do update set name = excluded.name, speciality = excluded.speciality`
    await tx`delete from doctor_schedules`
    await tx`insert into doctor_schedules ${tx(schedules)}`
    await tx`
      insert into users ${tx(users)}
      on conflict (email) do update set password_hash = excluded.password_hash, name = excluded.name,
        role = excluded.role, doctor_id = excluded.doctor_id, phone = null`

    // Child-first so no foreign key blocks the delete; one simple-protocol round trip.
    await tx.unsafe(
      "delete from offered_slots; delete from chat_messages; delete from conversations; delete from proposals; delete from change_log; delete from appointments",
    )

    await tx`
      insert into appointments (doctor_id, patient_id, start, reason)
      select v.doctor_id::int, u.id, v.start::timestamp, v.reason
      from (values ${tx(APPOINTMENTS.map((a) => [a.doctorId, a.email, a.start, a.reason]))}) as v(doctor_id, email, start, reason)
      join users u on u.email = v.email`
  })
}
