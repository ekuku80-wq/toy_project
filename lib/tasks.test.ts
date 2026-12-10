import { describe, expect, test, vi } from "vitest";

import { seoulDateKey } from "@/lib/routines";
import {
  addDays,
  addTask,
  formatDateHeading,
  newId,
  progress,
  recentTitles,
  removeTask,
  tasksOn,
  toggleTask,
  updateTask,
  type Task,
} from "@/lib/tasks";

const task = (over: Partial<Task> & Pick<Task, "id">): Task => ({
  date: "2026-12-10",
  subject: "수학",
  title: "수학 문제집",
  range: "12~15쪽",
  done: false,
  ...over,
});

describe("하루의 경계는 Asia/Seoul이다", () => {
  test("서울 자정 직전(UTC 14:59)은 아직 같은 날이다", () => {
    expect(seoulDateKey(new Date("2026-12-10T14:59:59Z"))).toBe("2026-12-10");
  });

  test("서울 자정(UTC 15:00)이 지나면 다음 날이다", () => {
    expect(seoulDateKey(new Date("2026-12-10T15:00:00Z"))).toBe("2026-12-11");
  });

  test("날짜 더하기는 달과 해를 넘긴다", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-12-10", -1)).toBe("2026-12-09");
  });

  test("날짜 제목은 '12월 10일 목요일' 형태다", () => {
    expect(formatDateHeading("2026-12-10")).toBe("12월 10일 목요일");
  });
});

describe("오늘 할 일 목록과 완료 수", () => {
  const tasks = [
    task({ id: "a", date: "2026-12-09", done: false }),
    task({ id: "b", date: "2026-12-10", done: true }),
    task({ id: "c", date: "2026-12-10", done: false }),
    task({ id: "d", date: "2026-12-11" }),
  ];

  test("해당 날짜의 할 일만 보이고 전날 못 한 할 일은 옮겨 오지 않는다", () => {
    expect(tasksOn(tasks, "2026-12-10").map((t) => t.id)).toEqual(["b", "c"]);
  });

  test("6개 중 4개 완료처럼 완료 수와 완료율을 센다", () => {
    const six = Array.from({ length: 6 }, (_, i) =>
      task({ id: `t${i}`, done: i < 4 }),
    );
    expect(progress(six, "2026-12-10")).toEqual({
      total: 6,
      done: 4,
      percent: 67,
      allDone: false,
    });
  });

  test("할 일이 하나도 없으면 스티커 조건을 채우지 않는다", () => {
    expect(progress([], "2026-12-10")).toMatchObject({ total: 0, allDone: false });
  });

  test("모두 완료이면 스티커 조건을 채우고, 하나 취소하면 사라진다", () => {
    const all = [task({ id: "a", done: true }), task({ id: "b", done: true })];
    expect(progress(all, "2026-12-10").allDone).toBe(true);
    expect(progress(toggleTask(all, "b"), "2026-12-10").allDone).toBe(false);
  });
});

describe("할 일 추가·완료·수정·삭제", () => {
  test("추가한 할 일은 미완료로 그 날짜에 생긴다", () => {
    const next = addTask(
      [],
      { date: "2026-12-11", subject: "영어", title: "영어 단어", range: "20개" },
      "x1",
    );
    expect(next).toEqual([
      { id: "x1", date: "2026-12-11", subject: "영어", title: "영어 단어", range: "20개", done: false },
    ]);
  });

  test("누르면 완료, 다시 누르면 완료 취소", () => {
    const once = toggleTask([task({ id: "a" })], "a");
    expect(once[0].done).toBe(true);
    expect(toggleTask(once, "a")[0].done).toBe(false);
  });

  test("수정하면 바뀐 내용으로 보이고 완료 상태는 그대로다", () => {
    const next = updateTask([task({ id: "a", done: true })], "a", { title: "새 이름", range: "3쪽" });
    expect(next[0]).toMatchObject({ title: "새 이름", range: "3쪽", done: true });
  });

  test("삭제하면 목록에서 사라진다", () => {
    expect(removeTask([task({ id: "a" }), task({ id: "b" })], "a").map((t) => t.id)).toEqual(["b"]);
  });
});

describe("이전에 쓴 과제명 제안", () => {
  test("같은 과목에서 쓴 이름을 중복 없이 최근 순으로 돌려준다", () => {
    const tasks = [
      task({ id: "1", title: "문제집" }),
      task({ id: "2", title: "오답 노트" }),
      task({ id: "3", title: "문제집" }),
      task({ id: "4", subject: "영어", title: "영어 단어" }),
    ];
    expect(recentTitles(tasks, "수학")).toEqual(["문제집", "오답 노트"]);
  });
});

describe("할 일 id", () => {
  test("crypto.randomUUID가 없는 주소(HTTP)에서도 서로 다른 id를 만든다", () => {
    vi.stubGlobal("crypto", {});
    const a = newId();
    const b = newId();
    vi.unstubAllGlobals();
    expect(a).not.toBe("");
    expect(a).not.toBe(b);
  });
});
