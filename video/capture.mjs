// Captures real screens from the live app with headless Chrome (CDP, no extra deps).
// Runs the judge flows for real, then resets the demo data. Output: public/shots/*.jpg + public/shots/targets.json
import { spawn } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const BASE = process.env.BASE ?? "https://shifacare-clinic-nine.vercel.app"
const PASSWORD = "Demo123!" // public demo password (README / PROJECT.md §3)
const OUT = path.resolve("public/shots")
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
const PORT = 9333
fs.mkdirSync(OUT, { recursive: true })

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "shifa-cap-"))
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  "--hide-scrollbars", "--no-first-run", "--force-color-profile=srgb", "about:blank",
], { stdio: "ignore" })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let ws, seq = 0
const pending = new Map()
const listeners = []
async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
      const page = list.find((t) => t.type === "page")
      if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break }
    } catch {}
    await sleep(200)
  }
  await new Promise((r) => ws.addEventListener("open", r, { once: true }))
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id)
      pending.delete(m.id)
      m.error ? reject(new Error(m.error.message)) : resolve(m.result)
    } else if (m.method) listeners.forEach((l) => l(m))
  })
}
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq
    pending.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params }))
  })
async function js(expression) {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.text} :: ${r.exceptionDetails.exception?.description ?? ""}\n${expression.slice(0, 200)}`)
  return r.result.value
}
async function waitFor(cond, ms = 20000) {
  const t = Date.now()
  while (Date.now() - t < ms) {
    if (await js(`!!(${cond})`).catch(() => false)) return
    await sleep(150)
  }
  throw new Error(`timeout waiting for ${cond}`)
}
async function goto(url, settle = 1200) {
  const loaded = new Promise((r) => {
    const l = (m) => m.method === "Page.loadEventFired" && (listeners.splice(listeners.indexOf(l), 1), r())
    listeners.push(l)
  })
  await send("Page.navigate", { url: BASE + url })
  await loaded
  await sleep(settle)
}
async function size(width, height, mobile = false) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: mobile ? 3 : 2, mobile })
  await send("Emulation.setTouchEmulationEnabled", { enabled: mobile })
}
async function login(email) {
  if (!(await js("location.origin")).startsWith(BASE)) await goto("/login", 300)
  await js(`fetch('/api/logout',{method:'POST'}).then(()=>fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:${JSON.stringify(email)},password:${JSON.stringify(PASSWORD)}})})).then(r=>r.status)`)
}

// Elements by visible text (buttons/links), first match.
const byText = (t, sel = "button,a") => `[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.offsetParent&&e.textContent.trim().includes(${JSON.stringify(t)}))`
const center = (el) => js(`(()=>{const r=(${el}).getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}})()`)

const targets = {}
async function shot(name, clickEl) {
  if (clickEl) targets[name] = await center(clickEl)
  const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 92 })
  fs.writeFileSync(path.join(OUT, `${name}.jpg`), Buffer.from(data, "base64"))
  console.log("shot", name, targets[name] ? JSON.stringify(targets[name]) : "")
}
async function type(text) {
  await js(`document.querySelector('input[aria-label="Message the assistant"]').focus()`)
  await send("Input.insertText", { text })
  await sleep(250)
}
const lastAssistantHas = (t) => `document.querySelector('[aria-live]').innerText.includes(${JSON.stringify(t)})`
async function resetDemo() {
  await login("reception@shifacare.example")
  console.log("reset", await js(`fetch('/api/reception/reset',{method:'POST'}).then(r=>r.status)`))
}

try {
  await connect()
  await send("Page.enable")
  await send("Runtime.enable")
  await size(1440, 810)
  await goto("/login", 300)
  await resetDemo()

  // 1. Login (animated hero mid-loop) + demo accounts modal
  await js(`fetch('/api/logout',{method:'POST'})`)
  await goto("/login", 5200)
  await shot("01_login", byText("Try a demo account"))
  await js(`(${byText("Try a demo account")}).click()`)
  await sleep(700)
  await shot("02_demo", byText("Bilal Hassan", "button"))

  // 2. Bilal: dashboard → T1 reschedule in Roman Urdu → Confirm → appointment details
  await login("bilal@shifacare.example")
  await goto("/patient", 1500)
  await shot("03_dashboard", byText("Assistant", "nav a"))
  await goto("/patient/chat", 1800)
  await type("parson busy hoon, Friday kar do")
  await shot("04_typed", `document.querySelector('button[aria-label="Send"]')`)
  await js(`document.querySelector('button[aria-label="Send"]').click()`)
  await waitFor(`document.querySelector('[aria-live]').innerText.includes('Checking')`, 8000).catch(() => {})
  await shot("05_checking")
  await waitFor(byText("Confirm", "button"))
  await sleep(500)
  await shot("06_card", byText("Confirm", "button"))
  await js(`(${byText("Confirm", "button")}).click()`)
  await waitFor(lastAssistantHas("Done"))
  await sleep(700)
  await shot("07_done")
  await goto("/patient/appointments", 1500)
  await shot("08_details")

  // 3. Hira: double booking blocked → pick a chip → Confirm; then an emergency; then New chat
  await login("hira@shifacare.example")
  await goto("/patient/chat", 1800)
  await type("Book Dr. Nadia on Friday at 11")
  await js(`document.querySelector('button[aria-label="Send"]').click()`)
  await waitFor(`document.querySelectorAll('[aria-live] button').length > 2 && ${lastAssistantHas("booked")}`)
  await sleep(600)
  const chip = `[...document.querySelectorAll('[aria-live] button')].find(b=>/Fri 18 Dec/.test(b.textContent))`
  await shot("09_taken", chip)
  await js(`(${chip}).click()`)
  await waitFor(byText("Confirm", "button"))
  await sleep(500)
  await shot("10_chip_card", byText("Confirm", "button"))
  await js(`(${byText("Confirm", "button")}).click()`)
  await waitFor(lastAssistantHas("Booked!"))
  await sleep(700)
  await shot("11_hira_done")
  await type("I have severe chest pain and can't breathe")
  await js(`document.querySelector('button[aria-label="Send"]').click()`)
  await waitFor(lastAssistantHas("1122"))
  await sleep(500)
  await shot("12_emergency", byText("New chat", "button"))
  await js(`(${byText("New chat", "button")}).click()`)
  await waitFor(`document.querySelectorAll('[aria-live] button').length >= 3 && !document.querySelector('[aria-live]').innerText.includes('1122')`)
  await sleep(900)
  await shot("13_newchat")

  // 4. Reception and doctor views
  await login("reception@shifacare.example")
  await goto("/reception", 2500)
  await shot("14_reception")
  await login("nadia@shifacare.example")
  await goto("/doctor", 2500)
  await shot("15_doctor")

  // 5. Phone
  await size(390, 844, true)
  await login("bilal@shifacare.example")
  await goto("/patient/chat", 2500)
  await shot("16_phone_chat")
  await goto("/patient", 2000)
  await shot("17_phone_dash")
  await size(1440, 810)

  fs.writeFileSync(path.join(OUT, "targets.json"), JSON.stringify(targets, null, 1))
  await resetDemo()
  console.log("done")
} catch (e) {
  console.error("FAILED:", e.message)
  process.exitCode = 1
  await resetDemo().catch(() => {})
} finally {
  ws?.close()
  chrome.kill()
  await sleep(800)
  try { fs.rmSync(profile, { recursive: true, force: true }) } catch {}
}
