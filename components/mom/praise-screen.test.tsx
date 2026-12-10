import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { PraiseScreen } from "@/components/mom/praise-screen";
import { saveReflections } from "@/lib/storage/reflections";
import { loadStickers, saveStickers } from "@/lib/storage/stickers";
import { saveTasks } from "@/lib/storage/tasks";
import type { Reflection } from "@/lib/reflections";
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
    done: true,
    doneAt: "2026-12-10T01:00:00.000Z",
    ...overrides,
  };
}

const reflection: Reflection = {
  date: TODAY,
  focus: 4,
  understanding: 3,
  mood: 4,
  good: "영단어 40개를 끝까지 외웠어요",
  next: "",
};

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-10T12:00:00+09:00"));
});

afterEach(() => {
  vi.useRealTimers();
});

const reflectionCard = () => screen.getByRole("region", { name: "하루 돌아보기" });
const taskList = () => screen.getByRole("region", { name: "완료한 할 일" });

describe("칭찬하기 머리", () => {
  test("엄마 화면 날짜와 제목, 날짜 선택이 보인다", () => {
    render(<PraiseScreen />);

    expect(screen.getByText("엄마 화면 · 12월 10일")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "칭찬하기" })).toBeInTheDocument();
    expect(screen.getByText("12월 10일 (목)")).toBeInTheDocument();
  });

  test("오늘 다음 날짜로는 넘어가지 못하고, 전날로는 갈 수 있다", () => {
    saveTasks([task({ title: "어제 일", date: "2026-12-09" }), task({ title: "오늘 일" })]);
    render(<PraiseScreen />);

    expect(screen.getByRole("button", { name: "다음 날" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "전날" }));

    expect(screen.getByText("엄마 화면 · 12월 9일")).toBeInTheDocument();
    expect(within(taskList()).getByText("어제 일")).toBeInTheDocument();
    expect(within(taskList()).queryByText("오늘 일")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다음 날" })).toBeEnabled();
  });
});

describe("하루 돌아보기 카드", () => {
  test("완료 수와 집중·이해·기분, 잘한 점을 보여 준다", () => {
    saveTasks([
      task({ title: "A" }),
      task({ title: "B" }),
      task({ title: "C" }),
      task({ title: "D", done: false, doneAt: null }),
    ]);
    saveReflections([reflection]);
    render(<PraiseScreen />);

    const card = reflectionCard();
    expect(within(card).getByText("4개 중 3개 완료 · 75%")).toBeInTheDocument();
    expect(within(card).getByText("4/5")).toBeInTheDocument();
    expect(within(card).getByText("3/5")).toBeInTheDocument();
    expect(within(card).getByText("😊")).toBeInTheDocument();
    expect(within(card).getByText("영단어 40개를 끝까지 외웠어요")).toBeInTheDocument();
  });

  test("하루 돌아보기가 없는 날에는 쓰지 않았다는 안내가 나오고 스티커를 고를 수 없다", () => {
    saveTasks([task({ title: "A" })]);
    render(<PraiseScreen />);

    const card = reflectionCard();
    expect(within(card).getByText(/하루 돌아보기를 쓰지 않았어요/)).toBeInTheDocument();
    expect(within(card).queryByRole("button", { name: /고르기/ })).not.toBeInTheDocument();
  });

  test("스티커 5종이 모두 보이고, 고르기 전에는 붙일 수 없다", () => {
    saveReflections([reflection]);
    render(<PraiseScreen />);

    const picker = within(reflectionCard());
    for (const name of ["꼼꼼해요", "끝까지 했어요", "스스로 했어요", "많이 늘었어요", "최고의 하루"]) {
      expect(picker.getByRole("button", { name: `${name} 고르기` })).toBeInTheDocument();
    }
    expect(picker.getByRole("button", { name: "스티커 붙이기" })).toBeDisabled();
  });

  test("고르면 언제 쓰면 좋은지 안내가 보이고, 붙이면 보지 않은 스티커로 저장된다", () => {
    saveReflections([reflection]);
    render(<PraiseScreen />);
    const picker = within(reflectionCard());

    fireEvent.click(picker.getByRole("button", { name: "스스로 했어요 고르기" }));
    expect(picker.getByText("말하지 않아도 루틴을 지켰을 때")).toBeInTheDocument();
    fireEvent.change(picker.getByLabelText("한마디 (선택)"), { target: { value: "알아서 해냈구나" } });
    fireEvent.click(picker.getByRole("button", { name: "스티커 붙이기" }));

    expect(loadStickers()).toEqual([
      {
        targetType: "reflection",
        targetId: TODAY,
        date: TODAY,
        kind: "self",
        note: "알아서 해냈구나",
        seen: false,
      },
    ]);
    const after = within(reflectionCard());
    expect(after.getByText("✋ 스스로 했어요")).toBeInTheDocument();
    expect(after.getByText(/알아서 해냈구나/)).toBeInTheDocument();
  });

  test("한마디는 비워도 붙일 수 있다", () => {
    saveReflections([reflection]);
    render(<PraiseScreen />);
    const picker = within(reflectionCard());

    fireEvent.click(picker.getByRole("button", { name: "최고의 하루 고르기" }));
    fireEvent.click(picker.getByRole("button", { name: "스티커 붙이기" }));

    expect(loadStickers()[0]).toMatchObject({ kind: "best", note: "" });
  });

  test("이미 붙인 스티커는 바꿀 수 있고 새로 쌓이지 않는다", () => {
    saveReflections([reflection]);
    const placed: Sticker = {
      targetType: "reflection",
      targetId: TODAY,
      date: TODAY,
      kind: "careful",
      note: "처음",
      seen: true,
    };
    saveStickers([placed]);
    render(<PraiseScreen />);

    fireEvent.click(within(reflectionCard()).getByRole("button", { name: "바꾸기" }));
    const picker = within(reflectionCard());
    expect(picker.getByRole("button", { name: "꼼꼼해요 고르기" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(picker.getByRole("button", { name: "끝까지 했어요 고르기" }));
    fireEvent.click(picker.getByRole("button", { name: "스티커 바꾸기" }));

    const stored = loadStickers();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ kind: "finish", seen: true });
  });
});

describe("완료한 할 일 목록", () => {
  test("완료한 할 일만 나오고 완료하지 않은 할 일은 나오지 않는다", () => {
    saveTasks([
      task({ title: "끝낸 일" }),
      task({ title: "못 끝낸 일", done: false, doneAt: null }),
      task({ title: "다른 날 일", date: "2026-12-09" }),
    ]);
    render(<PraiseScreen />);

    const list = within(taskList());
    expect(list.getByText("끝낸 일")).toBeInTheDocument();
    expect(list.queryByText("못 끝낸 일")).not.toBeInTheDocument();
    expect(list.queryByText("다른 날 일")).not.toBeInTheDocument();
  });

  test("완료한 할 일이 없으면 안내가 나온다", () => {
    render(<PraiseScreen />);

    expect(within(taskList()).getByText("완료한 할 일이 아직 없어요")).toBeInTheDocument();
  });

  test("할 일을 누르면 스티커를 붙일 수 있고, 붙이면 그 할 일에 표시된다", () => {
    const target = task({ title: "영어 단어", memo: "Day 12" });
    saveTasks([target, task({ title: "독서" })]);
    render(<PraiseScreen />);

    fireEvent.click(within(taskList()).getAllByRole("button", { name: "누르면 붙이기" })[0]);
    const picker = within(screen.getByRole("group", { name: "영어 단어 스티커 고르기" }));
    fireEvent.click(picker.getByRole("button", { name: "꼼꼼해요 고르기" }));
    fireEvent.click(picker.getByRole("button", { name: "스티커 붙이기" }));

    expect(loadStickers()).toEqual([
      { targetType: "task", targetId: target.id, date: TODAY, kind: "careful", note: "", seen: false },
    ]);
    expect(within(taskList()).getByRole("button", { name: "꼼꼼해요 스티커 바꾸기" })).toBeInTheDocument();
    expect(within(taskList()).getAllByRole("button", { name: "누르면 붙이기" })).toHaveLength(1);
  });

  test("붙은 스티커를 다시 누르면 같은 스티커를 바꾼다", () => {
    const target = task({ title: "영어 단어" });
    saveTasks([target]);
    saveStickers([
      { targetType: "task", targetId: target.id, date: TODAY, kind: "careful", note: "", seen: true },
    ]);
    render(<PraiseScreen />);

    fireEvent.click(within(taskList()).getByRole("button", { name: "꼼꼼해요 스티커 바꾸기" }));
    const picker = within(screen.getByRole("group", { name: "영어 단어 스티커 고르기" }));
    fireEvent.click(picker.getByRole("button", { name: "최고의 하루 고르기" }));
    fireEvent.click(picker.getByRole("button", { name: "스티커 바꾸기" }));

    expect(loadStickers()).toHaveLength(1);
    expect(loadStickers()[0].kind).toBe("best");
  });

  test("완료를 취소했거나 삭제한 할 일에 붙은 스티커는 스티커 목록에 남는다", () => {
    const target = task({ title: "영어 단어" });
    saveTasks([{ ...target, done: false, doneAt: null }]);
    saveStickers([
      { targetType: "task", targetId: target.id, date: TODAY, kind: "careful", note: "", seen: true },
    ]);
    render(<PraiseScreen />);

    expect(within(taskList()).queryByText("영어 단어")).not.toBeInTheDocument();
    expect(loadStickers()).toHaveLength(1);
  });
});

describe("입력 칸", () => {
  test("하루 돌아보기와 할 일의 한마디 입력 칸은 서로 다른 칸이고 라벨이 각자 칸을 가리킨다", () => {
    saveTasks([task({ title: "영어 단어" })]);
    saveReflections([reflection]);
    render(<PraiseScreen />);

    fireEvent.click(within(taskList()).getByRole("button", { name: "누르면 붙이기" }));
    const inputs = screen.getAllByLabelText("한마디 (선택)");

    expect(inputs).toHaveLength(2);
    expect(new Set(inputs.map((input) => input.id)).size).toBe(2);
  });
});

describe("기존 기록", () => {
  test("스티커를 붙여도 할 일과 하루 돌아보기 기록은 바뀌지 않는다", () => {
    saveTasks([task({ title: "영어 단어" })]);
    saveReflections([reflection]);
    const tasksBefore = localStorage.getItem("steady:tasks:v1");
    const reflectionsBefore = localStorage.getItem("steady:reflections:v1");
    render(<PraiseScreen />);

    fireEvent.click(within(taskList()).getByRole("button", { name: "누르면 붙이기" }));
    const taskPicker = within(screen.getByRole("group", { name: "영어 단어 스티커 고르기" }));
    fireEvent.click(taskPicker.getByRole("button", { name: "꼼꼼해요 고르기" }));
    fireEvent.click(taskPicker.getByRole("button", { name: "스티커 붙이기" }));
    const picker = within(reflectionCard());
    fireEvent.click(picker.getByRole("button", { name: "최고의 하루 고르기" }));
    fireEvent.click(picker.getByRole("button", { name: "스티커 붙이기" }));

    expect(localStorage.getItem("steady:tasks:v1")).toBe(tasksBefore);
    expect(localStorage.getItem("steady:reflections:v1")).toBe(reflectionsBefore);
    expect(loadStickers()).toHaveLength(2);
  });
});
