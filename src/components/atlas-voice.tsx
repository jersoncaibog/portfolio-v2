"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { buildFace, createMotion, type Mood } from "@/lib/atlas-face";
import { type Phase, VoiceSession, type VoiceState } from "@/lib/voice-session";
import { CloseIcon } from "./icons";
import { cx } from "./ui";

const FACE = 208; // px

const MOODS: Record<Phase, Mood> = { listening: "listen", thinking: "think", speaking: "speak", paused: "pause" };
const LABELS: Record<Phase, string> = { listening: "Listening", thinking: "Thinking", speaking: "Speaking", paused: "Tap to talk" };
const TAPS: Record<Phase, string> = {
  listening: "Send what I said",
  thinking: "Stop and listen",
  speaking: "Stop and listen",
  paused: "Talk to ATLAS",
};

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
  const [shown, setShown] = useState(false); // stays true until the closing animation is over
  const [voice, setVoice] = useState<VoiceState>({ phase: "paused", caption: "", notice: false });
  const [tooltip, setTooltip] = useState(false);
  const session = useRef<VoiceSession | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const face = useRef<HTMLButtonElement>(null);
  const [level] = useState(() => () => session.current?.level() ?? 0);
  const [faceReady, setFaceReady] = useState(false);
  const pendingStart = useRef(false);

  useEffect(() => () => session.current?.sleep(), []);

  // Show "Talk to Atlas" tooltip 3 seconds after page load, hide after 4 more seconds or on open.
  useEffect(() => {
    const show = setTimeout(() => setTooltip(true), 3000);
    const hide = setTimeout(() => setTooltip(false), 7000);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, []);
  useEffect(() => { if (open) setTooltip(false); }, [open]);

  // The 3D drawing stops once the closing animation (300 ms) is over.
  useEffect(() => {
    if (open) return;
    const timer = setTimeout(() => setShown(false), 300);
    return () => clearTimeout(timer);
  }, [open]);

  const start = () => {
    track("atlas_opened");
    session.current ??= new VoiceSession(email, setVoice);
    session.current.unlock();
    pendingStart.current = true;
    setFaceReady(false);
    setShown(true);
    setOpen(true);
  };

  // Start speaking only after the 3D face has drawn its first frame.
  useEffect(() => {
    if (faceReady && pendingStart.current) {
      pendingStart.current = false;
      session.current?.start();
    }
  }, [faceReady]);

  useEffect(() => {
    if (!open) return;
    const back = opener.current;
    face.current?.focus({ preventScroll: true });
    let holding = false;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); return; }
      // Hold spacebar or Enter to talk (push-to-talk).
      if ((e.key === " " || e.key === "Enter") && !e.repeat && !holding) {
        e.preventDefault();
        holding = true;
        session.current?.tap();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if ((e.key === " " || e.key === "Enter") && holding) {
        e.preventDefault();
        holding = false;
        // Send what was heard by stopping recognition.
        session.current?.tap();
      }
    };
    // Never listens in a tab nobody is looking at.
    const onHide = () => {
      if (document.hidden) session.current?.sleep();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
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
        inert={!open}
        className={cx(
          "absolute right-0 bottom-0 flex w-72 origin-bottom-right flex-col items-center rounded-3xl border border-line bg-surface px-5 pt-5 pb-4 text-center shadow-xl shadow-black/10 transition dark:shadow-black/40 duration-300 ease-out",
          !open && "pointer-events-none opacity-0 motion-safe:scale-50",
        )}
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close ATLAS"
          className="absolute top-3 right-3 z-10 flex size-9 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          <CloseIcon size={18} />
        </button>

        <button
          ref={face}
          type="button"
          onClick={() => session.current?.tap()}
          aria-label={TAPS[voice.phase]}
          title={TAPS[voice.phase]}
          style={{ width: FACE, height: FACE }}
          className="flex cursor-pointer rounded-full focus-visible:outline-line-strong"
        >
          {shown && <Face phase={voice.phase} level={level} onReady={() => setFaceReady(true)} />}
        </button>

        <p key={voice.phase} className="menu-row mt-2 text-xs text-subtle">
          {/* A notice says itself what to do. */}
          {voice.notice ? "\u00a0" : LABELS[voice.phase]}
        </p>
        {/* What is being said, for a noisy room or a muted phone. Two lines are kept free for it. */}
        <p
          role={voice.notice ? "status" : undefined}
          className={cx("mt-1.5 min-h-10 text-sm leading-5 wrap-anywhere", voice.phase !== "speaking" && "text-muted")}
        >
          {voice.caption}
        </p>
        <p className="mt-3 text-xs text-subtle">
          AI, can make mistakes.{" "}
          <a href={`mailto:${email}`} className="text-muted underline decoration-line-strong underline-offset-3 transition-colors hover:decoration-fg">
            Email Jerson
          </a>
        </p>
      </section>

      <div className="flex items-center gap-3">
        <div
          className={cx(
            "rounded-xl bg-surface border border-line px-3 py-1.5 text-sm text-fg shadow-lg whitespace-nowrap transition-all duration-300 ease-out",
            tooltip && !open ? "opacity-100 translate-x-0" : "opacity-0 translate-x-4 pointer-events-none",
          )}
        >
          Talk to Atlas
        </div>
        <button
          ref={opener}
          type="button"
          onClick={start}
          aria-expanded={open}
          aria-controls="atlas-voice"
          aria-label="Talk to ATLAS about Jerson"
          className={cx(
            "flex size-13 cursor-pointer items-center justify-center rounded-2xl border border-line bg-surface shadow-lg shadow-black/15 transition duration-200 ease-out motion-safe:hover:-translate-y-0.5 dark:shadow-black/50",
            open && "pointer-events-none opacity-0",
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
