import { describe, expect, test } from "vitest";

import {
  boardSheet,
  countByKind,
  hasNewSticker,
  markAllSeen,
  MAX_NOTE,
  monthCount,
  recentStickers,
  stickerDates,
  stickerFor,
  upsertSticker,
  type Sticker,
} from "@/lib/stickers";

function sticker(overrides: Partial<Sticker> = {}): Sticker {
  return {
    targetType: "task",
    targetId: crypto.randomUUID(),
    date: "2026-12-10",
    kind: "careful",
    note: "",
    seen: false,
    ...overrides,
  };
}

describe("upsertSticker", () => {
  test("대상에 처음 붙이면 목록 끝에 더하고 아직 보지 않은 것으로 둔다", () => {
    const next = upsertSticker([], {
      targetType: "reflection",
      targetId: "2026-12-10",
      date: "2026-12-10",
      kind: "best",
      note: "  오늘 최고였어  ",
    });

    expect(next).toEqual([
      {
        targetType: "reflection",
        targetId: "2026-12-10",
        date: "2026-12-10",
        kind: "best",
        note: "오늘 최고였어",
        seen: false,
      },
    ]);
  });

  test("같은 대상에 다시 붙이면 새로 쌓이지 않고 종류와 한마디만 바뀐다", () => {
    const first = sticker({ targetId: "a", kind: "careful", note: "처음", seen: true });
    const other = sticker({ targetId: "b" });

    const next = upsertSticker([first, other], {
      targetType: "task",
      targetId: "a",
      date: first.date,
      kind: "finish",
      note: "바꿈",
    });

    expect(next).toHaveLength(2);
    expect(next[0]).toMatchObject({ targetId: "a", kind: "finish", note: "바꿈", seen: true });
    expect(next[1]).toBe(other);
  });

  test("같은 id라도 할 일과 하루 돌아보기는 다른 대상이다", () => {
    const next = upsertSticker([sticker({ targetId: "x" })], {
      targetType: "reflection",
      targetId: "x",
      date: "2026-12-10",
      kind: "best",
      note: "",
    });

    expect(next).toHaveLength(2);
  });

  test("한마디는 100자까지만 남긴다", () => {
    const next = upsertSticker([], {
      targetType: "task",
      targetId: "a",
      date: "2026-12-10",
      kind: "self",
      note: "가".repeat(MAX_NOTE + 20),
    });

    expect(next[0].note).toHaveLength(MAX_NOTE);
  });
});

describe("stickerFor", () => {
  test("대상에 붙은 스티커를 찾고 없으면 undefined다", () => {
    const list = [sticker({ targetId: "a" })];

    expect(stickerFor(list, "task", "a")).toBe(list[0]);
    expect(stickerFor(list, "reflection", "a")).toBeUndefined();
    expect(stickerFor(list, "task", "z")).toBeUndefined();
  });
});

describe("새 스티커", () => {
  test("보지 않은 스티커가 하나라도 있으면 새 스티커가 있는 것이다", () => {
    expect(hasNewSticker([])).toBe(false);
    expect(hasNewSticker([sticker({ seen: true })])).toBe(false);
    expect(hasNewSticker([sticker({ seen: true }), sticker({ seen: false })])).toBe(true);
  });

  test("모두 본 것으로 바꾸고, 바꿀 것이 없으면 같은 배열을 돌려준다", () => {
    const list = [sticker({ seen: false }), sticker({ seen: true })];

    const next = markAllSeen(list);
    expect(next.every((s) => s.seen)).toBe(true);

    const all = [sticker({ seen: true })];
    expect(markAllSeen(all)).toBe(all);
  });
});

describe("스티커판", () => {
  const make = (n: number) => Array.from({ length: n }, (_, i) => sticker({ targetId: `t${i}` }));

  test("한 개도 없으면 칸이 모두 비어 있다", () => {
    expect(boardSheet([])).toEqual({ filled: 0, sheet: [], complete: false });
  });

  test("받은 순서대로 칸을 채운다", () => {
    const list = make(9);
    const { filled, sheet, complete } = boardSheet(list);

    expect(filled).toBe(9);
    expect(sheet).toEqual(list);
    expect(complete).toBe(false);
  });

  test("12개를 받으면 한 장이 완성된다", () => {
    const { filled, complete } = boardSheet(make(12));

    expect(filled).toBe(12);
    expect(complete).toBe(true);
  });

  test("13번째부터는 새 장의 첫 칸이 채워진다", () => {
    const list = make(13);
    const { filled, sheet, complete } = boardSheet(list);

    expect(filled).toBe(1);
    expect(sheet).toEqual([list[12]]);
    expect(complete).toBe(false);
  });
});

describe("집계", () => {
  test("이번 달에 받은 스티커 수는 스티커 날짜의 달로 센다", () => {
    const list = [
      sticker({ date: "2026-12-01" }),
      sticker({ date: "2026-12-31" }),
      sticker({ date: "2026-11-30" }),
      sticker({ date: "2025-12-10" }),
    ];

    expect(monthCount(list, "2026-12-10")).toBe(2);
  });

  test("종류별 개수의 합은 전체 개수와 같다", () => {
    const list = [
      sticker({ kind: "careful" }),
      sticker({ kind: "careful" }),
      sticker({ kind: "best" }),
    ];
    const counts = countByKind(list);

    expect(counts).toEqual({ careful: 2, finish: 0, self: 0, grow: 0, best: 1, day: 0 });
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(list.length);
  });

  test("최근 스티커는 최신순으로 limit개까지 돌려준다", () => {
    const list = Array.from({ length: 7 }, (_, i) => sticker({ targetId: `t${i}` }));
    const recent = recentStickers(list, 5);

    expect(recent.map((s) => s.targetId)).toEqual(["t6", "t5", "t4", "t3", "t2"]);
  });

  test("스티커를 받은 날짜는 한 날에 여러 개여도 한 번만 나온다", () => {
    const list = [
      sticker({ date: "2026-12-10" }),
      sticker({ date: "2026-12-10" }),
      sticker({ date: "2026-12-09" }),
    ];

    expect([...stickerDates(list)].sort()).toEqual(["2026-12-09", "2026-12-10"]);
  });
});
