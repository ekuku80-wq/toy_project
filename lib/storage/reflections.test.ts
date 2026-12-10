import { beforeEach, describe, expect, test } from "vitest";

import type { Reflection } from "@/lib/reflections";
import {
  getReflectionsSnapshot,
  loadReflections,
  saveReflections,
  subscribeReflections,
} from "@/lib/storage/reflections";

const KEY = "steady:reflections:v1";
const sample: Reflection = {
  date: "2026-12-10",
  focus: 4,
  understanding: 3,
  mood: 5,
  good: "끝까지 풀었다",
  next: "",
};

beforeEach(() => {
  localStorage.clear();
});

describe("하루 돌아보기 저장", () => {
  test("저장한 기록은 다시 불러와도 그대로다", () => {
    saveReflections([sample]);
    expect(loadReflections()).toEqual([sample]);
  });

  test("저장하면 구독자에게 알리고, 바뀐 값을 스냅샷으로 돌려준다", () => {
    let calls = 0;
    const unsubscribe = subscribeReflections(() => (calls += 1));
    saveReflections([sample]);
    expect(calls).toBe(1);
    expect(getReflectionsSnapshot()).toEqual([sample]);
    expect(getReflectionsSnapshot()).toBe(getReflectionsSnapshot());
    unsubscribe();
  });

  test("깨진 JSON이나 배열이 아닌 값은 빈 목록으로 본다", () => {
    localStorage.setItem(KEY, "{깨진");
    expect(loadReflections()).toEqual([]);
    localStorage.setItem(KEY, '{"a":1}');
    expect(loadReflections()).toEqual([]);
  });

  test("잘못된 항목은 걸러 내고, 같은 날짜가 겹치면 하나만 남긴다", () => {
    const later = { ...sample, good: "나중 것" };
    const bad = { ...sample, date: "2026-12-08", focus: 9 };
    localStorage.setItem(KEY, JSON.stringify([sample, bad, later]));
    expect(loadReflections()).toEqual([later]);
  });
});
