/**
 * Minimal Anthropic Messages API client for the browser.
 * The key never leaves the user's device except to go straight to api.anthropic.com.
 */
export class AIError extends Error {
  constructor(
    message: string,
    readonly kind: "auth" | "rate" | "network" | "bad_reply" | "other",
  ) {
    super(message);
  }
}

export interface CompleteOptions {
  apiKey: string;
  model: string;
  system: string;
  prompt: string;
  maxTokens?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export async function complete(o: CompleteOptions): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), o.timeoutMs ?? 30000);
  o.signal?.addEventListener("abort", () => ctrl.abort());
  let res: Response;
  try {
    res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: ctrl.signal,
      headers: {
        "content-type": "application/json",
        "x-api-key": o.apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: o.model,
        max_tokens: o.maxTokens ?? 800,
        system: o.system,
        messages: [{ role: "user", content: o.prompt }],
      }),
    });
  } catch {
    throw new AIError("Couldn't reach the AI service.", "network");
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 401 || res.status === 403) throw new AIError("Your API key was rejected.", "auth");
  if (res.status === 429 || res.status === 529) throw new AIError("The AI service is busy. Try again soon.", "rate");
  if (!res.ok) throw new AIError(`AI request failed (${res.status}).`, "other");
  const body = (await res.json()) as { content?: { type: string; text?: string }[] };
  const text = body.content?.filter((c) => c.type === "text").map((c) => c.text ?? "").join("") ?? "";
  if (!text) throw new AIError("Empty reply from the AI service.", "bad_reply");
  return text;
}
