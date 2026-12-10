const KEY = "steady:mom-pin:v1";

type StoredPin = { salt: string; hash: string };

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", data)));
}

function readStored(): StoredPin | null {
  const raw = localStorage.getItem(KEY);
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const { salt, hash } = value as Record<string, unknown>;
    return typeof salt === "string" && typeof hash === "string" ? { salt, hash } : null;
  } catch {
    return null;
  }
}

export function hasPin(): boolean {
  return readStored() !== null;
}

/** PIN 원문은 저장하지 않고, 정할 때마다 새로 만든 salt와 함께 해시만 저장한다. */
export async function savePin(pin: string): Promise<void> {
  if (!isValidPin(pin)) throw new Error("PIN은 숫자 4자리여야 해요.");
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const stored: StoredPin = { salt, hash: await hashPin(pin, salt) };
  localStorage.setItem(KEY, JSON.stringify(stored));
}

export async function verifyPin(pin: string): Promise<boolean> {
  const stored = readStored();
  if (!stored || !isValidPin(pin)) return false;
  return (await hashPin(pin, stored.salt)) === stored.hash;
}
