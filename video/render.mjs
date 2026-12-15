// node render.mjs video | stills <frame...>  → out/visual.mp4 (muted) or out/still_N.jpg
import { bundle } from "@remotion/bundler"
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer"
import fs from "node:fs"
import path from "node:path"

const root = process.cwd()
const browserExecutable = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
const chromeMode = "chrome-for-testing"
const mode = process.argv[2] || "stills"
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.tsx"), publicDir: path.join(root, "public") })
const composition = await selectComposition({ serveUrl, id: "ShifaCare-Demo", browserExecutable, chromeMode })
fs.mkdirSync("out", { recursive: true })
console.log("frames", composition.durationInFrames, "seconds", (composition.durationInFrames / 30).toFixed(1))
if (mode === "stills") {
  for (const fr of process.argv.slice(3).map(Number))
    await renderStill({ serveUrl, composition, frame: fr, output: `out/still_${fr}.jpg`, imageFormat: "jpeg", jpegQuality: 88, browserExecutable, chromeMode })
} else {
  let last = -1
  await renderMedia({
    serveUrl, composition, codec: "h264", crf: 18, concurrency: (await import("node:os")).cpus().length, x264Preset: "veryfast", pixelFormat: "yuv420p", muted: true,
    outputLocation: "out/visual.mp4", browserExecutable, chromeMode, imageFormat: "jpeg", jpegQuality: 92, colorSpace: "bt709",
    onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p !== last) { last = p; console.log(`${p * 10}%`) } },
  })
}
