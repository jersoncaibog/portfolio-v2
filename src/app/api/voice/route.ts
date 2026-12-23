import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { setImmediate } from "node:timers/promises";
import type { Model } from "phonon-tts/raw";
import { CHAT_LIMITS } from "@/lib/chat-limits";
import { fromThisSite, rateLimit } from "@/lib/rate-limit";

// Says one sentence in ATLAS's own voice: Phonon's "Spencer", run right here on the CPU, so it costs no
// more than the server time. The files come from scripts/get-voice.mjs.
export const maxDuration = 30;

const tooMany = rateLimit(90); // an answer is a few sentences, each its own request

type Voice = { model: Model; speaker: number };
let loading: Promise<Voice> | null = null;

// Once per server instance, about a third of a second.
function loadVoice() {
  loading ??= (async () => {
    const wasm = (name: string) => readFile(join(process.cwd(), "node_modules/phonon-tts/wasm", name));
    const file = (name: string) => readFile(join(process.cwd(), "voice", name));
    const { default: init, Model } = await import("phonon-tts/raw");
    // The faster build needs a newer processor feature that not every server has.
    const fast = await wasm("phonon_tts_simd_bg.wasm");
    await init({ module_or_path: WebAssembly.validate(fast) ? fast : await wasm("phonon_tts_bg.wasm") });
    const [weights, tokenizer, config, spencer] = await Promise.all(
      ["model.q8.gguf", "tokenizer.json", "config.json", "spencer.safetensors"].map(file),
    );
    const model = await Model.load(weights, tokenizer, config, "q8", "en", null, null, "cpu");
    return { model, speaker: model.add_voice(spencer) };
  })();
  // A failed load is tried again by the next request.
  loading.catch(() => (loading = null));
  return loading;
}

// The model says one thing at a time, so sentences wait for each other here.
let queue: Promise<unknown> = Promise.resolve();

async function speak({ model, speaker }: Voice, text: string, signal: AbortSignal, send: (pcm: Int16Array<ArrayBuffer>) => void) {
  if (signal.aborted) return;
  model.start_generation(speaker, text, 0.3, BigInt("4242424242424242")); // the package's own defaults
  while (model.next_chunk() !== undefined) {
    for (;;) {
      const frame: Float32Array | undefined = await model.generation_step(); // 80 ms of sound
      if (!frame) break;
      if (signal.aborted) return model.stop_generation();
      send(Int16Array.from(frame, (v) => Math.max(-1, Math.min(1, v)) * 0x7fff));
      await setImmediate(); // lets the server send it, and hear that the visitor left
    }
  }
}

// Asked for when ATLAS opens, so the voice is ready by the first answer.
export async function GET() {
  try {
    await loadVoice();
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("ATLAS voice could not load:", error);
    return new Response(null, { status: 503 });
  }
}

// Answers with raw sound while it is being made: 16-bit mono at 24 kHz.
export async function POST(request: Request) {
  if (!fromThisSite(request)) return new Response(null, { status: 403 });
  const body = (await request.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text || text.length > CHAT_LIMITS.sentence) return new Response(null, { status: 400 });
  if (tooMany(request)) return new Response(null, { status: 429 });

  let voice: Voice;
  try {
    voice = await loadVoice();
  } catch (error) {
    console.error("ATLAS voice could not load:", error);
    return new Response(null, { status: 503 });
  }

  const stopped = new AbortController();
  const signal = AbortSignal.any([request.signal, stopped.signal]);
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      // Written the way it should sound: not A-T-L-A-S letter by letter, and "Next JS" for Next.js.
      const spoken = text.replace(/\bATLAS\b/g, "Atlas").replace(/\.js\b/g, " JS");
      queue = queue
        .then(() => speak(voice, spoken, signal, (pcm) => controller.enqueue(new Uint8Array(pcm.buffer))))
        .then(() => {
          if (!signal.aborted) controller.close();
        })
        .catch((error) => {
          if (signal.aborted) return;
          console.error("ATLAS voice stopped:", error);
          loading = null; // after a crash the model has to be loaded again
          controller.error(error);
        });
    },
    cancel() {
      stopped.abort();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store" } });
}
