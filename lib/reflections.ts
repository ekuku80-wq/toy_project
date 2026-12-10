export const SCORES = [1, 2, 3, 4, 5] as const;
export type Score = (typeof SCORES)[number];

export const MOODS = ["😣", "😐", "🙂", "😊", "😄"] as const;
export const MOOD_LABELS = ["많이 힘들어요", "그저 그래요", "괜찮아요", "좋아요", "아주 좋아요"] as const;

export const MAX_TEXT = 100;

/** 하루에 하나. date는 Asia/Seoul 기준 "YYYY-MM-DD"다. */
export type Reflection = {
  date: string;
  focus: Score;
  understanding: Score;
  mood: Score;
  good: string;
  next: string;
};

/** 아직 다 채우지 않은 입력 */
export type ReflectionDraft = {
  focus: Score | null;
  understanding: Score | null;
  mood: Score | null;
  good: string;
  next: string;
};

export const EMPTY_DRAFT: ReflectionDraft = {
  focus: null,
  understanding: null,
  mood: null,
  good: "",
  next: "",
};

export function toDraft(reflection: Reflection | undefined): ReflectionDraft {
  if (!reflection) return EMPTY_DRAFT;
  const { focus, understanding, mood, good, next } = reflection;
  return { focus, understanding, mood, good, next };
}

/** 저장하려면 채워야 하는데 비어 있는 항목 이름. "내일 더 신경 쓸 점"은 선택이라 빠진다. */
export function missingFields(draft: ReflectionDraft): string[] {
  const missing: string[] = [];
  if (draft.focus === null) missing.push("집중");
  if (draft.understanding === null) missing.push("이해");
  if (draft.mood === null) missing.push("기분");
  if (draft.good.trim() === "") missing.push("잘한 점");
  return missing;
}

/** 다 채워진 입력만 Reflection으로 바꾼다. 비어 있으면 null. */
export function buildReflection(date: string, draft: ReflectionDraft): Reflection | null {
  if (missingFields(draft).length > 0) return null;
  const { focus, understanding, mood } = draft;
  if (focus === null || understanding === null || mood === null) return null;
  return {
    date,
    focus,
    understanding,
    mood,
    good: draft.good.trim().slice(0, MAX_TEXT),
    next: draft.next.trim().slice(0, MAX_TEXT),
  };
}

export function reflectionOn(list: Reflection[], date: string): Reflection | undefined {
  return list.find((r) => r.date === date);
}

/** "2026-12-10" → "12월 10일" */
export function monthDayLabel(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${month}월 ${day}일`;
}

/** 같은 날짜가 있으면 바꾸고 없으면 더한다. 날짜당 하나만 남는다. */
export function upsertReflection(list: Reflection[], next: Reflection): Reflection[] {
  return [...list.filter((r) => r.date !== next.date), next];
}
