import { beforeEach, describe, expect, test } from "vitest";

import {
  getStickersSnapshot,
  loadStickers,
  saveStickers,
  subscribeStickers,
} from "@/lib/storage/stickers";
import type { Sticker } from "@/lib/stickers";

const KEY = "steady:stickers:v1";

const one: Sticker = {
  targetType: "task",
  targetId: "a",
  date: "2026-12-10",
  kind: "careful",
  note: "꼼꼼해",
  seen: false,
};

beforeEach(() => {
  localStorage.clear();
});

describe("스티커 저장", () => {
  test("저장한 스티커를 다시 읽는다", () => {
    saveStickers([one]);

    expect(loadStickers()).toEqual([one]);
  });

  test("저장된 것이 없거나 깨져 있으면 빈 목록이다", () => {
    expect(loadStickers()).toEqual([]);

    localStorage.setItem(KEY, "{깨짐");
    expect(loadStickers()).toEqual([]);

    localStorage.setItem(KEY, JSON.stringify({ not: "array" }));
    expect(loadStickers()).toEqual([]);
  });

  test("모양이 맞지 않는 항목은 버린다", () => {
    localStorage.setItem(
      KEY,
      JSON.stringify([one, { ...one, kind: "없는 종류" }, { ...one, targetType: "etc" }, { targetId: 1 }]),
    );

    expect(loadStickers()).toEqual([one]);
  });

  test("같은 대상이 겹치면 뒤의 것만 남기되 처음 자리를 지킨다", () => {
    const other: Sticker = { ...one, targetId: "b" };
    localStorage.setItem(KEY, JSON.stringify([one, other, { ...one, kind: "best" }]));

    const list = loadStickers();

    expect(list).toHaveLength(2);
    expect(list[0]).toMatchObject({ targetId: "a", kind: "best" });
    expect(list[1]).toEqual(other);
  });

  test("저장하면 구독자에게 알리고, 같은 값이면 같은 배열 객체를 돌려준다", () => {
    let calls = 0;
    const unsubscribe = subscribeStickers(() => {
      calls += 1;
    });

    saveStickers([one]);
    const first = getStickersSnapshot();
    expect(calls).toBe(1);
    expect(getStickersSnapshot()).toBe(first);

    unsubscribe();
    saveStickers([]);
    expect(calls).toBe(1);
  });
});
