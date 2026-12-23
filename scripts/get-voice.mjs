// Fetches ATLAS's voice before a build or dev server: Phonon 31m by Gradium with its voice "Spencer", both
// Apache 2.0, about 65 MB. Pinned to a commit and checked by hash; what is already there is kept.
// Without it the site still builds, and ATLAS speaks with the browser's own voice.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const MODEL = "https://huggingface.co/gradium/phonon-31m-en/resolve/92741c5b07d085ff840e26fea8ce43110b87852f";
const VOICES = "https://huggingface.co/gradium/phonon-voices/resolve/a0637bef1714e5a42545a52932fedd71ed9ed522";
const FILES = [
  ["config.json", `${MODEL}/config.json`, "b5d0f88353638370d94035b7d73d7d6577c0554d78f8d7ecfd40490aae39ae85"],
  ["model.q8.gguf", `${MODEL}/model.q8.gguf`, "a7d9aad2cd6dc66473f24a08bc6d2939030ef4d751ef82349361fbef3272dbae"],
  ["spencer.safetensors", `${VOICES}/voices/JOW0vchyswkQUMDS.safetensors`, "cc9ac1107b0ffce282374a19beb7bfa95847724e6b7afbac991b4ae4277d5e6d"],
  ["tokenizer.json", `${MODEL}/tokenizer.json`, "691a00068fa7b989f2f3e5ae5daa2d1a5bb319f2d5360deafcfb19a8bb6e7936"],
];

const folder = new URL("../voice/", import.meta.url);
const matches = (bytes, hash) => createHash("sha256").update(bytes).digest("hex") === hash;

async function get([name, url, hash]) {
  const file = new URL(name, folder);
  const existing = await readFile(file).catch(() => null);
  if (existing && matches(existing, hash)) return;
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (!matches(bytes, hash)) throw new Error("the file is not the expected one");
      await writeFile(file, bytes);
      console.log(`Voice: fetched ${name}`);
      return;
    } catch (error) {
      if (attempt === 3) throw new Error(`${name}: ${error.message}`);
    }
  }
}

await mkdir(folder, { recursive: true });
try {
  await Promise.all(FILES.map(get));
} catch (error) {
  console.warn(`Voice: not available, ATLAS will use the browser's voice. ${error.message}`);
}
