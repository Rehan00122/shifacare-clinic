// Assert-based checks for lib/clinic.ts. Run: npm run selftest. Extend as rules are added.
import assert from "node:assert/strict"
import {
  addDays, checkRules, CLINIC_DATE_LABEL, CLINIC_TODAY, formatFull, formatShort, freeTimesOn, isDate, isTime,
  rankAlternatives, weekday,
} from "@/lib/clinic"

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

// Slot rules
const code = (r: ReturnType<typeof checkRules>) => (r.ok ? "ok" : r.code)
assert.equal(code(checkRules(1, "2026-12-18", "11:00")), "ok")
assert.equal(code(checkRules(1, "2026-12-19", "11:00")), "closed") // Saturday
assert.equal(code(checkRules(2, "2026-12-15", "16:00")), "not_working") // dentist on Tuesday
assert.equal(code(checkRules(1, "2026-12-18", "11:15")), "off_grid")
assert.equal(code(checkRules(1, "2026-12-18", "12:30")), "ok") // last slot
assert.equal(code(checkRules(1, "2026-12-18", "13:00")), "outside_hours")
assert.equal(code(checkRules(1, "2026-12-18", "09:30")), "outside_hours")
assert.equal(code(checkRules(1, "2026-12-15", "10:00")), "ok") // today, after 09:00
assert.equal(code(checkRules(1, "2026-12-14", "10:00")), "past")
assert.equal(code(checkRules(3, "2026-12-17", "13:30")), "ok")
const dentistTue = checkRules(2, "2026-12-15", "16:00")
assert.ok(!dentistTue.ok && dentistTue.reason.includes("Monday, Wednesday and Friday"))
assert.ok(isDate("2026-12-18") && !isDate("2026-02-30") && !isDate("18-12-2026"))
assert.ok(isTime("16:00") && !isTime("4") && !isTime("24:00"))

// Alternatives (the judge's cases)
const starts = (a: { start: string }[]) => a.map((s) => s.start)
assert.deepEqual(starts(rankAlternatives(1, "2026-12-18", "11:00", new Set(["2026-12-18T11:00"]))), [
  "2026-12-18T10:30", "2026-12-18T11:30", "2026-12-21T10:30", "2026-12-21T11:00",
]) // taken → same day either side, then next working day
assert.deepEqual(starts(rankAlternatives(1, "2026-12-19", "11:00", new Set())), [
  "2026-12-21T10:30", "2026-12-21T11:00", "2026-12-22T10:30", "2026-12-22T11:00",
]) // Saturday → next working days
assert.deepEqual(starts(rankAlternatives(2, "2026-12-15", "16:00", new Set(["2026-12-16T16:00"]))), [
  "2026-12-16T15:30", "2026-12-16T16:30", "2026-12-18T15:30", "2026-12-18T16:00",
]) // dentist Tuesday → Wed / Fri, skipping Usama's booked 16:00
assert.equal(freeTimesOn(3, "2026-12-16", new Set()).length, 0) // Dr. Amna doesn't work Wednesdays

console.log("clinic selftest: all passed")
