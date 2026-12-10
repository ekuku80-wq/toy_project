import type { Subject } from "@/lib/routines";

export type Task = {
  id: string;
  date: string;
  subject: Subject;
  title: string;
  range: string;
  done: boolean;
};

export type TaskInput = Pick<Task, "date" | "subject" | "title" | "range">;

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function parse(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(date: string, days: number): string {
  const next = parse(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

/** "2026-12-10" → "12월 10일 목요일" */
export function formatDateHeading(date: string): string {
  const d = parse(date);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${WEEKDAYS[d.getUTCDay()]}요일`;
}

export function tasksOn(tasks: Task[], date: string): Task[] {
  return tasks.filter((t) => t.date === date);
}

export function progress(tasks: Task[], date: string) {
  const day = tasksOn(tasks, date);
  const done = day.filter((t) => t.done).length;
  const total = day.length;
  return {
    total,
    done,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
    allDone: total > 0 && done === total,
  };
}

export function addTask(tasks: Task[], input: TaskInput, id: string): Task[] {
  return [...tasks, { ...input, id, done: false }];
}

export function toggleTask(tasks: Task[], id: string): Task[] {
  return tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
}

export function updateTask(
  tasks: Task[],
  id: string,
  patch: Partial<Pick<Task, "subject" | "title" | "range">>,
): Task[] {
  return tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));
}

export function removeTask(tasks: Task[], id: string): Task[] {
  return tasks.filter((t) => t.id !== id);
}

/** 같은 과목에서 이전에 쓴 과제명을 중복 없이 최근 순으로 돌려준다. */
export function recentTitles(tasks: Task[], subject: Subject): string[] {
  const seen = new Set<string>();
  for (let i = tasks.length - 1; i >= 0; i--) {
    if (tasks[i].subject === subject) seen.add(tasks[i].title);
  }
  return [...seen];
}

/** crypto.randomUUID는 HTTP(보안 컨텍스트가 아닌 주소)에서는 없으므로 대체값을 둔다. */
export function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
