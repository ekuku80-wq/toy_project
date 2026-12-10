export const SUBJECTS = ["국어", "수학", "영어", "과학", "독서", "기타"] as const;
export type Subject = (typeof SUBJECTS)[number];

export const ZONES = ["아침", "오후", "저녁"] as const;
export type Zone = (typeof ZONES)[number];

/** 월요일부터 시작한다. 인덱스 0 = 월, 6 = 일. */
export const WEEKDAY_LABELS = ["월", "화", "수", "목", "금", "토", "일"] as const;

export type Routine = {
  id: string;
  title: string;
  subject: Subject;
  /** 오늘 할 일로 들어갈 시간대 구역. */
  zone: Zone;
  /** 월=0 ... 일=6. 오름차순으로 중복 없이 저장한다. */
  days: number[];
  enabled: boolean;
  /** 마지막으로 오늘 할 일을 만든 날짜(Asia/Seoul, YYYY-MM-DD). 같은 날 다시 만들지 않기 위해 둔다. */
  lastGeneratedDate: string | null;
};

export type RoutineInput = {
  title: string;
  subject: Subject | null;
  zone: Zone;
  days: number[];
};

export type RoutineErrors = Partial<Record<"title" | "subject" | "days", string>>;

export function validateRoutineInput(input: RoutineInput): RoutineErrors {
  const errors: RoutineErrors = {};
  if (input.title.trim() === "") errors.title = "과제명을 적어 주세요.";
  if (input.subject === null) errors.subject = "과목을 골라 주세요.";
  if (input.days.length === 0) errors.days = "요일을 하나 이상 골라 주세요.";
  return errors;
}

export function createRoutine(input: RoutineInput & { subject: Subject }, id: string): Routine {
  return {
    id,
    title: input.title.trim(),
    subject: input.subject,
    zone: input.zone,
    days: normalizeDays(input.days),
    enabled: true,
    lastGeneratedDate: null,
  };
}

export function updateRoutine(
  routine: Routine,
  input: RoutineInput & { subject: Subject },
): Routine {
  return {
    ...routine,
    title: input.title.trim(),
    subject: input.subject,
    zone: input.zone,
    days: normalizeDays(input.days),
  };
}

export function normalizeDays(days: number[]): number[] {
  return [...new Set(days)].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort((a, b) => a - b);
}

/** 7일 모두면 "매일", 아니면 "주 N회". */
export function frequencyLabel(days: number[]): string {
  return days.length === 7 ? "매일" : `주 ${days.length}회`;
}

const seoulDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Asia/Seoul 기준 날짜 키(YYYY-MM-DD). */
export function seoulDateKey(date: Date): string {
  return seoulDateFormat.format(date);
}

/** 날짜 키의 요일. 월=0 ... 일=6. */
export function weekdayIndexOf(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  const sundayFirst = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return (sundayFirst + 6) % 7;
}

/**
 * 해당 날짜에 오늘 할 일로 만들어야 할 루틴.
 * 켜져 있고, 그 요일이 포함되고, 그날 이미 만든 적이 없는 루틴만 고른다.
 * 지난 날짜는 거꾸로 채우지 않으므로 날짜는 항상 "오늘" 하나만 받는다.
 */
export function routinesDueOn(routines: Routine[], dateKey: string): Routine[] {
  const weekday = weekdayIndexOf(dateKey);
  return routines.filter(
    (r) => r.enabled && r.days.includes(weekday) && r.lastGeneratedDate !== dateKey,
  );
}

/** 오늘 할 일을 만든 루틴에 만든 날짜를 기록한다. */
export function markGenerated(routines: Routine[], ids: string[], dateKey: string): Routine[] {
  const done = new Set(ids);
  return routines.map((r) => (done.has(r.id) ? { ...r, lastGeneratedDate: dateKey } : r));
}
