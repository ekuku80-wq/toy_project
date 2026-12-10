import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { StickerBoardScreen } from "@/components/stickers/sticker-board-screen";
import { TodayScreen } from "@/components/today/today-screen";
import { saveStickers } from "@/lib/storage/stickers";
import { saveTasks } from "@/lib/storage/tasks";
import type { Sticker } from "@/lib/stickers";
import type { Task } from "@/lib/today";

const TODAY = "2026-12-10";

function task(overrides: Partial<Task>): Task {
  return {
    id: crypto.randomUUID(),
    date: TODAY,
    title: "수학 익힘책",
    subject: "수학",
    zone: "아침",
    memo: "",
    done: false,
    doneAt: null,
    ...overrides,
  };
}

function addTask(fields: {
  title: string;
  subject?: string;
  zone?: string;
  memo?: string;
}) {
  fireEvent.click(screen.getByRole("button", { name: "+ 할 일 추가" }));
  fireEvent.change(screen.getByLabelText("제목"), {
    target: { value: fields.title },
  });
  if (fields.subject) {
    fireEvent.click(screen.getByRole("button", { name: fields.subject }));
  }
  if (fields.zone) {
    fireEvent.click(screen.getByRole("button", { name: fields.zone }));
  }
  if (fields.memo) {
    fireEvent.change(screen.getByLabelText("메모 (선택)"), {
      target: { value: fields.memo },
    });
  }
  fireEvent.click(screen.getByRole("button", { name: "추가하기" }));
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-10T12:00:00+09:00"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("오늘 화면", () => {
  test("머리에 오늘 날짜와 제목을 보여준다", () => {
    render(<TodayScreen />);

    expect(screen.getByText("12월 10일 목요일")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "오늘 할 일" })
    ).toBeInTheDocument();
  });

  test("할 일이 없으면 빈 상태 안내가 보이고 스티커나 완료율은 보이지 않는다", () => {
    render(<TodayScreen />);

    expect(screen.getByText("오늘 할 일이 아직 없어요")).toBeInTheDocument();
    expect(screen.queryByText(/완료 ·/)).not.toBeInTheDocument();
  });

  test("할 일을 추가하면 고른 시간대 구역에 보인다", () => {
    render(<TodayScreen />);

    addTask({ title: "영단어 외우기", subject: "영어", zone: "저녁", memo: "Day 12" });

    const evening = screen.getByRole("region", { name: "저녁" });
    expect(within(evening).getByText("영단어 외우기")).toBeInTheDocument();
    expect(within(evening).getByText("Day 12")).toBeInTheDocument();
    expect(within(evening).getByText("영어")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "아침" })).not.toBeInTheDocument();
  });

  test("시간대를 고르지 않으면 아침 구역에 들어간다", () => {
    render(<TodayScreen />);

    addTask({ title: "독서 30분" });

    const morning = screen.getByRole("region", { name: "아침" });
    expect(within(morning).getByText("독서 30분")).toBeInTheDocument();
  });

  test("제목이 비어 있으면 추가되지 않는다", () => {
    render(<TodayScreen />);

    addTask({ title: "   " });

    expect(screen.getByText("오늘 할 일이 아직 없어요")).toBeInTheDocument();
    expect(screen.getByText("제목을 적어 주세요.")).toBeInTheDocument();
  });

  test("체크하면 완료 수와 완료율이 바로 바뀌고 다시 누르면 취소된다", () => {
    saveTasks([
      task({ title: "A", done: true, doneAt: "2026-12-10T01:00:00.000Z" }),
      task({ title: "B" }),
      task({ title: "C" }),
      task({ title: "D" }),
    ]);
    render(<TodayScreen />);

    expect(screen.getByText("4개 중 1개 완료")).toBeInTheDocument();
    expect(screen.getByText("· 25%")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: "B 완료" }));
    expect(screen.getByText("4개 중 2개 완료")).toBeInTheDocument();
    expect(screen.getByText("· 50%")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: "B 완료" }));
    expect(screen.getByText("4개 중 1개 완료")).toBeInTheDocument();
    expect(screen.getByText("· 25%")).toBeInTheDocument();
  });

  test("완료한 할 일은 체크된 상태로 표시된다", () => {
    saveTasks([task({ title: "A", done: true, doneAt: "2026-12-10T01:00:00.000Z" })]);
    render(<TodayScreen />);

    expect(screen.getByRole("checkbox", { name: "A 완료" })).toBeChecked();
  });

  test("새로고침해도 할 일과 완료 상태가 그대로다", () => {
    const first = render(<TodayScreen />);
    addTask({ title: "영단어 외우기", subject: "영어" });
    fireEvent.click(screen.getByRole("checkbox", { name: "영단어 외우기 완료" }));
    first.unmount();

    render(<TodayScreen />);

    expect(screen.getByText("영단어 외우기")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "영단어 외우기 완료" })).toBeChecked();
    expect(screen.getByText("1개 중 1개 완료")).toBeInTheDocument();
  });

  test("삭제하면 목록에서 사라지고 완료 수와 완료율이 다시 계산된다", () => {
    saveTasks([
      task({ title: "A", done: true, doneAt: "2026-12-10T01:00:00.000Z" }),
      task({ title: "B" }),
    ]);
    render(<TodayScreen />);

    fireEvent.click(screen.getByRole("button", { name: "B 삭제" }));

    expect(screen.queryByText("B")).not.toBeInTheDocument();
    expect(screen.getByText("1개 중 1개 완료")).toBeInTheDocument();
    expect(screen.getByText("· 100%")).toBeInTheDocument();
  });

  test("모두 삭제하면 빈 상태로 돌아간다", () => {
    saveTasks([task({ title: "A" })]);
    render(<TodayScreen />);

    fireEvent.click(screen.getByRole("button", { name: "A 삭제" }));

    expect(screen.getByText("오늘 할 일이 아직 없어요")).toBeInTheDocument();
  });

  test("다른 날짜의 할 일은 오늘 목록에 나타나지 않는다", () => {
    saveTasks([
      task({ title: "어제 못 마친 일", date: "2026-12-09" }),
      task({ title: "오늘 일" }),
    ]);
    render(<TodayScreen />);

    expect(screen.getByText("오늘 일")).toBeInTheDocument();
    expect(screen.queryByText("어제 못 마친 일")).not.toBeInTheDocument();
    expect(screen.getByText("1개 중 0개 완료")).toBeInTheDocument();
  });

  test("다른 날짜의 기록은 오늘 할 일을 바꿔도 지워지지 않는다", () => {
    saveTasks([
      task({ title: "어제 일", date: "2026-12-09", done: true, doneAt: "2026-12-09T01:00:00.000Z" }),
      task({ title: "오늘 일" }),
    ]);
    const first = render(<TodayScreen />);
    fireEvent.click(screen.getByRole("button", { name: "오늘 일 삭제" }));
    first.unmount();
    vi.setSystemTime(new Date("2026-12-09T12:00:00+09:00"));

    render(<TodayScreen />);

    expect(screen.getByText("어제 일")).toBeInTheDocument();
  });

  test("완료한 날이 이어지면 꾸준히 ○일째 칩이 보인다", () => {
    saveTasks([
      task({ title: "오늘", done: true, doneAt: "2026-12-10T01:00:00.000Z" }),
      task({ title: "어제", date: "2026-12-09", done: true, doneAt: "2026-12-09T01:00:00.000Z" }),
    ]);
    render(<TodayScreen />);

    expect(screen.getByText("꾸준히 2일째")).toBeInTheDocument();
  });

  test("완료한 날이 하나도 없으면 꾸준히 칩이 보이지 않는다", () => {
    saveTasks([task({ title: "오늘" })]);
    render(<TodayScreen />);

    expect(screen.queryByText(/꾸준히/)).not.toBeInTheDocument();
  });

  test("완료한 할 일의 완료 시각은 취소하면 지워진다", () => {
    saveTasks([task({ title: "A" })]);
    render(<TodayScreen />);

    fireEvent.click(screen.getByRole("checkbox", { name: "A 완료" }));
    const done = JSON.parse(localStorage.getItem("steady:tasks:v1") ?? "[]");
    expect(done[0].doneAt).toBe("2026-12-10T03:00:00.000Z");

    fireEvent.click(screen.getByRole("checkbox", { name: "A 완료" }));
    const undone = JSON.parse(localStorage.getItem("steady:tasks:v1") ?? "[]");
    expect(undone[0].doneAt).toBeNull();
  });
});

describe("자정이 지난 뒤", () => {
  test("열어 둔 화면도 새 날짜로 바뀌고 새 할 일은 새 날짜로 저장된다", () => {
    vi.useRealTimers();
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    vi.setSystemTime(new Date("2026-12-10T23:59:30+09:00"));
    saveTasks([task({ title: "자정 전 할 일" })]);
    render(<TodayScreen />);
    expect(screen.getByText("자정 전 할 일")).toBeInTheDocument();

    act(() => {
      vi.setSystemTime(new Date("2026-12-11T00:01:00+09:00"));
      vi.advanceTimersByTime(60_000);
    });

    expect(screen.getByText("12월 11일 금요일")).toBeInTheDocument();
    expect(screen.queryByText("자정 전 할 일")).not.toBeInTheDocument();

    addTask({ title: "자정 후 할 일" });
    const saved = JSON.parse(localStorage.getItem("steady:tasks:v1") ?? "[]");
    expect(saved.find((t: Task) => t.title === "자정 후 할 일").date).toBe("2026-12-11");
  });
});

describe("엄마 칭찬 스티커", () => {
  const sticker = (overrides: Partial<Sticker> = {}): Sticker => ({
    targetType: "task",
    targetId: "a",
    date: TODAY,
    kind: "careful",
    note: "",
    seen: false,
    ...overrides,
  });

  test("보지 않은 스티커가 있으면 새 스티커가 왔다는 표시가 보인다", () => {
    saveStickers([sticker()]);
    render(<TodayScreen />);

    expect(screen.getByRole("link", { name: "🌼 새 스티커가 왔어요" })).toHaveAttribute("href", "/stickers");
  });

  test("스티커가 없거나 모두 본 것이면 표시가 보이지 않는다", () => {
    render(<TodayScreen />);
    expect(screen.queryByText(/새 스티커가 왔어요/)).not.toBeInTheDocument();
  });

  test("스티커판을 열면 새 스티커 표시가 사라진다", () => {
    saveStickers([sticker()]);
    const first = render(<TodayScreen />);
    expect(screen.getByText(/새 스티커가 왔어요/)).toBeInTheDocument();
    first.unmount();

    const board = render(<StickerBoardScreen />);
    board.unmount();
    render(<TodayScreen />);

    expect(screen.queryByText(/새 스티커가 왔어요/)).not.toBeInTheDocument();
  });

  test("머리 오른쪽에 엄마 화면으로 가는 진입 버튼이 있다", () => {
    render(<TodayScreen />);

    expect(screen.getByRole("link", { name: "엄마" })).toHaveAttribute("href", "/mom");
  });
});
