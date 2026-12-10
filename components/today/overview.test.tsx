import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import { Overview } from "@/components/today/overview";
import type { Task } from "@/lib/today";

const TODAY = "2026-12-10"; // 목요일. 이번 주는 12월 7일부터.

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

describe("한눈에 보기", () => {
  test("기록이 없으면 안내 문구를 보여 준다", () => {
    render(<Overview tasks={[]} routines={[]} reflections={[]} today={TODAY} />);

    expect(screen.getByText("루틴을 추가해 보세요")).toBeInTheDocument();
    expect(screen.getByText("아직 기록이 없어요")).toBeInTheDocument();
    expect(screen.getByText("오늘은 아직 안 썼어요")).toBeInTheDocument();
    expect(screen.getByText("준비 중이에요")).toBeInTheDocument();
  });

  test("이번 주 완료율을 계산해 보여 주고 각 카드가 해당 화면으로 이어진다", () => {
    const tasks = [
      task({ done: true }),
      task({ date: "2026-12-08", done: true }),
      task({ date: "2026-12-09" }),
      task({ date: "2026-12-01", done: true }), // 지난주는 세지 않는다
    ];
    render(<Overview tasks={tasks} routines={[]} reflections={[]} today={TODAY} />);

    expect(screen.getByText("완료율 67%")).toBeInTheDocument();
    const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(["/routines", "/records", "/review", "/stickers"]);
  });
});
