import { VOICE_LINES } from "./voice-lines";

// Plays ATLAS's own voice: recorded lines from public/voice/, everything else from /api/voice while it is
// still being made. If neither works, the browser's own voice says it.

const RATE = 24_000;

// The closest to ATLAS's British man first.
const BROWSER_VOICES = [/^Microsoft Ryan/, /^Google UK English Male/, /^Daniel/, /^Microsoft George/];

function browserVoice() {
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  for (const name of BROWSER_VOICES) {
    const voice = voices.find((v) => name.test(v.name));
    if (voice) return voice;
  }
  return voices.find((v) => /^en[-_]GB/.test(v.lang)) ?? voices[0];
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The sound of one sentence, asked for ahead of time so there is no gap before it. */
export type Clip = { text: string; response: Promise<Response | null>; recorded: boolean };

export class Speaker {
  private context: AudioContext | null = null;
  private meter: AnalyserNode | null = null;
  private samples = new Float32Array(1024);
  private sources = new Set<AudioBufferSourceNode>();
  private stopping = new AbortController();
  // Kept here because Chrome can drop an utterance, and its end event, that nothing refers to.
  private utterance: SpeechSynthesisUtterance | null = null;
  private warmed = false;

  /** Has to run inside a click: browsers let a page make sound only after one. */
  unlock() {
    this.output().resume().catch(() => {});
    this.warm();
  }

  /** Loads the voice on the server, so it is ready by the first answer. */
  warm() {
    if (this.warmed) return;
    this.warmed = true;
    fetch("/api/voice").catch(() => {});
  }

  /** Whether the browser lets this page make sound yet. Most say no until the first click or key press. */
  async allowed() {
    const context = this.output();
    await Promise.race([context.resume().catch(() => {}), sleep(300)]);
    return context.state === "running";
  }

  private output() {
    if (!this.context) {
      this.context = new AudioContext({ sampleRate: RATE });
      this.meter = this.context.createAnalyser();
      this.meter.fftSize = this.samples.length;
      this.meter.connect(this.context.destination);
    }
    return this.context;
  }

  /** How loud it is right now, 0 to 1. */
  level() {
    if (this.utterance) return 0.35 + 0.3 * Math.abs(Math.sin(performance.now() / 140)); // unknown, so made up
    if (!this.meter || this.sources.size === 0) return 0;
    this.meter.getFloatTimeDomainData(this.samples);
    const power = this.samples.reduce((sum, v) => sum + v * v, 0) / this.samples.length;
    return Math.min(1, Math.sqrt(power) * 5);
  }

  prepare(text: string): Clip {
    const line = Object.entries(VOICE_LINES).find(([, words]) => words === text)?.[0];
    const { signal } = this.stopping;
    const tts = () =>
      fetch("/api/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal,
      });
    let recorded = false;
    const request = line
      ? fetch(`/voice/${line}.mp3`, { signal }).then((r) => {
          if (r.ok) { recorded = true; return r; }
          return tts();
        })
      : tts();
    const response = request.then((r) => (r.ok && r.body ? r : null)).catch(() => null);
    return { text, response, get recorded() { return recorded; } };
  }

  /** Plays a clip and resolves when it is over or stopped. */
  async play(clip: Clip, onStart: () => void) {
    const { signal } = this.stopping;
    const { context } = this;
    const response = await clip.response;
    if (signal.aborted) return;
    let started = false;
    const start = () => {
      if (!started) onStart();
      started = true;
    };
    try {
      if (!response?.body || !context) throw new Error("No voice from the server");
      // Phones can pause the sound in between.
      if (context.state !== "running") await Promise.race([context.resume(), sleep(500)]);
      let until = 0;
      const add = (buffer: AudioBuffer) => {
        if (signal.aborted) return;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(this.meter!);
        source.onended = () => this.sources.delete(source);
        this.sources.add(source);
        // A short head start, so a slow moment on the way isn't heard as a gap.
        until = Math.max(until, context.currentTime + (started ? 0.05 : 0.15));
        source.start(until);
        until += buffer.duration;
        start();
      };

      if (clip.recorded) add(await context.decodeAudioData(await response.arrayBuffer()));
      else {
        const reader = response.body.getReader();
        let left = new Uint8Array(0); // half a sample, when a piece ends in the middle of one
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          const bytes = new Uint8Array(left.length + value.length);
          bytes.set(left);
          bytes.set(value, left.length);
          const count = bytes.length >> 1;
          left = bytes.slice(count * 2);
          if (count === 0) continue;
          const view = new DataView(bytes.buffer);
          const buffer = context.createBuffer(1, count, RATE);
          const channel = buffer.getChannelData(0);
          for (let i = 0; i < count; i++) channel[i] = view.getInt16(i * 2, true) / 0x8000;
          add(buffer);
        }
      }
      if (!started) throw new Error("The voice sent nothing");
      await this.wait((until - context.currentTime) * 1000, signal);
    } catch {
      // Already heard a part of it: better to go on than to say it twice.
      if (!signal.aborted && !started) await this.browser(clip.text, start, signal);
    }
  }

  stop() {
    this.stopping.abort();
    this.stopping = new AbortController();
    for (const source of this.sources) source.stop();
    this.sources.clear();
    if (this.utterance) speechSynthesis.cancel();
    this.utterance = null;
  }

  private wait(ms: number, signal: AbortSignal) {
    return new Promise<void>((resolve) => {
      if (signal.aborted) return resolve();
      const timer = setTimeout(resolve, ms);
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }

  private async browser(text: string, start: () => void, signal: AbortSignal) {
    start();
    // Some browsers never report the end, and some have no voice at all: go on after reading time.
    const readingTime = this.wait(2500 + text.length * 110, signal);
    if (!("speechSynthesis" in window)) return readingTime;
    const utterance = new SpeechSynthesisUtterance(text.replace(/\bATLAS\b/g, "Atlas"));
    const voice = browserVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? "en-GB";
    this.utterance = utterance;
    const over = new Promise<void>((resolve) => (utterance.onend = () => resolve()));
    speechSynthesis.speak(utterance);
    await Promise.race([over, readingTime]);
    if (this.utterance === utterance) this.utterance = null;
  }
}
