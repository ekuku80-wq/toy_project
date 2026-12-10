import { afterEach, expect, test, vi } from "vitest";

import { parseTasks, saveTasks } from "@/lib/task-store";

afterEach(() => vi.restoreAllMocks());

test("깨진 JSON이나 배열이 아닌 값은 빈 목록으로 본다", () => {
  expect(parseTasks("{깨진")).toEqual([]);
  expect(parseTasks('{"a":1}')).toEqual([]);
  expect(parseTasks(null)).toEqual([]);
});

test("과목이 잘못된 항목은 걸러 내고 올바른 항목은 남긴다", () => {
  const good = { id: "a", date: "2026-12-10", subject: "수학", title: "문제집", range: "", done: false };
  const bad = { ...good, id: "b", subject: "체육" };
  expect(parseTasks(JSON.stringify([good, bad]))).toEqual([good]);
});

test("저장소 쓰기가 실패해도 예외가 밖으로 나오지 않는다", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("quota", "QuotaExceededError");
  });
  expect(() => saveTasks([])).not.toThrow();
});
