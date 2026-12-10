import { describe, expect, test } from "vitest";

import {
  createRoutine,
  frequencyLabel,
  markGenerated,
  routinesDueOn,
  seoulDateKey,
  updateRoutine,
  validateRoutineInput,
  weekdayIndexOf,
  type Routine,
} from "@/lib/routines";

const base: Routine = {
  id: "r1",
  title: "수학 문제집",
  subject: "수학",
  range: "",
  days: [0, 2, 4],
  enabled: true,
  lastGeneratedDate: null,
};

describe("날짜와 요일", () => {
  test("자정 직후 한국 시간은 UTC 전날이어도 한국 날짜로 나눈다", () => {
    // 2026-12-09 15:30 UTC = 2026-12-10 00:30 KST
    expect(seoulDateKey(new Date("2026-12-09T15:30:00Z"))).toBe("2026-12-10");
  });

  test("요일은 월요일이 0, 일요일이 6이다", () => {
    expect(weekdayIndexOf("2026-12-07")).toBe(0); // 월
    expect(weekdayIndexOf("2026-12-09")).toBe(2); // 수
    expect(weekdayIndexOf("2026-12-13")).toBe(6); // 일
  });
});

describe("routinesDueOn", () => {
  test("월·수·금 루틴은 수요일에 나오고 화요일에는 나오지 않는다", () => {
    expect(routinesDueOn([base], "2026-12-09")).toHaveLength(1);
    expect(routinesDueOn([base], "2026-12-08")).toHaveLength(0);
  });

  test("꺼진 루틴은 나오지 않는다", () => {
    expect(routinesDueOn([{ ...base, enabled: false }], "2026-12-09")).toHaveLength(0);
  });

  test("같은 날 이미 만든 루틴은 다시 나오지 않는다", () => {
    const generated = markGenerated([base], ["r1"], "2026-12-09");
    expect(routinesDueOn(generated, "2026-12-09")).toHaveLength(0);
    expect(routinesDueOn(generated, "2026-12-11")).toHaveLength(1);
  });
});

describe("루틴 만들기와 고치기", () => {
  test("만들 때 공백을 정리하고 요일을 정렬한다", () => {
    const r = createRoutine(
      { title: "  영단어  ", subject: "영어", range: " 30개 ", days: [4, 0, 0, 2] },
      "x",
    );
    expect(r).toMatchObject({ title: "영단어", range: "30개", days: [0, 2, 4], enabled: true });
  });

  test("고쳐도 켜짐 여부와 만든 날짜 기록은 그대로다", () => {
    const before = { ...base, enabled: false, lastGeneratedDate: "2026-12-09" };
    const after = updateRoutine(before, { title: "수학 심화", subject: "수학", range: "", days: [1] });
    expect(after).toMatchObject({ title: "수학 심화", days: [1], enabled: false, lastGeneratedDate: "2026-12-09" });
  });
});

describe("validateRoutineInput", () => {
  test("과제명, 과목, 요일이 비면 각각 안내를 돌려준다", () => {
    expect(validateRoutineInput({ title: " ", subject: null, range: "", days: [] })).toEqual({
      title: "과제명을 적어 주세요.",
      subject: "과목을 골라 주세요.",
      days: "요일을 하나 이상 골라 주세요.",
    });
  });

  test("모두 채우면 오류가 없다", () => {
    expect(validateRoutineInput({ title: "독서", subject: "독서", range: "", days: [1] })).toEqual({});
  });
});

test("빈도 문구는 7일이면 매일, 아니면 주 N회다", () => {
  expect(frequencyLabel([0, 1, 2, 3, 4, 5, 6])).toBe("매일");
  expect(frequencyLabel([0, 2, 4])).toBe("주 3회");
});
