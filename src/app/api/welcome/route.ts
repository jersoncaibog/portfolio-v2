import Anthropic from "@anthropic-ai/sdk";
import { WELCOME_PROMPT, welcomeFacts } from "@/lib/atlas-prompt";
import { fromThisSite, rateLimit } from "@/lib/rate-limit";

// Writes a new welcome for a visitor's first page load. Same key and monthly cap as the chat; without
// an answer the panel says its own short hello. Sonnet, because it sounds more natural than Haiku here.
const MODEL = "claude-sonnet-5-6";
const LONGEST = 300; // characters, what fits the panel

export const maxDuration = 15;

const tooMany = rateLimit(30);

export async function POST(request: Request) {
  if (!fromThisSite(request)) return new Response(null, { status: 403 });
  if (tooMany(request)) return new Response(null, { status: 429 });

  try {
    const client = new Anthropic({ maxRetries: 0, timeout: 8_000 });
    const message = await client.messages.create(
      {
        model: MODEL,
        max_tokens: 1024,
        output_config: { effort: "low" },
        system: WELCOME_PROMPT,
        messages: [{ role: "user", content: welcomeFacts() }],
      },
      { signal: request.signal },
    );
    const text = message.content
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("")
      .replace(/\s+/g, " ")
      .trim();
    if (message.stop_reason !== "end_turn" || !text || text.length > LONGEST) {
      throw new Error(`Unusable welcome (${message.stop_reason}, ${text.length} characters)`);
    }
    return Response.json({ text }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (!request.signal.aborted) console.error("ATLAS welcome failed:", error);
    return new Response(null, { status: 503 });
  }
}
