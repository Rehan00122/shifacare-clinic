// Creates tables and loads the seed data. Run: npm run db:setup
import { readFileSync } from "node:fs"
import path from "node:path"
import { sql } from "@/lib/db"
import { seed } from "@/lib/seed"

async function main() {
  await sql.unsafe(readFileSync(path.join(__dirname, "schema.sql"), "utf8"))
  await seed()

  const rows = await sql`
    select u.name as patient, d.name as doctor, to_char(a.start, 'YYYY-MM-DD"T"HH24:MI') as start, a.status
    from appointments a join users u on u.id = a.patient_id join doctors d on d.id = a.doctor_id
    order by a.start`
  console.table(rows)
  const [{ count }] = await sql`select count(*)::int as count from users`
  console.log(`users: ${count} (expected 8)`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => sql.end())
