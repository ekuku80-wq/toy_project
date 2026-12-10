import { SUBJECTS, weekdayIndexOf, type Routine } from "@/lib/routines";
import type { Subject, Task } from "@/lib/today";

export type CellState = "done" | "missed" | "planned" | "none";
export type RoutineRow = { routineId: string; title: string; subject: Subject; cells: CellState[] };
/** 0 = 흰 칸, 1~3 = 민트 연함·중간·진함 */
export type Tier = 0 | 1 | 2 | 3;

function parse(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(date: string, days: number): string {
  const next = parse(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

/** 그 날짜가 속한 주의 월요일. */
export function weekStart(date: string): string {
  return addDays(date, -weekdayIndexOf(date));
}

export function weekDates(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** "12월 7일 ~ 13일", 달이 바뀌면 "12월 28일 ~ 1월 3일" */
export function weekRangeLabel(start: string): string {
  const a = parse(start);
  const b = parse(addDays(start, 6));
  const first = `${a.getUTCMonth() + 1}월 ${a.getUTCDate()}일`;
  const last =
    a.getUTCMonth() === b.getUTCMonth()
      ? `${b.getUTCDate()}일`
      : `${b.getUTCMonth() + 1}월 ${b.getUTCDate()}일`;
  return `${first} ~ ${last}`;
}

/**
 * 루틴 체크표. 지난 날짜는 실제 만들어진 할 일로, 오늘 이후는 켜진 루틴의 요일로 정한다.
 * (루틴 할 일은 그날 오늘 화면을 열 때 만들어지므로 앞날에는 할 일이 아직 없다.)
 */
export function routineRows(routines: Routine[], tasks: Task[], start: string, today: string): RoutineRow[] {
  const dates = weekDates(start);
  const weekTasks = tasks.filter((t) => t.routineId && t.date >= dates[0] && t.date <= dates[6]);
  const ids = [
    ...routines.filter((r) => r.enabled).map((r) => r.id),
    ...weekTasks.map((t) => t.routineId as string),
  ];

  const rows: RoutineRow[] = [];
  for (const id of new Set(ids)) {
    const routine = routines.find((r) => r.id === id);
    const mine = weekTasks.filter((t) => t.routineId === id);
    const cells = dates.map((date, i): CellState => {
      const day = mine.filter((t) => t.date === date);
      if (date < today) return day.length === 0 ? "none" : day.some((t) => t.done) ? "done" : "missed";
      if (date === today && day.length > 0) return day.some((t) => t.done) ? "done" : "planned";
      return routine?.enabled && routine.days.includes(i) ? "planned" : "none";
    });
    if (cells.every((c) => c === "none")) continue;
    const title = mine[0]?.title ?? routine?.title;
    const subject = mine[0]?.subject ?? routine?.subject;
    if (title === undefined || subject === undefined) continue;
    rows.push({ routineId: id, title, subject, cells });
  }
  return rows;
}

/** 그 주에서 오늘까지의 할 일만 센다. 아직 오지 않은 날에 미리 계획한 할 일은 분모에 넣지 않는다. */
export function weekSummary(tasks: Task[], start: string, today: string) {
  const last = addDays(start, 6) < today ? addDays(start, 6) : today;
  const counted = tasks.filter((t) => t.date >= start && t.date <= last);
  const planned = counted.length;
  const done = counted.filter((t) => t.done).length;
  const bySubject = SUBJECTS.map((subject) => {
    const mine = counted.filter((t) => t.subject === subject);
    return { subject, done: mine.filter((t) => t.done).length, planned: mine.length };
  }).filter((s) => s.planned > 0);
  return { planned, done, percent: planned === 0 ? null : Math.round((done / planned) * 100), bySubject };
}

/** 완료가 없거나 할 일이 없는 날은 0(흰 칸). 못 한 날을 색으로 표시하지 않는다. */
export function dayTier(done: number, planned: number): Tier {
  if (planned === 0 || done === 0) return 0;
  const ratio = done / planned;
  return ratio <= 0.5 ? 1 : ratio < 0.8 ? 2 : 3;
}

/** "2026-12" → 월요일 시작 달력 칸. 앞쪽 빈칸은 null. */
export function monthCells(month: string): (string | null)[] {
  const [y, m] = month.split("-").map(Number);
  const first = `${month}-01`;
  const length = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [
    ...Array.from({ length: weekdayIndexOf(first) }, () => null),
    ...Array.from({ length }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
  ];
}
