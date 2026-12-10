"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

import { SUBJECTS, ZONES, type Routine } from "@/lib/routines";

export const ROUTINES_STORAGE_KEY = "steady.routines.v1";

const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(ROUTINES_STORAGE_KEY);
  } catch {
    return null;
  }
}

type StoredRoutine = Omit<Routine, "zone"> & { zone?: unknown };

function isRoutine(value: unknown): value is StoredRoutine {
  if (typeof value !== "object" || value === null) return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    typeof r.title === "string" &&
    typeof r.enabled === "boolean" &&
    (SUBJECTS as readonly unknown[]).includes(r.subject) &&
    (r.zone === undefined || (ZONES as readonly unknown[]).includes(r.zone)) &&
    Array.isArray(r.days) &&
    r.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) &&
    (r.lastGeneratedDate === null || typeof r.lastGeneratedDate === "string")
  );
}

export function parseRoutines(raw: string | null): Routine[] {
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // 시간대가 없던 이전 기록은 아침으로 본다.
    return parsed.filter(isRoutine).map((r) => ({ ...r, zone: r.zone ?? "아침" }) as Routine);
  } catch {
    return [];
  }
}

export function loadRoutines(): Routine[] {
  return parseRoutines(readRaw());
}

export function saveRoutines(routines: Routine[]) {
  try {
    window.localStorage.setItem(ROUTINES_STORAGE_KEY, JSON.stringify(routines));
  } catch {
    // 저장 공간이 막혀 있으면 이번 변경은 화면에만 남지 않는다.
  }
  listeners.forEach((l) => l());
}

/** 서버 렌더링에서는 `loaded`가 false라서 목록 대신 불러오는 중 상태를 보여 줄 수 있다. */
export function useRoutines() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => undefined);
  const loaded = raw !== undefined;
  const routines = useMemo(() => parseRoutines(raw ?? null), [raw]);

  const update = useCallback((change: (current: Routine[]) => Routine[]) => {
    saveRoutines(change(parseRoutines(readRaw())));
  }, []);

  return { routines, loaded, update };
}
