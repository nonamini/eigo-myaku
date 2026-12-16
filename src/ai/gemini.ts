export type GeminiErrorKind = 'no_key' | 'invalid_key' | 'rate_limit' | 'network' | 'bad_response' | 'http';

export class GeminiError extends Error {
  constructor(
    readonly kind: GeminiErrorKind,
    message: string,
  ) {
    super(message);
  }
}

export const DEFAULT_MODEL = 'gemini-2.5-flash';
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

interface GeminiRequest {
  apiKey: string;
  model: string;
  prompt: string;
  schema: object;
  fetchImpl?: typeof fetch;
}

/** Call Gemini generateContent with structured JSON output and return the parsed JSON. */
export async function generateJson({ apiKey, model, prompt, schema, fetchImpl }: GeminiRequest): Promise<unknown> {
  if (apiKey.trim() === '') throw new GeminiError('no_key', 'API key is not set');
  const doFetch = fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await doFetch(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.3 },
      }),
    });
  } catch {
    throw new GeminiError('network', 'Network error');
  }
  if (res.status === 429) throw new GeminiError('rate_limit', 'Rate limit reached');
  if (res.status === 400 || res.status === 401 || res.status === 403) {
    throw new GeminiError('invalid_key', `Request rejected (${res.status})`);
  }
  if (!res.ok) throw new GeminiError('http', `HTTP ${res.status}`);

  const body: unknown = await res.json().catch(() => null);
  const text = extractText(body);
  if (text === null) throw new GeminiError('bad_response', 'Empty response');
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new GeminiError('bad_response', 'Response is not valid JSON');
  }
}

function extractText(body: unknown): string | null {
  if (typeof body !== 'object' || body === null) return null;
  const candidates = (body as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates)) return null;
  const first: unknown = candidates[0];
  if (typeof first !== 'object' || first === null) return null;
  const parts = (first as { content?: { parts?: unknown } }).content?.parts;
  if (!Array.isArray(parts)) return null;
  const text = parts
    .map((p: unknown) => (typeof p === 'object' && p !== null && typeof (p as { text?: unknown }).text === 'string' ? (p as { text: string }).text : ''))
    .join('');
  return text === '' ? null : text;
}
