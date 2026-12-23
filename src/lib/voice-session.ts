import { CHAT_LIMITS } from "./chat-limits";
import { type Clip, Speaker } from "./speaker";
import { VOICE_LINES } from "./voice-lines";

// One spoken conversation with ATLAS: listen, ask /api/chat, say the answer, listen again. Hearing is
// the browser's own, so only the text reaches our server; speaking is in speaker.ts.

export type Phase = "listening" | "thinking" | "speaking" | "paused";
export type VoiceState = { phase: Phase; caption: string; notice: boolean };

type Message = { role: "user" | "assistant"; content: string };

// Not in TypeScript's own browser types yet; only what is used here.
type Recognition = {
  lang: string;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionClass = new () => Recognition;

function recognitionClass(): RecognitionClass | undefined {
  const w = window as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export class VoiceSession {
  private state: VoiceState = { phase: "paused", caption: "", notice: false };
  private messages: Message[] = [];
  private recognition: Recognition | null = null;
  private request: AbortController | null = null;
  private speaker = new Speaker();
  // Goes up whenever something new starts, so late events from what was stopped are ignored.
  private turn = 0;
  private quiet = 0;
  private beat = 0;

  constructor(
    private email: string,
    private onChange: (state: VoiceState) => void,
  ) {}

  /** Unlock audio output — must be called during a user gesture (click/tap). */
  unlock() {
    this.speaker.unlock();
  }

  /** Has to run inside a click or after unlock(): browsers let a page make sound only after one. */
  async start() {
    if (!recognitionClass()) {
      this.sleep("I can only listen in Chrome, Edge or Safari. You can still email Jerson.");
      return;
    }
    const turn = this.stopAll();
    const again = this.messages.length > 0;
    await this.say(again ? VOICE_LINES.again : VOICE_LINES.hello, turn);
    if (turn === this.turn) this.listen();
  }

  /** A tap on the face: cuts ATLAS off, sends what was heard so far, or wakes it up. */
  tap() {
    this.speaker.unlock();
    if (this.state.phase === "listening") this.recognition?.stop();
    else if (recognitionClass()) {
      this.quiet = 0;
      this.stopAll();
      this.listen();
    }
  }

  /** Stops the microphone and the voice. */
  sleep(notice = "") {
    this.stopAll();
    this.set("paused", notice, notice !== "");
  }

  /** How loud it is, 0 to 1. The browser doesn't share the visitor's loudness, so that follows their words. */
  level() {
    if (this.state.phase === "listening") return 0.7 * Math.exp(-(performance.now() - this.beat) / 260);
    return this.state.phase === "speaking" ? this.speaker.level() : 0;
  }

  private set(phase: Phase, caption: string, notice = false) {
    this.state = { phase, caption, notice };
    this.onChange(this.state);
  }

  private stopAll() {
    this.turn++;
    this.recognition?.abort();
    this.recognition = null;
    this.request?.abort();
    this.request = null;
    this.speaker.stop();
    return this.turn;
  }

  private listen() {
    const turn = this.stopAll();
    const Recognizer = recognitionClass()!;
    const recognition = new Recognizer();
    this.recognition = recognition;
    recognition.lang = "en-US";
    recognition.interimResults = true;

    let heard = "";
    let problem = "";
    recognition.onresult = (e) => {
      if (turn !== this.turn) return;
      heard = Array.from(e.results, (r) => r[0].transcript).join(" ").replace(/\s+/g, " ").trim();
      this.beat = performance.now();
      this.set("listening", heard);
    };
    recognition.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        problem = "I can't hear you. Allow the microphone, then tap me.";
      } else if (e.error === "audio-capture") problem = "I can't find a microphone. You can still email Jerson.";
      else if (e.error === "network") problem = "Your browser's speech service isn't answering. Tap me to try again.";
    };
    // The browser ends it by itself once the visitor stops talking.
    recognition.onend = () => {
      if (turn !== this.turn) return;
      if (problem) this.sleep(problem);
      else if (heard) {
        this.quiet = 0;
        this.answer(heard);
      } else if (++this.quiet >= 2) this.sleep(); // nobody is talking, so the microphone goes off
      else this.listen();
    };

    this.set("listening", "");
    try {
      recognition.start();
    } catch {
      this.sleep("Tap me to talk.");
    }
  }

  private async answer(heard: string) {
    const turn = this.stopAll();
    this.set("thinking", heard);
    const before = this.messages;
    const history: Message[] = [...before, { role: "user", content: heard.slice(0, CHAT_LIMITS.question) }];

    // Only the latest part of a long chat is sent, and it has to start with a question.
    let sent = history.slice(-CHAT_LIMITS.history);
    while (sent[0].role !== "user") sent = sent.slice(1);

    const request = new AbortController();
    this.request = request;
    let speaking = Promise.resolve();
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: sent }),
        signal: request.signal,
      });
      if (response.status === 429) {
        await this.say(VOICE_LINES.busy, turn);
        if (turn === this.turn) this.sleep();
        return;
      }
      if (!response.ok || !response.body) throw new Error(`Chat replied ${response.status}`);

      // Each sentence is spoken as soon as it is complete, while the rest is still being written.
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let answer = "";
      let rest = "";
      const queue = (sentence: string) => {
        const text = sentence.trim().slice(0, CHAT_LIMITS.sentence);
        if (!text) return;
        // Asked for right away, so it is ready when the sentence before it ends.
        const clip = this.speaker.prepare(text);
        speaking = speaking.then(() => this.play(clip, turn));
      };
      for (;;) {
        const { done, value } = await reader.read();
        if (turn !== this.turn) return;
        if (done) break;
        answer += value;
        rest += value;
        this.messages = [...history, { role: "assistant", content: answer }];
        const parts = rest.split(/(?<=[.!?])\s+/);
        rest = parts.pop()!;
        parts.forEach(queue);
      }
      if (!answer.trim()) throw new Error("Empty answer");
      queue(rest);
      await speaking;
      if (turn === this.turn) this.listen();
    } catch {
      if (turn !== this.turn) return;
      this.messages = before;
      await speaking;
      await this.say(VOICE_LINES.sorry, turn);
      if (turn === this.turn) this.sleep(`I can't answer right now. You can email Jerson at ${this.email}.`);
    }
  }

  private say(text: string, turn: number) {
    return this.play(this.speaker.prepare(text), turn);
  }

  /** Resolves when the clip is over, or at once when something else has started. */
  private async play(clip: Clip, turn: number) {
    if (turn !== this.turn) return;
    await this.speaker.play(clip, () => {
      if (turn === this.turn) this.set("speaking", clip.text);
    });
  }
}
