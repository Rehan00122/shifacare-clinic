// Lays each voice line at its scene start (+LEAD), normalizes to -16 LUFS, muxes with out/visual.mp4 → out/ShifaCare-demo.mp4
import { execFileSync } from "node:child_process"
import fs from "node:fs"

const FPS = 30, LEAD = 12
const durs = JSON.parse(fs.readFileSync("public/voice/durs.json", "utf8"))
const MIN = { intro: 7.5, phone: 5, outro: 9 }
let from = 0
const starts = Object.keys(durs).map((id) => {
  const s = { id, at: (from + LEAD) / FPS }
  from += Math.round(Math.max(MIN[id] ?? 0, durs[id] + 1.0) * FPS) + LEAD
  return s
})
const inputs = starts.flatMap((s) => ["-i", `public/voice/${s.id}.mp3`])
const delays = starts.map((s, i) => `[${i + 1}:a]adelay=${Math.round(s.at * 1000)}:all=1[a${i}]`).join(";")
const amix = `${starts.map((_, i) => `[a${i}]`).join("")}amix=inputs=${starts.length}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=7[aout]`
execFileSync("ffmpeg", ["-y", "-v", "error", "-i", "out/visual.mp4", ...inputs, "-filter_complex", `${delays};${amix}`,
  "-map", "0:v", "-map", "[aout]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "out/ShifaCare-demo.mp4"], { stdio: "inherit" })
console.log("wrote out/ShifaCare-demo.mp4")
