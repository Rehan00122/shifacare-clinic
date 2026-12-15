# Voice-over with edge-tts (Microsoft neural voice, no key). Usage: python3 voice.py -> public/voice/<id>.mp3 + durs.json
import asyncio, json, os, subprocess
import edge_tts
VOICE, RATE = "en-US-AndrewMultilingualNeural", "+4%"
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, "public", "voice"); os.makedirs(out, exist_ok=True)
lines = json.load(open(os.path.join(here, "lines.json")))
def dur(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True).stdout)
async def main():
    durs = {}
    for it in lines:
        p = os.path.join(out, it["id"] + ".mp3")
        for attempt in range(5):
            try:
                await edge_tts.Communicate(it["text"], VOICE, rate=RATE).save(p); break
            except Exception as e:
                print("retry", it["id"], type(e).__name__, flush=True); await asyncio.sleep(3 + attempt * 4)
        durs[it["id"]] = round(dur(p), 3); print(it["id"], durs[it["id"]], flush=True)
    json.dump(durs, open(os.path.join(out, "durs.json"), "w"), indent=1)
    print("total", round(sum(durs.values()), 1))
asyncio.run(main())
