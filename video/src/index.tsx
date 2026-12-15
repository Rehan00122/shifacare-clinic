import React from "react"
import { AbsoluteFill, Composition, Easing, Img, interpolate, registerRoot, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion"
import durs from "../public/voice/durs.json"
import targets from "../public/shots/targets.json"
import lines from "../lines.json"

// Midnight Teal (same tokens as app/globals.css)
const NAVY = "#0b1f33", DEEP = "#061423", TEAL = "#0e7490", CYAN = "#38bdf8", MUTED = "#9fb6cc"
const FPS = 30
const ease = Easing.bezier(0.22, 1, 0.36, 1)
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const

type Meta = { id: string; title?: string; chip?: string; fx?: number; fy?: number; min?: number }
const META: Meta[] = [
  { id: "intro", min: 7.5 },
  { id: "01_login", title: "Sign in", chip: "Access" },
  { id: "02_demo", title: "Demo accounts", chip: "Access" },
  { id: "03_dashboard", title: "Patient dashboard", chip: "Patient" },
  { id: "04_typed", title: "Ask in plain language", chip: "AI Assistant", fx: 0.6, fy: 0.9 },
  { id: "05_checking", title: "AI → intent, code → checks", chip: "AI Assistant", fx: 0.35, fy: 0.2 },
  { id: "06_card", title: "Nothing changes until Confirm", chip: "Reschedule", fx: 0.35, fy: 0.25 },
  { id: "07_done", title: "Confirmed and updated", chip: "Reschedule", fx: 0.5, fy: 0.25 },
  { id: "08_details", title: "Appointment details & history", chip: "Patient" },
  { id: "09_taken", title: "Double booking blocked", chip: "Safety", fx: 0.45, fy: 0.2 },
  { id: "10_chip_card", title: "Pick a free time", chip: "Booking", fx: 0.35, fy: 0.35 },
  { id: "11_hira_done", title: "Booked", chip: "Booking", fx: 0.4, fy: 0.4 },
  { id: "12_emergency", title: "Emergency → call 1122", chip: "Safety", fx: 0.4, fy: 0.5 },
  { id: "13_newchat", title: "Saved chats", chip: "AI Assistant", fx: 0.75, fy: 0.15 },
  { id: "14_reception", title: "Reception: every booking", chip: "Reception", fx: 0.55, fy: 0.7 },
  { id: "15_doctor", title: "Doctor: own schedule", chip: "Doctor" },
  { id: "phone", min: 5 },
  { id: "outro", min: 9 },
]
const LEAD = 12 // frames before the voice starts in each scene
const scenes = (() => {
  let from = 0
  return META.map((m) => {
    const audio = (durs as Record<string, number>)[m.id]
    const dur = Math.round(Math.max(m.min ?? 0, audio + 1.0) * FPS) + LEAD
    const s = { ...m, from, dur, audio, text: (lines as { id: string; text: string }[]).find((l) => l.id === m.id)!.text }
    from += dur
    return s
  })
})()
const TOTAL = scenes.at(-1)!.from + scenes.at(-1)!.dur
const screens = scenes.filter((s) => s.title)
const winStart = screens[0].from, winEnd = screens.at(-1)!.from + screens.at(-1)!.dur
const T = targets as Record<string, { x: number; y: number }>

// Mac window geometry (shots are 1440x810 CSS px at 2x)
const W = 1380, CH = Math.round((W * 810) / 1440), BAR = 46
const WX = (1920 - W) / 2, WY = 150
const K = W / 1440

const Background: React.FC = () => {
  const f = useCurrentFrame()
  const a = Math.sin(f / 150) * 8, b = Math.cos(f / 190) * 8
  return (
    <AbsoluteFill style={{ background: `radial-gradient(1100px 760px at ${18 + a}% ${12 + b}%, rgba(14,116,144,0.55), transparent 60%), radial-gradient(900px 700px at ${88 - a}% ${92 - b}%, rgba(56,189,248,0.22), transparent 60%), linear-gradient(160deg, #10304d 0%, ${NAVY} 45%, ${DEEP} 100%)` }}>
      <AbsoluteFill style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)", backgroundSize: "56px 56px", maskImage: "radial-gradient(ellipse at center, black 30%, transparent 80%)" }} />
    </AbsoluteFill>
  )
}

const Mark: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ width: size, height: size, borderRadius: size, background: `linear-gradient(135deg, ${TEAL}, ${NAVY})`, boxShadow: `0 0 0 ${size / 28}px rgba(255,255,255,0.15), 0 20px 60px rgba(56,189,248,0.35)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
    <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 2v2M5 2v2M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1" /><path d="M8 15a6 6 0 0 0 12 0v-3" /><circle cx="20" cy="10" r="2" />
    </svg>
  </div>
)

const fade = (local: number, dur: number, inF = 14, outF = 14) =>
  Math.min(interpolate(local, [0, inF], [0, 1], { ...clamp, easing: ease }), interpolate(local, [dur - outF, dur], [1, 0], clamp))

const Intro: React.FC = () => {
  const f = useCurrentFrame(), { fps } = useVideoConfig()
  const s = scenes[0]
  if (f > s.dur) return null
  const pop = spring({ frame: f - 4, fps, config: { damping: 14 } })
  const a = (d: number) => interpolate(f, [d, d + 20], [0, 1], { ...clamp, easing: ease })
  const out = interpolate(f, [s.dur - 18, s.dur], [1, 0], clamp)
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: out, transform: `scale(${1 + (1 - out) * 0.05})` }}>
      <div style={{ transform: `scale(${pop})` }}><Mark size={150} /></div>
      <div style={{ marginTop: 36, fontSize: 112, fontWeight: 800, color: "white", letterSpacing: -3, opacity: a(10), transform: `translateY(${(1 - a(10)) * 24}px)` }}>ShifaCare</div>
      <div style={{ marginTop: 6, fontSize: 52, fontWeight: 700, color: "white", opacity: a(24), transform: `translateY(${(1 - a(24)) * 18}px)` }}>
        Book your visit <span style={{ color: CYAN }}>by just asking.</span>
      </div>
      <div style={{ marginTop: 34, padding: "12px 28px", borderRadius: 999, border: `1.5px solid rgba(56,189,248,0.5)`, background: "rgba(56,189,248,0.1)", color: CYAN, fontSize: 24, fontWeight: 600, letterSpacing: 4, textTransform: "uppercase", opacity: a(40) }}>
        AI Clinic Booking Assistant · Team IDK
      </div>
    </AbsoluteFill>
  )
}

const Header: React.FC = () => {
  const f = useCurrentFrame()
  const idx = screens.findIndex((s) => f >= s.from && f < s.from + s.dur)
  if (idx < 0) return null
  const sc = screens[idx], local = f - sc.from
  const p = interpolate(local, [0, 16], [0, 1], { ...clamp, easing: ease })
  const out = idx === screens.length - 1 ? interpolate(f, [winEnd - 14, winEnd], [1, 0], clamp) : 1
  return (
    <div style={{ position: "absolute", left: WX + 4, top: 56, width: W - 8, display: "flex", alignItems: "center", opacity: out }}>
      <div style={{ padding: "7px 18px", borderRadius: 999, background: "rgba(56,189,248,0.14)", border: `1.5px solid ${CYAN}`, color: CYAN, fontSize: 19, fontWeight: 700, letterSpacing: 1.6, textTransform: "uppercase", opacity: p, transform: `translateX(${(1 - p) * -20}px)` }}>{sc.chip}</div>
      <div style={{ marginLeft: 20, fontSize: 42, fontWeight: 700, color: "white", letterSpacing: -0.5, opacity: p, transform: `translateY(${(1 - p) * 12}px)` }}>{sc.title}</div>
      <div style={{ flex: 1 }} />
      <div style={{ fontSize: 21, fontWeight: 600, color: MUTED, letterSpacing: 1 }}>
        <span style={{ color: "white" }}>{String(idx + 1).padStart(2, "0")}</span> / {String(screens.length).padStart(2, "0")}
      </div>
    </div>
  )
}

const Cursor: React.FC<{ x: number; y: number; click: number }> = ({ x, y, click }) => (
  <div style={{ position: "absolute", left: x, top: y, pointerEvents: "none" }}>
    {click > 0 && click < 1 && (
      <div style={{ position: "absolute", left: -28, top: -28, width: 56, height: 56, borderRadius: 99, border: `3px solid ${CYAN}`, opacity: 1 - click, transform: `scale(${0.4 + click * 1.2})` }} />
    )}
    <svg width="30" height="38" viewBox="0 0 30 38" style={{ position: "absolute", left: -3, top: -2, filter: "drop-shadow(0 3px 5px rgba(0,0,0,0.35))", transform: `scale(${click > 0 && click < 0.35 ? 0.88 : 1})` }}>
      <path d="M3 2 L3 30 L10 23.5 L14.5 34 L19 32 L14.6 21.8 L24 21.8 Z" fill="black" stroke="white" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  </div>
)

const MacWindow: React.FC = () => {
  const f = useCurrentFrame(), { fps } = useVideoConfig()
  if (f < winStart - 20 || f > winEnd + 20) return null
  const enter = spring({ frame: f - (winStart - 8), fps, config: { damping: 18, mass: 0.9 } })
  const exit = interpolate(f, [winEnd - 16, winEnd + 4], [0, 1], { ...clamp, easing: ease })
  const op = Math.min(interpolate(f, [winStart - 8, winStart + 8], [0, 1], clamp), 1 - exit)
  const prog = interpolate(f, [winStart, winEnd], [0, 1], clamp)

  // Cursor: glides to this scene's click target, clicks near the end.
  const idx = screens.findIndex((s) => f >= s.from && f < s.from + s.dur)
  let cursor: React.ReactNode = null
  if (idx >= 0) {
    const sc = screens[idx], t = T[sc.id], local = f - sc.from
    const prev = screens.slice(0, idx).reverse().find((s) => T[s.id])
    if (t) {
      const from = prev ? T[prev.id] : { x: 1100, y: 700 }
      const m = interpolate(local, [sc.dur * 0.42, sc.dur * 0.78], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) })
      const click = interpolate(local, [sc.dur * 0.8, sc.dur * 0.8 + 16], [0, 1], clamp)
      cursor = <Cursor x={(from.x + (t.x - from.x) * m) * K} y={(from.y + (t.y - from.y) * m) * K} click={click} />
    }
  }

  return (
    <div style={{ position: "absolute", left: WX, top: WY, width: W, height: BAR + CH, opacity: op, transform: `translateY(${(1 - enter) * 70 - exit * 30}px) scale(${(0.95 + 0.05 * enter) * (1 - exit * 0.05)})`, borderRadius: 14, overflow: "hidden", boxShadow: "0 50px 120px rgba(0,0,0,0.55), 0 12px 30px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.14)", background: "#fff" }}>
      <div style={{ height: BAR, background: "linear-gradient(180deg,#F3F3F5,#E4E4E8)", borderBottom: "1px solid #CFCFD4", display: "flex", alignItems: "center", position: "relative" }}>
        <div style={{ display: "flex", gap: 9, marginLeft: 20 }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <div key={c} style={{ width: 14, height: 14, borderRadius: 99, background: c, boxShadow: "inset 0 0 0 0.5px rgba(0,0,0,0.25)" }} />)}
        </div>
        <div style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", width: 520, height: 30, borderRadius: 8, background: "rgba(255,255,255,0.92)", boxShadow: "0 0 0 1px rgba(0,0,0,0.08)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 16, color: "#3A3A3F", fontWeight: 500 }}>
          <svg width="12" height="14" viewBox="0 0 13 15"><rect x="1" y="6" width="11" height="8.5" rx="2" fill="#6B6B70" /><path d="M3.5 6V4.2a3 3 0 016 0V6" stroke="#6B6B70" strokeWidth="1.6" fill="none" /></svg>
          shifacare-clinic-nine.vercel.app
        </div>
      </div>
      <div style={{ position: "relative", width: W, height: CH, overflow: "hidden" }}>
        {screens.map((s, i) => {
          const local = f - s.from
          if (local < -12 || local > s.dur + 12) return null
          const fx = s.fx ?? (T[s.id] ? T[s.id].x / 1440 : 0.5), fy = s.fy ?? (T[s.id] ? T[s.id].y / 810 : 0.4)
          const z = interpolate(local, [0, s.dur + 12], [1, 1.06], clamp)
          return (
            <div key={s.id} style={{ position: "absolute", inset: 0, opacity: i === 0 ? 1 : interpolate(local, [0, 12], [0, 1], { ...clamp, easing: ease }), transform: `scale(${z})`, transformOrigin: `${fx * 100}% ${fy * 100}%` }}>
              <Img src={staticFile(`shots/${s.id}.jpg`)} style={{ width: W, height: CH }} />
              {f >= s.from && f < s.from + s.dur && cursor}
            </div>
          )
        })}
        <div style={{ position: "absolute", left: 0, bottom: 0, height: 4, width: `${prog * 100}%`, background: `linear-gradient(90deg, ${TEAL}, ${CYAN})` }} />
      </div>
    </div>
  )
}

const Captions: React.FC = () => {
  const f = useCurrentFrame()
  const s = scenes.find((x) => f >= x.from && f < x.from + x.dur)
  if (!s || s.id === "intro" || s.id === "outro") return null
  const local = f - s.from
  const op = fade(local - LEAD, s.dur - LEAD, 10, 10)
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 26, display: "flex", justifyContent: "center", opacity: op }}>
      <div style={{ maxWidth: 1500, padding: "10px 26px", borderRadius: 14, background: "rgba(6,20,35,0.72)", border: "1px solid rgba(255,255,255,0.1)", color: "white", fontSize: 27, fontWeight: 500, textAlign: "center", lineHeight: 1.35 }}>{s.text}</div>
    </div>
  )
}

const Phone: React.FC<{ src: string; delay: number; x: number }> = ({ src, delay, x }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig()
  const s = scenes.find((q) => q.id === "phone")!
  const local = f - s.from
  const e = spring({ frame: local - delay, fps, config: { damping: 16 } })
  const out = interpolate(local, [s.dur - 14, s.dur], [1, 0], clamp)
  const h = 760, w = Math.round((h * 390) / 844)
  return (
    <div style={{ position: "absolute", left: x - w / 2 - 14, top: 140, opacity: Math.min(e, out), transform: `translateY(${(1 - e) * 80}px) rotate(${(1 - e) * (x < 960 ? -4 : 4)}deg)` }}>
      <div style={{ padding: 14, borderRadius: 64, background: "linear-gradient(145deg,#2a3441,#0d1117)", boxShadow: "0 50px 100px rgba(0,0,0,0.55), inset 0 0 0 2px rgba(255,255,255,0.12)" }}>
        <div style={{ position: "relative", width: w, height: h, borderRadius: 50, overflow: "hidden" }}>
          <Img src={staticFile(`shots/${src}.jpg`)} style={{ width: w, height: h }} />
          <div style={{ position: "absolute", top: 10, left: "50%", transform: "translateX(-50%)", width: 110, height: 30, borderRadius: 20, background: "black" }} />
        </div>
      </div>
    </div>
  )
}
const PhoneScene: React.FC = () => {
  const f = useCurrentFrame()
  const s = scenes.find((q) => q.id === "phone")!
  if (f < s.from - 2 || f > s.from + s.dur) return null
  const p = interpolate(f - s.from, [0, 16], [0, 1], { ...clamp, easing: ease })
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 56, width: "100%", textAlign: "center", fontSize: 44, fontWeight: 700, color: "white", opacity: p }}>Works on any phone</div>
      <Phone src="16_phone_chat" delay={4} x={760} />
      <Phone src="17_phone_dash" delay={12} x={1160} />
    </AbsoluteFill>
  )
}

const Outro: React.FC = () => {
  const f = useCurrentFrame(), { fps } = useVideoConfig()
  const s = scenes.at(-1)!
  const l = f - s.from
  if (l < -4) return null
  const pop = spring({ frame: l, fps, config: { damping: 14 } })
  const a = (d: number) => interpolate(l, [d, d + 20], [0, 1], { ...clamp, easing: ease })
  const pills = ["AI only proposes", "You confirm every change", "Database blocks double booking", "English + Roman Urdu"]
  const team = [["Rehan Kashif", "Team Lead · PUCIT"], ["Huda Kashif", "COMSATS Lahore"], ["Amna Afzal", "COMSATS Lahore"]]
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 26, transform: `scale(${pop})` }}>
        <Mark size={96} />
        <div style={{ fontSize: 88, fontWeight: 800, color: "white", letterSpacing: -2 }}>ShifaCare</div>
      </div>
      <div style={{ display: "flex", gap: 16, marginTop: 40 }}>
        {pills.map((t, i) => (
          <div key={t} style={{ padding: "12px 24px", borderRadius: 999, background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.16)", color: "white", fontSize: 23, fontWeight: 600, opacity: a(14 + i * 5), transform: `translateY(${(1 - a(14 + i * 5)) * 16}px)` }}>
            <span style={{ color: CYAN }}>✓</span> {t}
          </div>
        ))}
      </div>
      <div style={{ marginTop: 56, fontSize: 24, fontWeight: 700, letterSpacing: 5, color: CYAN, textTransform: "uppercase", opacity: a(40) }}>Team IDK · Innovate. Deploy. Konquer.</div>
      <div style={{ display: "flex", gap: 22, marginTop: 22 }}>
        {team.map(([n, r], i) => (
          <div key={n} style={{ width: 300, padding: "18px 0", borderRadius: 18, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.14)", textAlign: "center", opacity: a(48 + i * 6), transform: `translateY(${(1 - a(48 + i * 6)) * 16}px)` }}>
            <div style={{ fontSize: 30, fontWeight: 700, color: "white" }}>{n}</div>
            <div style={{ fontSize: 19, color: MUTED, marginTop: 4 }}>{r}</div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 50, padding: "16px 38px", borderRadius: 999, background: `linear-gradient(90deg, ${TEAL}, ${CYAN})`, color: "white", fontSize: 28, fontWeight: 700, opacity: a(70), transform: `scale(${0.94 + 0.06 * a(70)})`, boxShadow: "0 14px 40px rgba(56,189,248,0.35)" }}>
        shifacare-clinic-nine.vercel.app
      </div>
      <div style={{ marginTop: 18, fontSize: 20, color: MUTED, opacity: a(80) }}>Next.js · Neon Postgres · DeepSeek · Vercel</div>
    </AbsoluteFill>
  )
}

const Main: React.FC = () => (
  <AbsoluteFill style={{ fontFamily: "Jakarta, sans-serif" }}>
    <style>{`@font-face{font-family:Jakarta;font-weight:200 800;src:url(${staticFile("jakarta.woff2")}) format('woff2');}`}</style>
    <Background />
    <Intro />
    <Header />
    <MacWindow />
    <PhoneScene />
    <Outro />
    <Captions />
  </AbsoluteFill>
)

export const timeline = { scenes, TOTAL, LEAD }
const Root: React.FC = () => <Composition id="ShifaCare-Demo" component={Main} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} />
registerRoot(Root)
