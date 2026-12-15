import bcrypt from "bcryptjs"
import { DOCTORS } from "@/lib/clinic"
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

  await sql.begin(async (tx) => {
    for (const d of DOCTORS) {
      await tx`
        insert into doctors (id, name, speciality) values (${d.id}, ${d.name}, ${d.speciality})
        on conflict (id) do update set name = excluded.name, speciality = excluded.speciality`
      await tx`delete from doctor_schedules where doctor_id = ${d.id}`
      for (const day of d.workDays) {
        await tx`
          insert into doctor_schedules (doctor_id, weekday, start_time, end_time)
          values (${d.id}, ${day}, ${d.start}, ${d.end})`
      }
    }

    for (const u of USERS) {
      await tx`
        insert into users (email, password_hash, name, role, doctor_id)
        values (${u.email}, ${hash}, ${u.name}, ${u.role}, ${u.doctorId})
        on conflict (email) do update set password_hash = excluded.password_hash, name = excluded.name,
          role = excluded.role, doctor_id = excluded.doctor_id`
    }

    // Child-first so no foreign key blocks the delete.
    await tx`delete from offered_slots`
    await tx`delete from chat_messages`
    await tx`delete from proposals`
    await tx`delete from change_log`
    await tx`delete from appointments`

    for (const a of APPOINTMENTS) {
      await tx`
        insert into appointments (doctor_id, patient_id, start, reason)
        select ${a.doctorId}, id, ${a.start}::timestamp, ${a.reason}
        from users where email = ${a.email}`
    }
  })
}
