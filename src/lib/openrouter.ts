export interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

const REQUEST_TIMEOUT_MS = 25000;

async function fetchOpenRouter(
  messages: OpenRouterMessage[],
  stream: boolean
): Promise<Response> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL;

  if (!apiKey || !model) {
    throw new Error("OpenRouter API key or model is not configured.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
        "X-Title": "StudyMate AI",
      },
      body: JSON.stringify({
        model,
        messages,
        stream,
        temperature: 0.6,
        max_tokens: 600,
      }),
    });
  } finally {
    clearTimeout(timeout);
  }
}

export async function callOpenRouterStream(
  messages: OpenRouterMessage[]
): Promise<Response> {
  let res = await fetchOpenRouter(messages, true);

  // One quick retry on rate-limit (429) or transient server error (5xx)
  if (!res.ok && (res.status === 429 || res.status >= 500)) {
    res = await fetchOpenRouter(messages, true);
  }

  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    console.error("OpenRouter API error:", res.status, errorText);
    throw new Error(`OpenRouter error ${res.status}`);
  }

  return res;
}

export async function callOpenRouter(
  messages: OpenRouterMessage[]
): Promise<string> {
  const res = await fetchOpenRouter(messages, false);
  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    console.error("OpenRouter API error:", res.status, errorText);
    throw new Error(`OpenRouter error ${res.status}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}
