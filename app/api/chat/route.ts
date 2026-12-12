import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

type Msg = { role: "user" | "assistant"; content: string };

const SYSTEM =
  "You are Inkwell, a helpful, friendly assistant. The person is usually on a phone, " +
  "so lead with the answer, keep replies tight, and use short paragraphs. " +
  "Use markdown lists or code blocks only when they genuinely help.";

// Errors from Google that are usually temporary.
const RETRYABLE = new Set([429, 500, 502, 503, 504]);

// Photos arrive as a data URL. The app shrinks them first, so this is a safety limit.
const MAX_IMAGE_CHARS = 3_000_000;

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response("The server is missing GEMINI_API_KEY.", { status: 500 });
  }

  // 1. Who is asking? The app sends the signed-in user's token.
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) {
    return new Response("Please sign in.", { status: 401 });
  }

  const sb = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false },
    }
  );

  const { data: userData, error: userErr } = await sb.auth.getUser(token);
  if (userErr || !userData.user) {
    return new Response("Your login has expired. Please sign in again.", { status: 401 });
  }

  // 2. Check the request itself.
  let raw: unknown;
  let tier: "fast" | "smart" = "fast";
  let image: string | null = null;
  try {
    const body = await req.json();
    raw = body.messages;
    tier = body.tier === "smart" ? "smart" : "fast";
    image = typeof body.image === "string" ? body.image : null;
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

  // Check the photo, if there is one.
  let photo: { mime: string; data: string } | null = null;
  if (image) {
    const head = image.match(/^data:(image\/(?:jpeg|png|webp));base64,/);
    if (!head) {
      return new Response("That image format isn't supported.", { status: 400 });
    }
    const data = image.slice(head[0].length);
    if (data.length > MAX_IMAGE_CHARS) {
      return new Response("That photo is too large. Try a smaller one.", { status: 413 });
    }
    if (!/^[A-Za-z0-9+/=]+$/.test(data)) {
      return new Response("That image could not be read.", { status: 400 });
    }
    photo = { mime: head[1], data };
  }

  // 3. Is this person allowed the model they asked for?
  const { data: plan, error: planErr } = await sb.rpc("my_plan");
  if (planErr) {
    return new Response("Could not check your plan. Please try again.", { status: 500 });
  }
  if (tier === "smart" && plan !== "pro") {
    return new Response("The Smart model is part of the Pro plan.", { status: 403 });
  }

  // 4. Count this message against today's limit.
  const { data: used, error: usageErr } = await sb.rpc("bump_usage");
  if (usageErr) {
    return new Response("Could not check your usage. Please try again.", { status: 500 });
  }
  if (used === -1) {
    return new Response("You've used all of today's messages. Come back tomorrow.", {
      status: 429,
    });
  }
  if (typeof used !== "number" || used < 0) {
    return new Response("Please sign in.", { status: 401 });
  }

  // 5. Ask Gemini. It calls the assistant role "model".
  const fastModel =
    process.env.GEMINI_MODEL_FAST || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const smartModel = process.env.GEMINI_MODEL_SMART || "gemini-3.8-flash";
  const primary = tier === "smart" ? smartModel : fastModel;

  const lastIndex = messages.length - 1;
  const contents = messages.map((m, i) => {
    const parts: Record<string, unknown>[] = [{ text: m.content }];
    // The photo belongs to the newest message, and goes before the words.
    if (photo && i === lastIndex && m.role === "user") {
      parts.unshift({ inlineData: { mimeType: photo.mime, data: photo.data } });
    }
    return { role: m.role === "assistant" ? "model" : "user", parts };
  });

  const payload = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM }] },
    contents,
    generationConfig: { maxOutputTokens: 2048 },
  });

  const ask = (model: string) =>
    fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: payload,
      }
    );

  let fellBack = false;
  let upstream = await ask(primary);

  // Busy? Wait a moment and try the same model once more.
  if (!upstream.ok && RETRYABLE.has(upstream.status)) {
    await new Promise((r) => setTimeout(r, 800));
    upstream = await ask(primary);
  }

  // Still busy? Fall back to the Fast model.
  if (!upstream.ok && RETRYABLE.has(upstream.status) && primary !== fastModel) {
    upstream = await ask(fastModel);
    fellBack = upstream.ok;
  }

  if (!upstream.ok || !upstream.body) {
    if (RETRYABLE.has(upstream.status)) {
      return new Response("Google's AI is busy right now. Please try again in a minute.", {
        status: 503,
      });
    }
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
      if (fellBack) {
        controller.enqueue(
          encoder.encode("*Smart is busy right now, so Fast answered this one.*\n\n")
        );
      }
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