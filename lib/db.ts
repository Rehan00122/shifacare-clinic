import postgres from "postgres"

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set")

// prepare:false so it works through Neon's pooled (pgbouncer) connection string.
// Read clinic times with to_char(start, 'YYYY-MM-DD"T"HH24:MI') — never let postgres.js turn them into JS Dates.
export const sql = postgres(process.env.DATABASE_URL, { prepare: false })
