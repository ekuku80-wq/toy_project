import { expect, test } from "vitest";

import { SAMPLE_PREFIX, buildSampleRecords } from "@/lib/sample-records";

test("예시 데이터는 오늘 이전 2주만 채우고 오늘과 앞날은 건드리지 않는다", () => {
  const { tasks, routines } = buildSampleRecords("2026-12-10");
  const dates = tasks.map((t) => t.date).sort();
  expect(dates[0]).toBe("2026-11-26");
  expect(dates.at(-1)).toBe("2026-12-09");
  expect(routines).toHaveLength(3);
});

test("모든 예시 항목은 지울 수 있게 접두사가 붙고, 완료와 안 함이 섞여 있다", () => {
  const { tasks, routines } = buildSampleRecords("2026-12-10");
  expect(tasks.every((t) => t.id.startsWith(SAMPLE_PREFIX))).toBe(true);
  expect(routines.every((r) => r.id.startsWith(SAMPLE_PREFIX))).toBe(true);
  expect(tasks.some((t) => t.done)).toBe(true);
  expect(tasks.some((t) => !t.done)).toBe(true);
  expect(new Set(tasks.map((t) => t.id)).size).toBe(tasks.length);
});

test("월요일 영단어 루틴 같은 요일 규칙을 따른다(수학은 주말에 없다)", () => {
  const { tasks } = buildSampleRecords("2026-12-10");
  const weekendMath = tasks.filter((t) => t.routineId === "sample-r2" && ["2026-12-05", "2026-12-06"].includes(t.date));
  expect(weekendMath).toEqual([]);
});
