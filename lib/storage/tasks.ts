import { SUBJECTS, ZONES, type Task } from "@/lib/today";

const KEY = "steady:tasks:v1";
const EMPTY: Task[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedTasks: Task[] = EMPTY;

function isTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null) return false;
  const task = value as Record<string, unknown>;
  return (
    typeof task.id === "string" &&
    typeof task.date === "string" &&
    typeof task.title === "string" &&
    typeof task.memo === "string" &&
    typeof task.done === "boolean" &&
    (typeof task.doneAt === "string" || task.doneAt === null) &&
    (SUBJECTS as readonly unknown[]).includes(task.subject) &&
    (ZONES as readonly unknown[]).includes(task.zone)
  );
}

function parse(raw: string | null): Task[] {
  if (raw === null) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter(isTask) : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function loadTasks(): Task[] {
  return parse(localStorage.getItem(KEY));
}

export function saveTasks(tasks: Task[]): void {
  localStorage.setItem(KEY, JSON.stringify(tasks));
  listeners.forEach((listener) => listener());
}

export function subscribeTasks(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** useSyncExternalStore용: 저장된 값이 같으면 같은 배열 객체를 돌려준다. */
export function getTasksSnapshot(): Task[] {
  const raw = localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedTasks = parse(raw);
  }
  return cachedTasks;
}

export function getServerTasksSnapshot(): Task[] {
  return EMPTY;
}
