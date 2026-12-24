// Every welcome starts with this. It is recorded, so it is heard at once while the rest is made.
export const HELLO = "Hi, I'm ATLAS, Jerson's personal AI assistant.";

// For when Claude can't write a welcome in time.
export const PLAIN_WELCOME = `${HELLO} I can save you some scrolling and tell you about his skills, experience and projects.`;

// What ATLAS says without asking Claude, recorded in public/voice/ by scripts/record-lines.mjs.
export const VOICE_LINES = {
  hello: HELLO,
  busy: "That's a lot of questions at once. Try me again in a few minutes.",
  sorry: "Sorry, I can't answer right now. You can email him instead.",
};
