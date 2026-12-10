import { describe, expect, test } from "vitest";

import { planRoutineTasks } from "@/lib/routine-generation";
import type { Routine } from "@/lib/routines";
import type { Task } from "@/lib/today";

const WED = "2026-12-09";
const TUE = "2026-12-08";

const routine: Routine = {
  id: "r1",
  title: "영단어 외우기",
  subject: "영어",
  zone: "저녁",
  days: [0, 2, 4],
  enabled: true,
  lastGeneratedDate: null,
};

let n = 0;
const newId = () => `t${++n}`;

describe("planRoutineTasks", () => {
  test("월·수·금 루틴은 수요일에 루틴 표시가 붙은 오늘 할 일이 된다", () => {
    const plan = planRoutineTasks([routine], [], WED, newId);

    expect(plan?.tasks).toEqual([
      expect.objectContaining({
        date: WED,
        title: "영단어 외우기",
        subject: "영어",
        zone: "저녁",
        memo: "",
        done: false,
        doneAt: null,
        routineId: "r1",
      }),
    ]);
    expect(plan?.routines[0].lastGeneratedDate).toBe(WED);
  });

  test("화요일에는 만들지 않는다", () => {
    expect(planRoutineTasks([routine], [], TUE, newId)).toBeNull();
  });

  test("여러 번 열어도 같은 날 한 번만 만든다", () => {
    const first = planRoutineTasks([routine], [], WED, newId)!;
    expect(planRoutineTasks(first.routines, first.tasks, WED, newId)).toBeNull();
  });

  test("오늘 만든 할 일을 지워도 같은 날에는 다시 만들지 않는다", () => {
    const first = planRoutineTasks([routine], [], WED, newId)!;
    expect(planRoutineTasks(first.routines, [], WED, newId)).toBeNull();
  });

  test("꺼진 루틴은 만들지 않는다", () => {
    expect(planRoutineTasks([{ ...routine, enabled: false }], [], WED, newId)).toBeNull();
  });

  test("지난 날짜를 거꾸로 채우지 않는다", () => {
    // 월요일 이후 처음 연 수요일에 월요일 할 일을 만들지 않는다.
    const plan = planRoutineTasks([routine], [], WED, newId)!;
    expect(plan.tasks.map((t) => t.date)).toEqual([WED]);
  });

  test("루틴을 나중에 고쳐도 이미 만든 할 일은 바뀌지 않는다", () => {
    const first = planRoutineTasks([routine], [], WED, newId)!;
    const edited = first.routines.map((r) => ({ ...r, title: "영단어 심화" }));
    const next = planRoutineTasks(edited, first.tasks, "2026-12-11", newId)!;

    expect(next.tasks.filter((t) => t.date === WED)[0].title).toBe("영단어 외우기");
    expect(next.tasks.filter((t) => t.date === "2026-12-11")[0].title).toBe("영단어 심화");
  });

  test("기록이 어긋나 오늘 할 일이 이미 있으면 중복으로 만들지 않고 날짜만 기록한다", () => {
    const existing: Task = {
      id: "x",
      date: WED,
      title: "영단어 외우기",
      subject: "영어",
      zone: "저녁",
      memo: "",
      done: true,
      doneAt: "2026-12-09T10:00:00.000Z",
      routineId: "r1",
    };
    const plan = planRoutineTasks([routine], [existing], WED, newId)!;

    expect(plan.tasks).toHaveLength(1);
    expect(plan.routines[0].lastGeneratedDate).toBe(WED);
  });
});
