import { expect, test } from "vitest";

import {
  buildReflection,
  EMPTY_DRAFT,
  MAX_TEXT,
  missingFields,
  monthDayLabel,
  reflectionOn,
  toDraft,
  upsertReflection,
  type Reflection,
} from "@/lib/reflections";

const full = { focus: 4, understanding: 3, mood: 5, good: "끝까지 했다", next: "" } as const;
const reflection = (over: Partial<Reflection> = {}): Reflection => ({ date: "2026-12-10", ...full, ...over });

test("빈 입력은 선택이 아닌 네 항목이 모두 빠진 것으로 본다", () => {
  expect(missingFields(EMPTY_DRAFT)).toEqual(["집중", "이해", "기분", "잘한 점"]);
});

test("내일 더 신경 쓸 점은 비워도 된다", () => {
  expect(missingFields({ ...full, next: "" })).toEqual([]);
});

test("공백뿐인 잘한 점은 빈 것으로 본다", () => {
  expect(missingFields({ ...full, good: "   " })).toEqual(["잘한 점"]);
});

test("다 채우면 앞뒤 공백을 지우고 글자 수를 제한해 Reflection을 만든다", () => {
  const built = buildReflection("2026-12-10", { ...full, good: `  ${"가".repeat(MAX_TEXT + 5)} `, next: " 내일은 천천히 " });
  expect(built?.good).toHaveLength(MAX_TEXT);
  expect(built?.next).toBe("내일은 천천히");
  expect(built?.date).toBe("2026-12-10");
});

test("비어 있는 항목이 있으면 만들지 않는다", () => {
  expect(buildReflection("2026-12-10", { ...full, mood: null })).toBeNull();
});

test("같은 날짜로 저장하면 하나만 남고 바뀐 값으로 보인다", () => {
  const first = upsertReflection([], reflection());
  const second = upsertReflection(first, reflection({ focus: 1, good: "고쳤다" }));
  expect(second).toHaveLength(1);
  expect(reflectionOn(second, "2026-12-10")).toMatchObject({ focus: 1, good: "고쳤다" });
});

test("다른 날짜의 기록은 그대로 둔다", () => {
  const list = upsertReflection([reflection({ date: "2026-12-09" })], reflection());
  expect(list.map((r) => r.date).sort()).toEqual(["2026-12-09", "2026-12-10"]);
});

test("저장한 기록은 입력 상태로 되돌려 다시 열 수 있다", () => {
  expect(toDraft(reflection())).toEqual(full);
  expect(toDraft(undefined)).toEqual(EMPTY_DRAFT);
});

test("날짜는 월과 일로 줄여 보여 준다", () => {
  expect(monthDayLabel("2026-12-05")).toBe("12월 5일");
});
