import { useSyncExternalStore } from "react";

import { SUBJECTS, seoulDateKey } from "@/lib/routines";
import type { Task } from "@/lib/tasks";

const KEY = "steady:tasks:v1";
const listeners = new Set<() => void>();

function isTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null) return false;
  const t = value as Record<string, unknown>;
  return (
    typeof t.id === "string" &&
    typeof t.date === "string" &&
    typeof t.title === "string" &&
    typeof t.range === "string" &&
    typeof t.done === "boolean" &&
    (SUBJECTS as readonly unknown[]).includes(t.subject)
  );
}

/** 저장된 문자열을 읽는다. 깨진 값은 빈 목록으로 본다. */
export function parseTasks(raw: string | null): Task[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isTask) : [];
  } catch {
    return [];
  }
}

let cache: { raw: string | null; tasks: Task[] } | null = null;
/** 저장소 쓰기가 막힌 브라우저에서는 이 탭이 열려 있는 동안만 메모리에 둔다. */
let memory: Task[] | null = null;

function readRaw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function getSnapshot(): Task[] {
  if (memory) return memory;
  const raw = readRaw();
  if (!cache || cache.raw !== raw) cache = { raw, tasks: parseTasks(raw) };
  return cache.tasks;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveTasks(next: Task[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    memory = null;
  } catch {
    memory = next;
  }
  listeners.forEach((l) => l());
}

/** 서버 렌더링 중에는 null이다(저장소를 아직 읽지 못함). */
export function useTasks(): Task[] | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

function subscribeClock(listener: () => void) {
  const timer = setInterval(listener, 30_000);
  document.addEventListener("visibilitychange", listener);
  window.addEventListener("focus", listener);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", listener);
    window.removeEventListener("focus", listener);
  };
}

/** 서울 기준 오늘 날짜. 자정이 지나면 탭으로 돌아오거나 30초 안에 바뀐다. */
export function useToday(): string | null {
  return useSyncExternalStore(
    subscribeClock,
    () => seoulDateKey(new Date()),
    () => null,
  );
}
