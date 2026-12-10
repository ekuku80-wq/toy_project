import { SCORES, type Reflection } from "@/lib/reflections";

const KEY = "steady:reflections:v1";
const EMPTY: Reflection[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedReflections: Reflection[] = EMPTY;

function isScore(value: unknown): boolean {
  return (SCORES as readonly unknown[]).includes(value);
}

function isReflection(value: unknown): value is Reflection {
  if (typeof value !== "object" || value === null) return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.date === "string" &&
    typeof r.good === "string" &&
    typeof r.next === "string" &&
    isScore(r.focus) &&
    isScore(r.understanding) &&
    isScore(r.mood)
  );
}

/** 깨진 값은 빈 목록으로 보고, 같은 날짜가 겹치면 뒤의 것만 남긴다. */
function parse(raw: string | null): Reflection[] {
  if (raw === null) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return EMPTY;
    const byDate = new Map<string, Reflection>();
    for (const item of value) if (isReflection(item)) byDate.set(item.date, item);
    return [...byDate.values()];
  } catch {
    return EMPTY;
  }
}

export function loadReflections(): Reflection[] {
  return parse(localStorage.getItem(KEY));
}

export function saveReflections(reflections: Reflection[]): void {
  localStorage.setItem(KEY, JSON.stringify(reflections));
  listeners.forEach((listener) => listener());
}

export function subscribeReflections(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** useSyncExternalStore용: 저장된 값이 같으면 같은 배열 객체를 돌려준다. */
export function getReflectionsSnapshot(): Reflection[] {
  const raw = localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedReflections = parse(raw);
  }
  return cachedReflections;
}

export function getServerReflectionsSnapshot(): Reflection[] {
  return EMPTY;
}
