// Fetches ATLAS's voice before a build or dev server: Kokoro 82M (Apache 2.0) via its ONNX export,
// about 92 MB for the quantised model. Pinned to a commit; what is already there is kept.
// Without it the site still builds, and ATLAS speaks with the browser's own voice.
import { createHash } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";

const REPO = "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/1939ad2a8e416c0acfeecc08a694d14ef25f2231";
const FILES = [
  // [local path, url, expected byte count]
  ["config.json", `${REPO}/config.json`, 44],
  ["tokenizer.json", `${REPO}/tokenizer.json`, 3497],
  ["tokenizer_config.json", `${REPO}/tokenizer_config.json`, 113],
  ["onnx/model_quantized.onnx", `${REPO}/onnx/model_quantized.onnx`, 92361116],
];

const folder = new URL("../voice/kokoro/", import.meta.url);

async function exists(file, expectedSize) {
  try {
    const s = await stat(file);
    return s.size === expectedSize;
  } catch {
    return false;
  }
}

async function get([name, url, size]) {
  const file = new URL(name, folder);
  if (await exists(file, size)) return;
  // Make sure the subdirectory exists (for onnx/)
  await mkdir(new URL(".", file), { recursive: true });
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length !== size) throw new Error(`expected ${size} bytes, got ${bytes.length}`);
      await writeFile(file, bytes);
      console.log(`Voice: fetched ${name} (${(size / 1e6).toFixed(1)} MB)`);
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
