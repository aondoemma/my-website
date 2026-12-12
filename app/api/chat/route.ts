export const runtime = "nodejs";

type Msg = { role: "user" | "assistant"; content: string };

const SYSTEM =
  "You are Inkwell, a helpful, friendly assistant. The person is usually on a phone, " +
  "so lead with the answer, keep replies tight, and use short paragraphs. " +
  "Use markdown lists or code blocks only when they genuinely help.";

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response("The server is missing GEMINI_API_KEY.", { status: 500 });
  }

  let raw: unknown;
  try {
    raw = (await req.json()).messages;
  } catch {
    return new Response("Bad request.", { status: 400 });
  }
  if (!Array.isArray(raw) || raw.length === 0) {
    return new Response("No messages sent.", { status: 400 });
  }

  const messages: Msg[] = (raw as Msg[])
    .filter(
      (m) =>
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim() !== ""
    )
    .slice(-30)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 20000) }));

  while (messages.length && messages[0].role !== "user") messages.shift();
  if (messages.length === 0) {
    return new Response("No messages sent.", { status: 400 });
  }

  // Gemini calls the assistant role "model".
  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`;

  const upstream = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents,
      generationConfig: { maxOutputTokens: 2048 },
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    return new Response(`Gemini API error (${upstream.status}). ${detail}`.slice(0, 400), {
      status: 502,
    });
  }

  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const body = upstream.body;

  const stream = new ReadableStream({
    async start(controller) {
      const reader = body.getReader();
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const json = line.slice(5).trim();
            if (!json) continue;
            try {
              const evt = JSON.parse(json) as {
                candidates?: {
                  content?: { parts?: { text?: string; thought?: boolean }[] };
                }[];
              };
              const parts = evt.candidates?.[0]?.content?.parts ?? [];
              for (const p of parts) {
                if (p.text && !p.thought) controller.enqueue(encoder.encode(p.text));
              }
            } catch {
              // ignore malformed event lines
            }
          }
        }
      } catch {
        controller.enqueue(encoder.encode("\n\n(Connection lost. Try again.)"));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}