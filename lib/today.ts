import { SUBJECTS, ZONES, type Subject, type Zone } from "@/lib/routines";

export { SUBJECTS, ZONES };
export type { Subject, Zone };

export type Task = {
  id: string;
  /** Asia/Seoul 기준 날짜 (YYYY-MM-DD) */
  date: string;
  title: string;
  subject: Subject;
  zone: Zone;
  memo: string;
  done: boolean;
  /** 완료한 시각(ISO). 완료하지 않았으면 null */
  doneAt: string | null;
  /** 루틴에서 만들어진 할 일이면 그 루틴의 id. 직접 추가했거나 오래된 기록에는 없다. */
  routineId?: string;
};

const seoulDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const seoulLabelFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  weekday: "long",
});

/** Asia/Seoul 기준의 오늘 날짜 키 (YYYY-MM-DD) */
export function seoulDate(now: Date): string {
  return seoulDateFormat.format(now);
}

/** 머리에 보여 줄 날짜. 예: "12월 10일 목요일" */
export function seoulDateLabel(now: Date): string {
  return seoulLabelFormat.format(now);
}

export function summarize(tasks: Task[]) {
  const total = tasks.length;
  const done = tasks.filter((task) => task.done).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { total, done, percent };
}

/** YYYY-MM-DD 날짜에서 by일 뒤(음수면 앞)의 날짜 */
export function addDays(date: string, by: number): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + by);
  return day.toISOString().slice(0, 10);
}

function previousDay(date: string): string {
  return addDays(date, -1);
}

/**
 * 할 일을 하나 이상 완료한 날이 연속으로 며칠인지 센다.
 * 오늘 아직 완료한 게 없으면 어제까지 이어진 일수를 센다.
 */
export function streakDays(tasks: Task[], today: string): number {
  const doneDates = new Set(
    tasks.filter((task) => task.done).map((task) => task.date)
  );
  let cursor = doneDates.has(today) ? today : previousDay(today);
  let count = 0;
  while (doneDates.has(cursor)) {
    count += 1;
    cursor = previousDay(cursor);
  }
  return count;
}

export function newTaskId(): string {
  return typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
