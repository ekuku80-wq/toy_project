import { DAY_KIND, MAX_NOTE, STICKER_KINDS, type Sticker } from "@/lib/stickers";

const KEY = "steady:stickers:v1";
const EMPTY: Sticker[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedStickers: Sticker[] = EMPTY;

function isSticker(value: unknown): value is Sticker {
  if (typeof value !== "object" || value === null) return false;
  const s = value as Record<string, unknown>;
  return (
    (s.targetType === "task" || s.targetType === "reflection" || s.targetType === "day") &&
    typeof s.targetId === "string" &&
    typeof s.date === "string" &&
    ([...STICKER_KINDS, DAY_KIND] as readonly unknown[]).includes(s.kind) &&
    typeof s.note === "string" &&
    s.note.length <= MAX_NOTE &&
    typeof s.seen === "boolean"
  );
}

/** 깨진 값은 빈 목록으로 보고, 같은 대상이 겹치면 처음 자리에 뒤의 값을 남긴다. */
function parse(raw: string | null): Sticker[] {
  if (raw === null) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return EMPTY;
    const byTarget = new Map<string, Sticker>();
    for (const item of value) {
      if (isSticker(item)) byTarget.set(`${item.targetType}:${item.targetId}`, item);
    }
    return [...byTarget.values()];
  } catch {
    return EMPTY;
  }
}

export function loadStickers(): Sticker[] {
  return parse(localStorage.getItem(KEY));
}

export function saveStickers(stickers: Sticker[]): void {
  localStorage.setItem(KEY, JSON.stringify(stickers));
  listeners.forEach((listener) => listener());
}

export function subscribeStickers(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** useSyncExternalStore용: 저장된 값이 같으면 같은 배열 객체를 돌려준다. */
export function getStickersSnapshot(): Sticker[] {
  const raw = localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedStickers = parse(raw);
  }
  return cachedStickers;
}

export function getServerStickersSnapshot(): Sticker[] {
  return EMPTY;
}
