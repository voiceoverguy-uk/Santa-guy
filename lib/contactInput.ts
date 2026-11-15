export const CONTACT_LIMITS = { name: 100, email: 254, reason: 200, message: 5000, website: 200 };
const MAX_BODY_BYTES = 24 * 1024;

export class ContactInputError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

export async function readContactInput(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
    throw new ContactInputError("Request body is too large.", 413);
  }
  const reader = request.body?.getReader();
  if (!reader) throw new ContactInputError("A JSON object is required.");
  let text = "";
  let size = 0;
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new ContactInputError("Request body is too large.", 413);
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  let body;
  try { body = JSON.parse(text); }
  catch { throw new ContactInputError("Malformed JSON request."); }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ContactInputError("A JSON object is required.");
  }
  for (const [field, max] of Object.entries(CONTACT_LIMITS)) {
    if (field === "website" && body[field] === undefined) continue;
    if (typeof body[field] !== "string" || body[field].length > max) {
      throw new ContactInputError(`${field} must be a string of at most ${max} characters.`);
    }
    body[field] = body[field].trim();
    if (field !== "website" && !body[field]) {
      throw new ContactInputError("All fields are required.");
    }
  }
  return body as { name: string; email: string; reason: string; message: string; website?: string };
}

// Lazy eviction on every request; cap live keys to bound memory under IP churn.
export class ContactRateLimiter {
  private entries = new Map<string, { count: number; resetTime: number }>();
  constructor(private now = Date.now) {}
  get size() { return this.entries.size; }
  isLimited(ip: string) {
    const now = this.now();
    for (const [key, entry] of this.entries) {
      if (now >= entry.resetTime) this.entries.delete(key);
    }
    const entry = this.entries.get(ip);
    if (entry) return ++entry.count > 5;
    if (this.entries.size >= 10000) return true;
    this.entries.set(ip, { count: 1, resetTime: now + 60 * 60 * 1000 });
    return false;
  }
}
