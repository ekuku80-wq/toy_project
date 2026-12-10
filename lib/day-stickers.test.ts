import { describe, expect, test } from "vitest";

import {
  boardSheet,
  completedDays,
  countByKind,
  daySticker,
  dayStickerDays,
  hasNewSticker,
  recentStickers,
  toggleDaySticker,
  type Sticker,
} from "@/lib/stickers";
import type { Task } from "@/lib/today";

function task(date: string, done: boolean): Task {
  return {
    id: `${date}-${done}-${Math.random()}`,
    date,
    title: "할 일",
    subject: "수학",
    zone: "아침",
    memo: "",
    done,
    doneAt: done ? `${date}T01:00:00.000Z` : null,
  };
}

const mom: Sticker = {
  targetType: "reflection",
  targetId: "2026-12-08",
  date: "2026-12-08",
  kind: "best",
  note: "잘했어",
  seen: false,
};

describe("completedDays", () => {
  test("할 일이 하나 이상이고 모두 완료한 날만, 최신 날짜부터 돌려준다", () => {
    const tasks = [
      task("2026-12-07", true),
      task("2026-12-08", true),
      task("2026-12-08", false),
      task("2026-12-09", true),
      task("2026-12-09", true),
    ];
    expect(completedDays(tasks, "2026-12-10")).toEqual(["2026-12-09", "2026-12-07"]);
  });

  test("할 일이 없는 날과 오늘 이후 날짜는 넣지 않는다", () => {
    const tasks = [task("2026-12-10", true), task("2026-12-11", true)];
    expect(completedDays(tasks, "2026-12-10")).toEqual(["2026-12-10"]);
    expect(completedDays([], "2026-12-10")).toEqual([]);
  });
});

describe("toggleDaySticker", () => {
  test("받지 않은 날이면 본 것으로 표시된 하루 스티커를 끝에 더한다", () => {
    const next = toggleDaySticker([mom], "2026-12-09");

    expect(next).toHaveLength(2);
    expect(next[1]).toEqual({
      targetType: "day",
      targetId: "2026-12-09",
      date: "2026-12-09",
      kind: "day",
      note: "",
      seen: true,
    });
    expect(hasNewSticker(next.slice(1))).toBe(false);
  });

  test("이미 받은 날이면 그 스티커만 없앤다", () => {
    const once = toggleDaySticker([mom], "2026-12-09");
    const twice = toggleDaySticker(once, "2026-12-09");

    expect(twice).toEqual([mom]);
    expect(daySticker(twice, "2026-12-09")).toBeUndefined();
  });

  test("같은 날 하루 스티커는 하나뿐이다", () => {
    const list = toggleDaySticker(toggleDaySticker([], "2026-12-09"), "2026-12-08");
    expect(dayStickerDays(list)).toEqual(new Set(["2026-12-09", "2026-12-08"]));
  });
});

describe("판과 목록에 미치는 영향", () => {
  test("하루 스티커도 받은 순서대로 판의 칸을 채운다", () => {
    const list = toggleDaySticker([mom], "2026-12-09");
    expect(boardSheet(list).filled).toBe(2);
    expect(boardSheet(list).sheet[1].kind).toBe("day");
  });

  test("종류별 개수에 하루 스티커가 따로 세어진다", () => {
    const list = toggleDaySticker([mom], "2026-12-09");
    expect(countByKind(list)).toEqual({ careful: 0, finish: 0, self: 0, grow: 0, best: 1, day: 1 });
  });

  test("엄마의 한마디 목록에는 하루 스티커가 나오지 않는다", () => {
    const list = toggleDaySticker([mom], "2026-12-09");
    expect(recentStickers(list, 5)).toEqual([mom]);
  });
});
