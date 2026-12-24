import { join } from "node:path";
import { env } from "@huggingface/transformers";
import type { KokoroTTS as TTS } from "kokoro-js";
import { CHAT_LIMITS } from "@/lib/chat-limits";
import { fromThisSite, rateLimit } from "@/lib/rate-limit";

// Says one sentence in ATLAS's own voice: Kokoro 82M (Apache 2.0), "Heart" voice, run on the CPU.
// The model files come from scripts/get-voice.mjs.
export const maxDuration = 30;

env.allowRemoteModels = false;

const tooMany = rateLimit(180);

let loading: Promise<TTS> | null = null;

function loadVoice() {
  loading ??= (async () => {
    const { KokoroTTS } = await import("kokoro-js");
    return KokoroTTS.from_pretrained(join(process.cwd(), "voice/kokoro"), {
      dtype: "q8",
      device: "cpu",
    });
  })();
  loading.catch(() => (loading = null));
  return loading;
}

// The model leaves silence around every piece, which is heard as a pause between them.
function withoutSilence(samples: Float32Array) {
  const loud = (v: number) => Math.abs(v) > 0.01;
  const from = samples.findIndex(loud);
  if (from < 0) return samples;
  return samples.subarray(Math.max(0, from - 1200), samples.findLastIndex(loud) + 3600); // 50 and 150 ms
}

// The model says one thing at a time.
let queue: Promise<unknown> = Promise.resolve();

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

// Answers with raw sound: 16-bit mono at 24 kHz, streamed in ~80 ms chunks.
export async function POST(request: Request) {
  if (!fromThisSite(request)) return new Response(null, { status: 403 });
  const body = (await request.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text || text.length > CHAT_LIMITS.sentence) return new Response(null, { status: 400 });
  if (tooMany(request)) return new Response(null, { status: 429 });

  let tts: TTS;
  try {
    tts = await loadVoice();
  } catch (error) {
    console.error("ATLAS voice could not load:", error);
    return new Response(null, { status: 503 });
  }

  const stopped = new AbortController();
  const signal = AbortSignal.any([request.signal, stopped.signal]);
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const spoken = text.replace(/\bATLAS\b/g, "Atlas").replace(/\.js\b/g, " JS");
      queue = queue
        .then(async () => {
          if (signal.aborted) return;
          const result = await tts.generate(spoken, { voice: "af_heart", speed: 1 });
          if (signal.aborted) return;
          const samples = withoutSilence(result.audio);
          // Stream in ~80 ms chunks (24 kHz * 0.08 s = 1920 samples)
          const frameSize = 1920;
          for (let i = 0; i < samples.length; i += frameSize) {
            if (signal.aborted) return;
            const chunk = samples.subarray(i, Math.min(i + frameSize, samples.length));
            const pcm = Int16Array.from(chunk, (v) => Math.max(-1, Math.min(1, v)) * 0x7fff);
            controller.enqueue(new Uint8Array(pcm.buffer));
          }
        })
        .then(() => {
          if (!signal.aborted) controller.close();
        })
        .catch((error) => {
          if (signal.aborted) return;
          console.error("ATLAS voice stopped:", error);
          loading = null;
          controller.error(error);
        });
    },
    cancel() {
      stopped.abort();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store" } });
}
