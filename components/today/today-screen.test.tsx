import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { TodayScreen } from "@/components/today/today-screen";
import type { Task } from "@/lib/tasks";

const KEY = "steady:tasks:v1";
const NOW = "2026-12-10T12:00:00+09:00"; // 목요일 낮
const task = (over: Partial<Task> & Pick<Task, "id">): Task => ({
  date: "2026-12-10",
  subject: "수학",
  title: "수학 문제집",
  range: "12~15쪽",
  done: false,
  ...over,
});
const seed = (tasks: Task[]) => localStorage.setItem(KEY, JSON.stringify(tasks));

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(NOW));
});
afterEach(() => vi.useRealTimers());

function addFromForm(opts: { day: "오늘" | "내일"; subject: string; title: string; range?: string }) {
  fireEvent.click(screen.getByRole("button", { name: opts.day }));
  fireEvent.click(screen.getByRole("button", { name: opts.subject }));
  fireEvent.change(screen.getByLabelText("할 일 이름"), { target: { value: opts.title } });
  if (opts.range) fireEvent.change(screen.getByLabelText(/범위/), { target: { value: opts.range } });
  fireEvent.click(screen.getByRole("button", { name: `${opts.day} 할 일 추가` }));
}

test("오늘 화면에 오늘 날짜의 할 일이 과목, 이름, 범위와 함께 보인다", () => {
  seed([task({ id: "a" }), task({ id: "b", date: "2026-12-11", title: "내일 것" })]);
  render(<TodayScreen />);

  expect(screen.getByRole("heading", { level: 1, name: "오늘 할 일" })).toBeInTheDocument();
  expect(screen.getByText("12월 10일 목요일")).toBeInTheDocument();
  const row = screen.getByRole("checkbox", { name: "수학 문제집" }).closest("li")!;
  expect(within(row).getByText("수학")).toBeInTheDocument();
  expect(within(row).getByText("12~15쪽")).toBeInTheDocument();
  expect(within(screen.getByRole("region", { name: "오늘 할 일 목록" })).queryByText("내일 것")).toBeNull();
});

test("누르면 완료, 다시 누르면 완료 취소이고 완료 수가 바로 바뀐다", () => {
  seed([task({ id: "a" }), task({ id: "b", title: "영어 단어", subject: "영어" })]);
  render(<TodayScreen />);
  expect(screen.getByText("2개 중 0개 완료 · 0%")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("checkbox", { name: "수학 문제집" }));
  expect(screen.getByText("2개 중 1개 완료 · 50%")).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "수학 문제집" })).toBeChecked();

  fireEvent.click(screen.getByRole("checkbox", { name: "수학 문제집" }));
  expect(screen.getByText("2개 중 0개 완료 · 0%")).toBeInTheDocument();
});

test("할 일을 모두 완료하면 스티커가 보이고 하나를 취소하면 사라진다", () => {
  seed([task({ id: "a" }), task({ id: "b", title: "영어 단어", subject: "영어" })]);
  render(<TodayScreen />);
  expect(screen.queryByText("스티커를 받았어요")).toBeNull();

  fireEvent.click(screen.getByRole("checkbox", { name: "수학 문제집" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "영어 단어" }));
  expect(screen.getByText("스티커를 받았어요")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("checkbox", { name: "영어 단어" }));
  expect(screen.queryByText("스티커를 받았어요")).toBeNull();
});

test("오늘 할 일이 없으면 스티커 없이 추가를 안내하는 빈 상태가 보인다", () => {
  render(<TodayScreen />);
  expect(screen.getByText("오늘 할 일이 아직 없어요")).toBeInTheDocument();
  expect(screen.queryByText("스티커를 받았어요")).toBeNull();
});

test("내일 할 일을 과목, 이름, 범위로 추가하면 내일 계획에 보인다", () => {
  render(<TodayScreen />);
  addFromForm({ day: "내일", subject: "영어", title: "영어 문법", range: "20~23쪽" });

  const tomorrow = screen.getByRole("region", { name: "내일 계획" });
  expect(within(tomorrow).getByText("영어 문법")).toBeInTheDocument();
  expect(within(tomorrow).getByText("20~23쪽")).toBeInTheDocument();
  expect(screen.getByText("오늘 할 일이 아직 없어요")).toBeInTheDocument();
});

test("과목을 고르면 이전에 쓴 이름이 제안되고 고르면 이름이 채워진다", () => {
  seed([task({ id: "a", date: "2026-12-09", title: "수학 문제집" })]);
  render(<TodayScreen />);

  fireEvent.click(screen.getByRole("button", { name: "수학" }));
  fireEvent.click(screen.getByRole("button", { name: "수학 문제집 다시 쓰기" }));
  expect(screen.getByLabelText("할 일 이름")).toHaveValue("수학 문제집");
});

test("오늘 할 일을 직접 추가할 수 있다", () => {
  render(<TodayScreen />);
  addFromForm({ day: "오늘", subject: "국어", title: "비문학 읽기" });
  expect(screen.getByRole("checkbox", { name: "비문학 읽기" })).toBeInTheDocument();
  expect(screen.getByText("1개 중 0개 완료 · 0%")).toBeInTheDocument();
});

test("할 일을 수정하면 바뀐 내용으로 보이고 삭제하면 사라진다", () => {
  seed([task({ id: "a" })]);
  render(<TodayScreen />);

  fireEvent.click(screen.getByRole("button", { name: "수학 문제집 수정" }));
  fireEvent.change(screen.getByLabelText("할 일 이름"), { target: { value: "수학 심화" } });
  fireEvent.click(screen.getByRole("button", { name: "수정 저장" }));
  expect(screen.getByRole("checkbox", { name: "수학 심화" })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "수학 심화 삭제" }));
  expect(screen.queryByRole("checkbox", { name: "수학 심화" })).toBeNull();
});

test("새로고침해도 할 일과 완료 상태가 그대로다", () => {
  const first = render(<TodayScreen />);
  addFromForm({ day: "오늘", subject: "수학", title: "수학 문제집", range: "3쪽" });
  fireEvent.click(screen.getByRole("checkbox", { name: "수학 문제집" }));
  first.unmount();

  render(<TodayScreen />);
  expect(screen.getByRole("checkbox", { name: "수학 문제집" })).toBeChecked();
  expect(screen.getByText("3쪽")).toBeInTheDocument();
});

test("서울 자정이 지나면 어제 계획한 내일 할 일이 오늘로 오고 못 한 할 일은 옮겨 오지 않는다", () => {
  seed([
    task({ id: "a", title: "어제 못 한 일" }),
    task({ id: "b", date: "2026-12-11", title: "계획해 둔 일" }),
  ]);
  render(<TodayScreen />);
  expect(screen.queryByRole("checkbox", { name: "계획해 둔 일" })).toBeNull();

  act(() => {
    vi.setSystemTime(new Date("2026-12-11T00:01:00+09:00"));
    window.dispatchEvent(new Event("focus"));
  });
  const today = screen.getByRole("region", { name: "오늘 할 일 목록" });
  expect(within(today).getByRole("checkbox", { name: "계획해 둔 일" })).toBeInTheDocument();
  expect(within(today).queryByText("어제 못 한 일")).toBeNull();
  expect(screen.getByText("12월 11일 금요일")).toBeInTheDocument();
});

