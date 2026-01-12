import type { Message } from "@/types-interfaces/openai";


async function fetchWithTimeoutRetry(
  url: string,
  init: RequestInit,
  options?: { timeoutMs?: number; retries?: number; backoffMs?: number }
) {
  const timeoutMs = options?.timeoutMs ?? 20000;
  const retries = options?.retries ?? 3;
  const backoffMs = options?.backoffMs ?? 800;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`[HTTP ${res.status}] ${text}`);
      }

      return res;
    } catch (err: any) {
      clearTimeout(timeoutId);
      const isLast = attempt === retries;
      console.warn(`[fetchWithTimeoutRetry] Attempt ${attempt + 1} failed: ${err.message}`);
      if (!isLast)
        await new Promise((r) => setTimeout(r, backoffMs * Math.pow(2, attempt)));
      else throw err;
    }
  }

  throw new Error("Unreachable: all retries failed.");
}


export async function callOpenAi(
  messages: Message[],
  options?: { expectJson?: boolean }
): Promise<string> {
  console.log("[callOpenAi] messages:", JSON.stringify(messages, null, 2));

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("Missing OPENAI_API_KEY.");

  const body: any = {
    model: "gpt-4o-mini",
    messages,
    max_tokens: 300,
    temperature: 0.2,
  };

  // ✅ ONLY enable JSON mode when explicitly needed
  if (options?.expectJson) {
    body.response_format = { type: "json_object" };
  }

  const response = await fetchWithTimeoutRetry(
    "https://api.openai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    },
    { timeoutMs: 20000, retries: 3, backoffMs: 800 }
  );

  const data = await response.json();
  if (data?.error) throw new Error(data.error.message);

  return data.choices[0].message.content;
}


