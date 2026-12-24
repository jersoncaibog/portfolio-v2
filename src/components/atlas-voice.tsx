"use client";

import Image from "next/image";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { CHAT_LIMITS } from "@/lib/chat-limits";
import { track } from "@/lib/analytics";
import { buildFace, createMotion, type Mood } from "@/lib/atlas-face";
import { type Phase, VoiceSession, type VoiceState, writeWelcome } from "@/lib/voice-session";
import { ArrowUpIcon, CloseIcon } from "./icons";
import { cx } from "./ui";

const FACE = 208; // px

const MOODS: Record<Phase, Mood> = { idle: "listen", thinking: "think", speaking: "speak" };
const LABELS: Record<Phase, string> = { idle: "\u00a0", thinking: "Thinking", speaking: "Speaking" };

// Shown on every page load, so nobody misses the button, but it only speaks on a visitor's first one.
// It shrinks into the button this long after speaking, or after showing itself without a word.
const AFTER_SPEAKING = 2000; // ms
const QUIET_TIME = 5000; // ms
const readingTime = (line: string) => Math.max(QUIET_TIME, line.length * 60); // when it can't be said aloud

const MET = "atlas-met"; // in the visitor's own browser

function hasMet() {
  try {
    return localStorage.getItem(MET) !== null;
  } catch {
    return false;
  }
}

function setMet() {
  try {
    localStorage.setItem(MET, "1");
  } catch {}
}

function Face({ phase, level, onReady }: { phase: Phase; level: () => number; onReady?: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // No 3D in this browser, or taken away in a background tab: the still logo until it is back.
  const [flat, setFlat] = useState(false);
  // Read by the drawing loop, so a new phase doesn't restart it.
  const current = useRef({ phase, level });
  useEffect(() => {
    current.current = { phase, level };
  }, [phase, level]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let frame = 0;
    let gone = false;
    let dispose = () => {};
    const lost = () => {
      if (!gone) setFlat(true);
      onReady?.();
    };
    const restored = () => setFlat(false);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", restored);
    // three.js is its own file, loaded the first time someone opens ATLAS.
    import("@/lib/atlas-face-scene")
      .then(({ createFaceScene }) => {
        if (gone) return;
        const scene = createFaceScene(el, buildFace());
        dispose = scene.dispose;
        scene.resize(FACE);
        const move = createMotion();
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
        let last = performance.now();
        let first = true;
        const draw = (now: number) => {
          frame = requestAnimationFrame(draw);
          if (now - last < 12) return;
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          const { phase, level } = current.current;
          const light = document.documentElement.dataset.theme !== "dark";
          scene.draw(move(dt, { mood: MOODS[phase], muted: false, level: level(), reduced: reduced.matches }), light);
          if (first) { first = false; onReady?.(); }
        };
        frame = requestAnimationFrame(draw);
      })
      .catch(lost);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", restored);
      dispose();
    };
  }, []);

  return (
    <>
      {flat && <Image src="/brand/atlas-mark.svg" alt="" width={140} height={140} unoptimized className="m-auto rounded-3xl bg-[#0c0c0c] p-5" />}
      <canvas ref={canvas} className={cx("size-full", flat && "hidden")} />
    </>
  );
}

// In the layout, so a conversation survives moving between pages. A reload clears it.
export function AtlasVoice({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const [welcome, setWelcome] = useState(false);
  const [line, setLine] = useState(""); // what the welcome says, empty after the first load
  const visible = open || welcome;
  const [asked, setAsked] = useState(false); // until then an open panel invites a question
  const [muted, setMuted] = useState(false); // the browser blocks sound, so the welcome is there to read
  const [question, setQuestion] = useState("");
  const [shown, setShown] = useState(false); // stays true until the closing animation is over
  const [voice, setVoice] = useState<VoiceState>({ phase: "idle", caption: "" });
  const [tooltip, setTooltip] = useState(false);
  const session = useRef<VoiceSession | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [level] = useState(() => () => session.current?.level() ?? 0);
  const [faceReady, setFaceReady] = useState(false);
  const used = useRef(false); // opened by the visitor, so no welcome any more

  useEffect(() => () => session.current?.sleep(), []);

  useEffect(() => {
    const leaving = new AbortController();
    const written = hasMet() ? "" : writeWelcome(leaving.signal);
    // Its sound is made while the page is still fading in.
    const prepared = (async () => {
      const text = await written;
      if (leaving.signal.aborted || used.current) return "";
      session.current ??= new VoiceSession(email, setVoice);
      if (text) session.current.prepareWelcome(text);
      return text;
    })();
    const show = async () => {
      const text = await prepared;
      if (leaving.signal.aborted || used.current) return;
      setMet();
      setLine(text);
      setFaceReady(false);
      setShown(true);
      setWelcome(true);
    };
    // After the page's own fade-in, and only once the 3D face is loaded.
    const timer = setTimeout(() => import("@/lib/atlas-face-scene").then(show, show), 1500);
    return () => { leaving.abort(); clearTimeout(timer); };
  }, [email]);

  // It says the welcome if there is one, at once or on the first click or key press, and then shrinks into the button,
  // with the label next to it for a moment.
  useEffect(() => {
    if (!welcome || !faceReady) return;
    const voice = (session.current ??= new VoiceSession(email, setVoice));
    let timer = 0;
    let gone = false;
    let busy = false;
    const minimizeIn = (ms: number) => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        setWelcome(false);
        setTooltip(true);
        setTimeout(() => setTooltip(false), 4000);
      }, ms);
    };
    const speak = async () => {
      if (busy || used.current) return;
      busy = true;
      const spoken = await voice.welcome(() => clearTimeout(timer));
      busy = false;
      if (gone) return;
      setMuted(!spoken);
      if (!spoken) return;
      stopWaiting();
      minimizeIn(AFTER_SPEAKING);
    };
    const stopWaiting = () => {
      document.removeEventListener("click", speak);
      document.removeEventListener("keydown", speak);
    };
    if (line) {
      document.addEventListener("click", speak);
      document.addEventListener("keydown", speak);
      speak();
    }
    minimizeIn(readingTime(line));
    return () => {
      gone = true;
      clearTimeout(timer);
      stopWaiting();
    };
  }, [welcome, faceReady, email, line]);
  useEffect(() => { if (open) setTooltip(false); }, [open]);

  // The 3D drawing stops once the closing animation (300 ms) is over.
  useEffect(() => {
    if (visible) return;
    const timer = setTimeout(() => setShown(false), 300);
    return () => clearTimeout(timer);
  }, [visible]);

  // Also when the visitor clicks the panel or its message box while it shows itself: then it stays open.
  const openPanel = () => {
    if (open) return;
    track("atlas_opened");
    used.current = true;
    setWelcome(false);
    setOpen(true);
    (session.current ??= new VoiceSession(email, setVoice)).warm();
    if (!shown) {
      setFaceReady(false);
      setShown(true);
    }
  };

  const ask = (e: FormEvent) => {
    e.preventDefault();
    const text = question.trim();
    if (!text) return;
    openPanel();
    setMuted(false);
    setAsked(true);
    setQuestion("");
    session.current ??= new VoiceSession(email, setVoice);
    session.current.ask(text);
  };

  // A conversation stays open while the visitor scrolls and clicks around: only the close button ends it.
  useEffect(() => {
    if (!open) return;
    const back = opener.current;
    // Not on phones, where the keyboard would cover the panel right away.
    if (window.matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
    const onHide = () => {
      if (document.hidden) session.current?.sleep();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      session.current?.sleep();
      back?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    // Above the bottom blur (z-20) and the Connect dropdown (z-30).
    <div className="fixed right-4 bottom-4 z-40 sm:right-6 sm:bottom-6">
      <section
        id="atlas-voice"
        role="dialog"
        aria-label="Talk to ATLAS about Jerson"
        inert={!visible}
        onClick={(e) => {
          if (!(e.target as Element).closest("button")) openPanel();
        }}
        className={cx(
          "absolute right-0 bottom-0 flex w-72 origin-bottom-right flex-col items-center rounded-3xl border border-line bg-surface px-5 pt-5 pb-4 text-center shadow-xl shadow-black/10 transition dark:shadow-black/40 duration-300 ease-out",
          !visible && "pointer-events-none opacity-0 motion-safe:scale-50 motion-safe:blur-md",
        )}
      >
        <button
          type="button"
          onClick={() => {
            used.current = true;
            session.current?.sleep();
            setWelcome(false);
            setMuted(false);
            setOpen(false);
          }}
          aria-label="Close ATLAS"
          className="absolute top-3 right-3 z-10 flex size-9 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <CloseIcon size={18} />
        </button>

        <div style={{ width: FACE, height: FACE }} className="flex">
          {shown && <Face phase={voice.phase} level={level} onReady={() => setFaceReady(true)} />}
        </div>

        <p key={voice.phase} className="menu-row mt-2 text-xs text-subtle">
          {LABELS[voice.phase]}
        </p>
        {/* Captions: only what is being said right now. Two lines are kept free for it. */}
        <p
          role="status"
          className="mt-1.5 max-h-40 min-h-10 overflow-y-auto text-sm leading-5 wrap-anywhere"
        >
          {voice.caption || (muted ? line : !asked && (open || !line) && "What would you like to know?")}
        </p>

        <form onSubmit={ask} className="mt-4 flex w-full items-center gap-1 rounded-full border border-line bg-bg py-1 pr-1 pl-4 transition-colors focus-within:border-fg/50">
          {/* 16px on phones, or iOS zooms in on it. */}
          <input
            ref={input}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onFocus={openPanel}
            maxLength={CHAT_LIMITS.question}
            placeholder="Ask about Jerson"
            aria-label="Your message to ATLAS"
            autoComplete="off"
            enterKeyHint="send"
            className="min-w-0 flex-1 bg-transparent text-base outline-none! placeholder:text-subtle sm:text-sm"
          />
          <button
            type="submit"
            disabled={!question.trim()}
            aria-label="Send"
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-fg text-bg transition-opacity disabled:cursor-default disabled:opacity-30"
          >
            <ArrowUpIcon size={16} />
          </button>
        </form>
      </section>

      <div className="flex items-center gap-2">
        <div
          className={cx(
            "rounded-xl bg-surface border border-line px-3 py-1.5 text-sm font-medium text-fg shadow-lg whitespace-nowrap transition-all duration-300 ease-out",
            tooltip && !visible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-4 pointer-events-none motion-safe:blur-sm",
          )}
        >
          Talk to Atlas
        </div>
        <button
          ref={opener}
          type="button"
          onClick={openPanel}
          aria-expanded={open}
          aria-controls="atlas-voice"
          aria-label="Talk to ATLAS about Jerson"
          className={cx(
            "flex size-13 cursor-pointer items-center justify-center rounded-2xl border border-line bg-surface shadow-lg shadow-black/15 transition duration-200 ease-out motion-safe:hover:-translate-y-0.5 dark:shadow-black/50",
            visible && "pointer-events-none opacity-0 motion-safe:blur-sm",
          )}
        >
          {/* The mark is drawn for dark backgrounds, so on the white button its colours are flipped. */}
          <Image
            src="/brand/atlas-mark.svg"
            alt=""
            width={24}
            height={24}
            unoptimized
            className="size-3/5 hue-rotate-180 invert dark:hue-rotate-0 dark:invert-0"
          />
        </button>
      </div>
    </div>
  );
}
