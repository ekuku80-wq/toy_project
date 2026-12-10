import { describe, expect, test } from "vitest";

import { addDays, dayTier, monthCells, routineRows, weekRangeLabel, weekStart, weekSummary } from "@/lib/records";
import type { Routine } from "@/lib/routines";
import type { Task } from "@/lib/today";

// 오늘은 2026-12-10(목). 그 주 월요일은 12-07.
const TODAY = "2026-12-10";
const task = (over: Partial<Task> & Pick<Task, "id" | "date">): Task => ({
  title: "수학 문제집",
  subject: "수학",
  zone: "아침",
  memo: "",
  done: false,
  doneAt: null,
  ...over,
});
const routine = (over: Partial<Routine> & Pick<Routine, "id">): Routine => ({
  title: "영단어 외우기",
  subject: "영어",
  zone: "아침",
  days: [0, 1, 2, 3, 4, 5, 6],
  enabled: true,
  lastGeneratedDate: null,
  ...over,
});

describe("주 계산은 월요일에 시작한다", () => {
  test("어느 요일이든 그 주 월요일을 돌려준다", () => {
    expect(weekStart("2026-12-10")).toBe("2026-12-07");
    expect(weekStart("2026-12-07")).toBe("2026-12-07");
    expect(weekStart("2026-12-13")).toBe("2026-12-07");
  });

  test("날짜 더하기는 달과 해를 넘긴다", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-12-07", -7)).toBe("2026-11-30");
  });

  test("주 범위 라벨은 달이 바뀌면 달을 다시 쓴다", () => {
    expect(weekRangeLabel("2026-12-07")).toBe("12월 7일 ~ 13일");
    expect(weekRangeLabel("2026-12-28")).toBe("12월 28일 ~ 1월 3일");
  });
});

describe("루틴 체크표", () => {
  const eng = routine({ id: "r1" });

  test("월요일 영단어 루틴을 완료하면 영단어-월 칸이 완료다", () => {
    const tasks = [task({ id: "a", date: "2026-12-07", routineId: "r1", subject: "영어", title: "영단어 외우기", done: true })];
    const [row] = routineRows([eng], tasks, "2026-12-07", TODAY);
    expect(row.title).toBe("영단어 외우기");
    expect(row.cells[0]).toBe("done");
  });

  test("지난 날 못 한 칸은 안 함, 오늘 미완료와 앞으로의 요일은 예정, 요일이 아니면 빈칸이다", () => {
    const mwf = routine({ id: "r2", title: "독서", subject: "독서", days: [0, 2, 4] });
    const tasks = [
      task({ id: "a", date: "2026-12-07", routineId: "r2", done: true }),
      task({ id: "b", date: "2026-12-09", routineId: "r2", done: false }),
    ];
    const [row] = routineRows([mwf], tasks, "2026-12-07", TODAY);
    expect(row.cells).toEqual(["done", "none", "missed", "none", "planned", "none", "none"]);
  });

  test("오늘 루틴 할 일이 아직 미완료면 안 함이 아니라 예정이다", () => {
    const tasks = [task({ id: "a", date: TODAY, routineId: "r1", done: false })];
    const [row] = routineRows([routine({ id: "r1" })], tasks, "2026-12-07", TODAY);
    expect(row.cells[3]).toBe("planned");
  });

  test("루틴을 만들기 전 지난 날짜는 거꾸로 채우지 않고 빈칸이다", () => {
    const tasks = [task({ id: "a", date: "2026-12-09", routineId: "r1", done: true })];
    const [row] = routineRows([routine({ id: "r1" })], tasks, "2026-12-07", TODAY);
    expect(row.cells.slice(0, 2)).toEqual(["none", "none"]);
  });

  test("꺼졌거나 지워진 루틴도 그 주에 할 일이 있었으면 행이 남고, 앞날은 예정이 아니다", () => {
    const off = routine({ id: "r3", enabled: false });
    const tasks = [
      task({ id: "a", date: "2026-12-08", routineId: "r3", done: true }),
      task({ id: "b", date: "2026-12-09", routineId: "gone", done: false }),
    ];
    const rows = routineRows([off], tasks, "2026-12-07", TODAY);
    expect(rows.map((r) => r.routineId).sort()).toEqual(["gone", "r3"]);
    expect(rows.find((r) => r.routineId === "r3")!.cells[5]).toBe("none");
  });

  test("루틴에서 오지 않은 할 일은 체크표에 행을 만들지 않는다", () => {
    const rows = routineRows([], [task({ id: "a", date: "2026-12-08", done: true })], "2026-12-07", TODAY);
    expect(rows).toEqual([]);
  });
});

describe("주간 요약", () => {
  const tasks = [
    task({ id: "1", date: "2026-12-07", done: true }),
    task({ id: "2", date: "2026-12-08", done: true, subject: "영어" }),
    task({ id: "3", date: "2026-12-09", done: false, subject: "영어" }),
    task({ id: "4", date: TODAY, done: false }),
    task({ id: "5", date: "2026-12-11", done: false }), // 내일 계획은 세지 않는다
  ];

  test("이번 주는 오늘까지의 할 일만 센다", () => {
    const s = weekSummary(tasks, "2026-12-07", TODAY);
    expect(s).toMatchObject({ planned: 4, done: 2, percent: 50 });
  });

  test("과목별 완료/계획을 과목 순서대로 돌려주고 할 일 없는 과목은 뺀다", () => {
    const s = weekSummary(tasks, "2026-12-07", TODAY);
    expect(s.bySubject).toEqual([
      { subject: "수학", done: 1, planned: 2 },
      { subject: "영어", done: 1, planned: 2 },
    ]);
  });

  test("지난주는 그 주 전체를 세고, 할 일이 없으면 완료율이 null이다", () => {
    expect(weekSummary(tasks, "2026-11-30", TODAY).percent).toBeNull();
    const past = [task({ id: "p", date: "2026-12-06", done: true })];
    expect(weekSummary(past, "2026-11-30", TODAY)).toMatchObject({ planned: 1, done: 1, percent: 100 });
  });
});

describe("월간 달력", () => {
  test("8개 중 6개 완료(75%)는 중간 농도다", () => {
    expect(dayTier(6, 8)).toBe(2);
  });

  test("농도 경계: 50%는 연함, 80%는 진함, 완료가 없거나 할 일이 없으면 흰 칸", () => {
    expect(dayTier(1, 2)).toBe(1);
    expect(dayTier(1, 8)).toBe(1);
    expect(dayTier(4, 5)).toBe(3);
    expect(dayTier(8, 8)).toBe(3);
    expect(dayTier(0, 5)).toBe(0);
    expect(dayTier(0, 0)).toBe(0);
  });

  test("달력은 월요일 시작이라 2026년 12월은 앞에 빈칸 1개(화요일 1일)다", () => {
    const cells = monthCells("2026-12");
    expect(cells.slice(0, 3)).toEqual([null, "2026-12-01", "2026-12-02"]);
    expect(cells.filter(Boolean)).toHaveLength(31);
    expect(cells.at(-1)).toBe("2026-12-31");
  });
});
