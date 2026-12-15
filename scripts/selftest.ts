// Assert-based checks for lib/clinic.ts. Run: npm run selftest. Extend as rules are added.
import assert from "node:assert/strict"
import { addDays, CLINIC_DATE_LABEL, CLINIC_TODAY, formatFull, formatShort, weekday } from "@/lib/clinic"

assert.equal(CLINIC_TODAY, "2026-12-15")
assert.equal(CLINIC_DATE_LABEL, "Tue 15 Dec 2026")
assert.equal(weekday("2026-12-15"), 2) // Tuesday
assert.equal(weekday("2026-12-19"), 6) // Saturday
assert.equal(weekday("2026-12-20"), 7) // Sunday (ISO, matches doctor_schedules.weekday)
assert.equal(addDays(CLINIC_TODAY, 1), "2026-12-16") // kal
assert.equal(addDays(CLINIC_TODAY, 2), "2026-12-17") // parson
assert.equal(addDays("2026-12-31", 1), "2027-01-01")
assert.equal(formatFull("2026-12-18T11:00"), "Friday 18 December 2026 at 11:00")
assert.equal(formatShort("2026-12-17T11:00"), "Thu 17 Dec 11:00")

console.log("clinic selftest: all passed")
