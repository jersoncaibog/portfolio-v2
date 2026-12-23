// Shared by the voice session and its route, so the session never sends what the route refuses.
export const CHAT_LIMITS = {
  question: 500, // characters
  answer: 6000, // characters
  history: 13, // messages, the newest question included
  sentence: 600, // characters spoken in one go
};
