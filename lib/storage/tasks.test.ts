import { beforeEach, describe, expect, test } from "vitest";

import {
  getTasksSnapshot,
  loadTasks,
  saveTasks,
  subscribeTasks,
} from "@/lib/storage/tasks";
import type { Task } from "@/lib/today";

const sample: Task = {
  id: "t1",
  date: "2026-12-10",
  title: "영단어 외우기",
  subject: "영어",
  zone: "아침",
  memo: "Day 12",
  done: true,
  doneAt: "2026-12-10T01:00:00.000Z",
};

beforeEach(() => {
  localStorage.clear();
});

describe("할 일 저장", () => {
  test("저장한 할 일은 다시 불러와도 그대로다", () => {
    saveTasks([sample]);

    expect(loadTasks()).toEqual([sample]);
  });

  test("저장한 적이 없으면 빈 목록이다", () => {
    expect(loadTasks()).toEqual([]);
  });

  test("저장된 값이 깨져 있어도 빈 목록으로 시작한다", () => {
    localStorage.setItem("steady:tasks:v1", "{깨진 json");

    expect(loadTasks()).toEqual([]);
  });

  test("배열이 아닌 값이 저장되어 있어도 빈 목록으로 시작한다", () => {
    localStorage.setItem("steady:tasks:v1", JSON.stringify({ a: 1 }));

    expect(loadTasks()).toEqual([]);
  });

  test("저장하면 구독자에게 알린다", () => {
    let calls = 0;
    const unsubscribe = subscribeTasks(() => {
      calls += 1;
    });

    saveTasks([sample]);
    unsubscribe();
    saveTasks([]);

    expect(calls).toBe(1);
  });

  test("저장된 값이 바뀌지 않았다면 같은 목록 객체를 돌려준다", () => {
    saveTasks([sample]);

    expect(getTasksSnapshot()).toBe(getTasksSnapshot());
  });
});
