import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { StickerBoardScreen } from "@/components/stickers/sticker-board-screen";
import { loadStickers, saveStickers } from "@/lib/storage/stickers";
import { saveTasks } from "@/lib/storage/tasks";
import { STICKER_KINDS, type Sticker } from "@/lib/stickers";
import type { Task } from "@/lib/today";

function sticker(i: number, overrides: Partial<Sticker> = {}): Sticker {
  return {
    targetType: "task",
    targetId: `t${i}`,
    date: "2026-12-10",
    kind: STICKER_KINDS[i % STICKER_KINDS.length],
    note: "",
    seen: true,
    ...overrides,
  };
}
const many = (n: number) => Array.from({ length: n }, (_, i) => sticker(i));

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-10T12:00:00+09:00"));
});

afterEach(() => {
  vi.useRealTimers();
});

const slots = () => screen.getByRole("list", { name: "스티커판 12칸" });

describe("스티커판", () => {
  test("스티커가 하나도 없으면 12칸이 모두 비어 있고 안내가 나온다", () => {
    render(<StickerBoardScreen />);

    expect(screen.getByText("12월 · 0개 받음")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "칭찬 스티커판" })).toBeInTheDocument();
    expect(within(slots()).getAllByRole("listitem", { name: "빈 칸" })).toHaveLength(12);
    expect(screen.getByText("12칸을 채우면 한 장 완성 · 12칸 남았어요")).toBeInTheDocument();
    expect(screen.getByText(/엄마가 붙여 주면 여기에 모여요/)).toBeInTheDocument();
  });

  test("9개를 받았으면 9칸이 채워지고 3칸 남았다고 알려 준다", () => {
    saveStickers(many(9));
    render(<StickerBoardScreen />);

    expect(screen.getByText("12월 · 9개 받음")).toBeInTheDocument();
    expect(within(slots()).getAllByRole("listitem", { name: "빈 칸" })).toHaveLength(3);
    expect(within(slots()).getAllByRole("listitem", { name: /12월 10일/ })).toHaveLength(9);
    expect(screen.getByText("12칸을 채우면 한 장 완성 · 3칸 남았어요")).toBeInTheDocument();
  });

  test("받은 순서대로 칸을 채운다", () => {
    saveStickers([
      sticker(0, { kind: "careful" }),
      sticker(1, { kind: "best" }),
    ]);
    render(<StickerBoardScreen />);

    const filled = within(slots()).getAllByRole("listitem", { name: /12월 10일/ });
    expect(filled[0]).toHaveAccessibleName("꼼꼼해요 12월 10일");
    expect(filled[1]).toHaveAccessibleName("최고의 하루 12월 10일");
  });

  test("12개를 받으면 한 장 완성이고, 13번째부터는 새 장의 첫 칸이다", () => {
    saveStickers(many(12));
    const first = render(<StickerBoardScreen />);
    expect(within(slots()).queryAllByRole("listitem", { name: "빈 칸" })).toHaveLength(0);
    expect(screen.getByText("한 장을 완성했어요 · 다음 스티커부터 새 장이에요")).toBeInTheDocument();
    first.unmount();

    saveStickers(many(13));
    render(<StickerBoardScreen />);
    expect(within(slots()).getAllByRole("listitem", { name: "빈 칸" })).toHaveLength(11);
    expect(screen.getByText("12월 · 13개 받음")).toBeInTheDocument();
  });

  test("머리의 개수는 이번 달에 받은 것만 세지만 판은 지난달 것도 이어서 채운다", () => {
    saveStickers([sticker(0, { date: "2026-11-30" }), sticker(1), sticker(2)]);
    render(<StickerBoardScreen />);

    expect(screen.getByText("12월 · 2개 받음")).toBeInTheDocument();
    expect(within(slots()).getAllByRole("listitem", { name: "빈 칸" })).toHaveLength(9);
  });
});

describe("종류별 개수와 최근 한마디", () => {
  test("종류별 개수 칩의 합이 받은 전체 개수와 같다", () => {
    saveStickers([
      sticker(0, { kind: "careful" }),
      sticker(1, { kind: "careful" }),
      sticker(2, { kind: "best" }),
    ]);
    render(<StickerBoardScreen />);

    const counts = within(screen.getByRole("list", { name: "종류별 개수" }));
    expect(counts.getByText("🔍 꼼꼼해요 2")).toBeInTheDocument();
    expect(counts.getByText("🌟 최고의 하루 1")).toBeInTheDocument();
    expect(counts.getByText("🌱 끝까지 했어요 0")).toBeInTheDocument();
  });

  test("최근 한마디는 최신순으로 이름, 날짜, 한마디, 엄마를 보여 준다", () => {
    saveStickers([
      sticker(0, { kind: "careful", date: "2026-12-08", note: "처음 한마디" }),
      sticker(1, { kind: "finish", date: "2026-12-09", note: "" }),
      sticker(2, { kind: "best", date: "2026-12-10", note: "최고였어" }),
    ]);
    render(<StickerBoardScreen />);

    const items = within(screen.getByRole("list", { name: "엄마의 한마디" })).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("최고의 하루");
    expect(items[0]).toHaveTextContent("12월 10일");
    expect(items[0]).toHaveTextContent("“최고였어” — 엄마");
    expect(items[1]).toHaveTextContent("끝까지 했어요");
    expect(items[1]).not.toHaveTextContent("엄마");
    expect(items[2]).toHaveTextContent("“처음 한마디” — 엄마");
  });

  test("최근 목록은 5개까지만 보여 준다", () => {
    saveStickers(many(8));
    render(<StickerBoardScreen />);

    expect(within(screen.getByRole("list", { name: "엄마의 한마디" })).getAllByRole("listitem")).toHaveLength(5);
  });
});

describe("새 스티커 확인", () => {
  test("스티커판을 열면 보지 않은 스티커가 모두 본 것으로 바뀐다", () => {
    saveStickers([sticker(0, { seen: false }), sticker(1, { seen: false }), sticker(2, { seen: true })]);

    render(<StickerBoardScreen />);

    expect(loadStickers().every((s) => s.seen)).toBe(true);
  });

  test("엄마 화면으로 가는 진입 버튼이 머리에 있다", () => {
    render(<StickerBoardScreen />);

    expect(screen.getByRole("link", { name: "엄마" })).toHaveAttribute("href", "/mom");
  });
});

describe("하루 스티커", () => {
  function dayTask(date: string, done: boolean): Task {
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
  const daySection = () => screen.getByRole("region", { name: "하루 스티커 받기" });

  test("할 일을 모두 완료한 날만 날짜와 함께 받을 수 있는 버튼으로 나온다", () => {
    saveTasks([
      dayTask("2026-12-09", true),
      dayTask("2026-12-08", true),
      dayTask("2026-12-08", false),
      dayTask("2026-12-07", true),
    ]);
    render(<StickerBoardScreen />);

    const buttons = within(daySection()).getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual([
      "12월 9일 하루 스티커 받기",
      "12월 7일 하루 스티커 받기",
    ]);
  });

  test("완료한 날이 없으면 안내만 나온다", () => {
    render(<StickerBoardScreen />);

    expect(within(daySection()).queryByRole("button")).not.toBeInTheDocument();
    expect(within(daySection()).getByText(/할 일을 모두 완료한 날이 생기면/)).toBeInTheDocument();
  });

  test("누르면 받아서 판에 날짜와 함께 채워지고, 다시 누르면 취소된다", () => {
    saveTasks([dayTask("2026-12-09", true)]);
    render(<StickerBoardScreen />);

    fireEvent.click(within(daySection()).getByRole("button", { name: "12월 9일 하루 스티커 받기" }));

    expect(loadStickers()).toEqual([
      { targetType: "day", targetId: "2026-12-09", date: "2026-12-09", kind: "day", note: "", seen: true },
    ]);
    expect(within(slots()).getByRole("listitem", { name: "하루 스티커 12월 9일" })).toBeInTheDocument();
    expect(screen.getByText("12월 · 1개 받음")).toBeInTheDocument();
    const received = within(daySection()).getByRole("button", { name: "12월 9일 하루 스티커 취소" });
    expect(received).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(received);

    expect(loadStickers()).toEqual([]);
    expect(within(slots()).getAllByRole("listitem", { name: "빈 칸" })).toHaveLength(12);
    expect(screen.getByText("12월 · 0개 받음")).toBeInTheDocument();
  });

  test("받은 뒤 완료가 취소된 날도 목록에 남아 있어 취소할 수 있다", () => {
    saveTasks([dayTask("2026-12-09", false)]);
    saveStickers([
      { targetType: "day", targetId: "2026-12-09", date: "2026-12-09", kind: "day", note: "", seen: true },
    ]);
    render(<StickerBoardScreen />);

    expect(within(daySection()).getByRole("button", { name: "12월 9일 하루 스티커 취소" })).toBeInTheDocument();
  });

  test("엄마의 한마디 목록에는 하루 스티커가 섞이지 않고, 새 스티커 표시도 만들지 않는다", () => {
    saveTasks([dayTask("2026-12-09", true)]);
    render(<StickerBoardScreen />);

    fireEvent.click(within(daySection()).getByRole("button", { name: "12월 9일 하루 스티커 받기" }));

    expect(screen.getByText(/엄마가 붙여 주면 여기에 모여요/)).toBeInTheDocument();
    expect(loadStickers().some((s) => !s.seen)).toBe(false);
  });
});
