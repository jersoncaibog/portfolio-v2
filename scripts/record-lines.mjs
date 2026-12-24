// Records the fixed lines of src/lib/voice-lines.ts in public/voice/. Run it after changing one, with the
// dev server on: node --experimental-strip-types scripts/record-lines.mjs. Needs ffmpeg.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { VOICE_LINES } from "../src/lib/voice-lines.ts";

const SITE = "http://localhost:3100";
const folder = new URL("../public/voice/", import.meta.url).pathname;
mkdirSync(folder, { recursive: true });

for (const [name, text] of Object.entries(VOICE_LINES)) {
  const response = await fetch(`${SITE}/api/voice`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: SITE },
    body: JSON.stringify({ text }),
  });
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  const sound = Buffer.from(await response.arrayBuffer());
  const input = ["-f", "s16le", "-ar", "24000", "-ac", "1", "-i", "-"];
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...input, "-b:a", "64k", `${folder}${name}.mp3`], { input: sound });
  console.log(`${name}: ${(sound.length / 48000).toFixed(1)} s`);
}
