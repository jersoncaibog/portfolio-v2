import Anthropic from "@anthropic-ai/sdk";
import { ATLAS_PROMPT, exampleProjects } from "@/lib/atlas-prompt";
import { CHAT_LIMITS } from "@/lib/chat-limits";
import { fromThisSite, rateLimit } from "@/lib/rate-limit";

// The hard $10 a month cap is the spend limit on this key's workspace in the Claude Console: once it
// is reached the API refuses the call, and visitors get the "unavailable" reply. See the README.
const MODEL = "claude-haiku-5-5";

export const maxDuration = 30;

// The workspace limit is what stops the bill; this only slows down spam.
const tooMany = rateLimit(30);

// Returns the conversation, or null if it isn't one our own chat panel would send.
function parseMessages(body: unknown): Anthropic.MessageParam[] | null {
  const raw = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > CHAT_LIMITS.history) return null;

  const messages: Anthropic.MessageParam[] = [];
  for (const m of raw) {
    if (m?.role !== "user" && m?.role !== "assistant") return null;
    if (typeof m.content !== "string" || !m.content.trim()) return null;
    if (m.content.length > (m.role === "user" ? CHAT_LIMITS.question : CHAT_LIMITS.answer)) return null;
    messages.push({ role: m.role, content: m.content });
  }
  return messages[0].role === "user" && messages[messages.length - 1].role === "user" ? messages : null;
}

const fail = (error: "invalid" | "busy" | "unavailable", status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  if (!fromThisSite(request)) return fail("invalid", 403);

  const messages = parseMessages(await request.json().catch(() => null));
  if (!messages) return fail("invalid", 400);

  if (tooMany(request)) return fail("busy", 429);

  try {
    const client = new Anthropic({ maxRetries: 1, timeout: 25_000 });
    // Resolves once Claude starts to answer, so a refused key or a reached cap lands in the catch.
    const events = await client.messages.create(
      {
        model: MODEL,
        max_tokens: 1024,
        output_config: { effort: "low" },
        system: [
          // The same for every visitor, so it is cached and costs a tenth when read again.
          { type: "text", text: ATLAS_PROMPT, cache_control: { type: "ephemeral" } },
          { type: "text", text: `Today is ${new Date().toISOString().slice(0, 10)}. ${exampleProjects(String(messages[messages.length - 1].content))}` },
        ],
        messages,
        stream: true,
      },
      { signal: request.signal },
    );

    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const event of events) {
            if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
              controller.enqueue(encoder.encode(event.delta.text));
            }
          }
          controller.close();
        } catch (error) {
          if (!request.signal.aborted) console.error("ATLAS chat stopped mid-answer:", error);
          controller.error(error);
        }
      },
      cancel() {
        events.controller.abort();
      },
    });
    return new Response(body, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof Anthropic.APIError) console.error(`ATLAS chat: Claude API ${error.status}`, error.message);
    else console.error("ATLAS chat failed:", error);
    return fail("unavailable", 503);
  }
}
