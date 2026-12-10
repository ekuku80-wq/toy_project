import { describe, expect, test } from "vitest";

import { seoulDate, streakDays, summarize, type Task } from "@/lib/today";

function task(overrides: Partial<Task>): Task {
  return {
    id: crypto.randomUUID(),
    date: "2026-12-10",
    title: "수학 익힘책",
    subject: "수학",
    zone: "아침",
    memo: "",
    done: false,
    doneAt: null,
    ...overrides,
  };
}

describe("seoulDate", () => {
  test("UTC 자정 직전이라도 서울은 이미 다음 날이다", () => {
    expect(seoulDate(new Date("2026-12-09T15:30:00Z"))).toBe("2026-12-10");
  });

  test("서울 자정 직전에는 아직 같은 날이다", () => {
    expect(seoulDate(new Date("2026-12-10T14:59:00Z"))).toBe("2026-12-10");
  });
});

describe("summarize", () => {
  test("8개 중 5개를 완료하면 완료율은 63%다", () => {
    const tasks = [
      ...Array.from({ length: 5 }, () => task({ done: true })),
      ...Array.from({ length: 3 }, () => task({ done: false })),
    ];

    expect(summarize(tasks)).toEqual({ total: 8, done: 5, percent: 63 });
  });

  test("할 일이 없으면 완료율은 0%다", () => {
    expect(summarize([])).toEqual({ total: 0, done: 0, percent: 0 });
  });
});

describe("streakDays", () => {
  const today = "2026-12-10";

  test("오늘 완료한 할 일이 있으면 오늘부터 연속된 날을 센다", () => {
    const tasks = [
      task({ date: "2026-12-10", done: true }),
      task({ date: "2026-12-09", done: true }),
      task({ date: "2026-12-08", done: true }),
      task({ date: "2026-12-06", done: true }),
    ];

    expect(streakDays(tasks, today)).toBe(3);
  });

  test("오늘 아직 완료한 게 없어도 어제까지 이어졌다면 어제까지의 일수를 센다", () => {
    const tasks = [
      task({ date: "2026-12-10", done: false }),
      task({ date: "2026-12-09", done: true }),
      task({ date: "2026-12-08", done: true }),
    ];

    expect(streakDays(tasks, today)).toBe(2);
  });

  test("완료한 날이 하루도 없으면 0이다", () => {
    expect(streakDays([task({ done: false })], today)).toBe(0);
  });

  test("같은 날 여러 개를 완료해도 하루로 센다", () => {
    const tasks = [
      task({ date: "2026-12-10", done: true }),
      task({ date: "2026-12-10", done: true }),
    ];

    expect(streakDays(tasks, today)).toBe(1);
  });

  test("월 경계를 넘어서도 연속으로 센다", () => {
    const tasks = [
      task({ date: "2026-12-01", done: true }),
      task({ date: "2026-11-30", done: true }),
      task({ date: "2026-11-29", done: true }),
    ];

    expect(streakDays(tasks, "2026-12-01")).toBe(3);
  });
});
