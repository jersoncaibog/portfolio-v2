import { CHAT_LIMITS } from "./chat-limits";
import { type Clip, Speaker } from "./speaker";
import { PLAIN_WELCOME, VOICE_LINES } from "./voice-lines";

// One conversation with ATLAS: a typed question goes to /api/chat and the answer is said out loud, with
// each sentence on the screen while it is spoken. Speaking is in speaker.ts.

export type Phase = "idle" | "thinking" | "speaking";
export type VoiceState = { phase: Phase; caption: string };

type Message = { role: "user" | "assistant"; content: string };

/** A new welcome from Claude, or the plain one when that fails. */
export async function writeWelcome(signal: AbortSignal) {
  try {
    const response = await fetch("/api/welcome", {
      method: "POST",
      signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
    });
    if (!response.ok) throw new Error(`Welcome replied ${response.status}`);
    return ((await response.json()) as { text: string }).text;
  } catch {
    return PLAIN_WELCOME;
  }
}

export class VoiceSession {
  private state: VoiceState = { phase: "idle", caption: "" };
  private messages: Message[] = [];
  private request: AbortController | null = null;
  private speaker = new Speaker();
  private greeting: Clip[] = [];
  // Goes up whenever something new starts, so late events from what was stopped are ignored.
  private turn = 0;

  constructor(
    private email: string,
    private onChange: (state: VoiceState) => void,
  ) {}

  /** Gets the sound of the welcome ready, sentence by sentence so the first one is there soon. */
  prepareWelcome(text: string) {
    this.greeting = text.split(/(?<=[.!?])\s+/).map((sentence) => this.speaker.prepare(sentence));
  }

  /** Says the welcome. False when the browser doesn't allow sound yet. */
  async welcome(onAllowed: () => void) {
    const turn = this.turn;
    if (!(await this.speaker.allowed()) || turn !== this.turn) return false;
    onAllowed();
    for (const clip of this.greeting) await this.play(clip, turn);
    if (turn === this.turn) this.sleep();
    return true;
  }

  /** Stops thinking and talking. */
  sleep() {
    this.stopAll();
    this.set("idle", "");
  }

  /** How loud it is, 0 to 1. */
  level() {
    return this.state.phase === "speaking" ? this.speaker.level() : 0;
  }

  private set(phase: Phase, caption: string) {
    this.state = { phase, caption };
    this.onChange(this.state);
  }

  private stopAll() {
    this.turn++;
    this.request?.abort();
    this.request = null;
    this.speaker.stop();
    return this.turn;
  }

  /** Has to run inside a click or key press: browsers let a page make sound only after one. */
  async ask(question: string) {
    this.speaker.unlock();
    const turn = this.stopAll();
    this.set("thinking", "");
    const before = this.messages;
    const history: Message[] = [...before, { role: "user", content: question }];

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
      if (turn === this.turn) this.sleep();
    } catch {
      if (turn !== this.turn) return;
      this.messages = before;
      await speaking;
      await this.say(VOICE_LINES.sorry, turn);
      // The one text that stays: the address isn't said out loud.
      if (turn === this.turn) this.set("idle", `I can't answer right now. You can email Jerson at ${this.email}.`);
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
