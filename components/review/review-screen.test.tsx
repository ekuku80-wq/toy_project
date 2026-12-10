import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { ReviewScreen } from "@/components/review/review-screen";
import { TodayScreen } from "@/components/today/today-screen";
import { loadReflections } from "@/lib/storage/reflections";
import type { Task } from "@/lib/today";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const TASKS = "steady:tasks:v1";
const REFLECTIONS = "steady:reflections:v1";
const NOW = "2026-12-10T12:00:00+09:00";
const task = (id: string, done: boolean): Task => ({
  id,
  date: "2026-12-10",
  title: `할 일 ${id}`,
  subject: "수학",
  zone: "아침",
  memo: "",
  done,
  doneAt: done ? "2026-12-10T01:00:00.000Z" : null,
});
const stored = () => loadReflections();

beforeEach(() => {
  localStorage.clear();
  push.mockClear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(NOW));
});
afterEach(() => vi.useRealTimers());

function fillAll() {
  fireEvent.click(screen.getByRole("button", { name: "집중 4점" }));
  fireEvent.click(screen.getByRole("button", { name: "이해 3점" }));
  fireEvent.click(screen.getByRole("button", { name: "기분 좋아요" }));
  fireEvent.change(screen.getByLabelText("잘한 점 한 줄"), { target: { value: "끝까지 풀었다" } });
}

test("머리에 날짜와 오늘 할 일의 완료 수가 보인다", () => {
  localStorage.setItem(TASKS, JSON.stringify([task("a", true), task("b", true), task("c", false)]));
  render(<ReviewScreen />);

  expect(screen.getByRole("heading", { level: 1, name: "하루 돌아보기" })).toBeInTheDocument();
  expect(screen.getByText("12월 10일 · 3개 중 2개 완료")).toBeInTheDocument();
});

test("오늘 할 일이 없어도 쓸 수 있고, 머리에는 날짜만 보인다", () => {
  render(<ReviewScreen />);
  expect(screen.getByText("12월 10일")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "저장하기" })).toBeInTheDocument();
});

test("빠진 항목이 있으면 저장하지 않고 어느 항목인지 알려 준다", () => {
  render(<ReviewScreen />);
  fireEvent.click(screen.getByRole("button", { name: "집중 4점" }));
  fireEvent.click(screen.getByRole("button", { name: "저장하기" }));

  expect(screen.getByRole("alert")).toHaveTextContent("이해, 기분, 잘한 점");
  expect(stored()).toEqual([]);
  expect(push).not.toHaveBeenCalled();
});

test("내일 신경 쓸 점은 비워도 저장되고 오늘 화면으로 돌아간다", () => {
  render(<ReviewScreen />);
  fillAll();
  fireEvent.click(screen.getByRole("button", { name: "저장하기" }));

  expect(stored()).toEqual([
    { date: "2026-12-10", focus: 4, understanding: 3, mood: 4, good: "끝까지 풀었다", next: "" },
  ]);
  expect(push).toHaveBeenCalledWith("/");
});

test("선택한 칸은 눌린 상태로 보이고, 다시 눌러도 풀리지 않는다", () => {
  render(<ReviewScreen />);
  const four = screen.getByRole("button", { name: "집중 4점" });
  fireEvent.click(four);
  expect(four).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(four);
  expect(four).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: "집중 2점" }));
  expect(four).toHaveAttribute("aria-pressed", "false");
});

test("저장한 뒤 다시 열면 값이 그대로 있고, 고쳐 저장해도 기록은 하나다", () => {
  const first = render(<ReviewScreen />);
  fillAll();
  fireEvent.change(screen.getByLabelText(/내일 더 신경 쓸 점/), { target: { value: "일찍 시작하기" } });
  fireEvent.click(screen.getByRole("button", { name: "저장하기" }));
  first.unmount();

  render(<ReviewScreen />);
  expect(screen.getByRole("button", { name: "집중 4점" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "이해 3점" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "기분 좋아요" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByLabelText("잘한 점 한 줄")).toHaveValue("끝까지 풀었다");
  expect(screen.getByLabelText(/내일 더 신경 쓸 점/)).toHaveValue("일찍 시작하기");

  fireEvent.click(screen.getByRole("button", { name: "집중 1점" }));
  fireEvent.change(screen.getByLabelText("잘한 점 한 줄"), { target: { value: "고쳤다" } });
  fireEvent.click(screen.getByRole("button", { name: "고쳐서 저장하기" }));

  expect(stored()).toHaveLength(1);
  expect(stored()[0]).toMatchObject({ focus: 1, good: "고쳤다" });
});

test("오늘 화면 버튼은 쓰기 전에는 쓰기, 쓴 뒤에는 고치기이고 다음 날에는 다시 쓰기다", () => {
  const view = render(<TodayScreen />);
  expect(screen.getByRole("link", { name: /하루 돌아보기 쓰기/ })).toHaveAttribute("href", "/review");
  view.unmount();

  localStorage.setItem(
    REFLECTIONS,
    JSON.stringify([{ date: "2026-12-10", focus: 3, understanding: 3, mood: 3, good: "응", next: "" }]),
  );
  const same = render(<TodayScreen />);
  expect(screen.getByRole("link", { name: /하루 돌아보기 고치기/ })).toBeInTheDocument();
  same.unmount();

  vi.setSystemTime(new Date("2026-12-11T09:00:00+09:00"));
  render(<TodayScreen />);
  expect(screen.getByRole("link", { name: /하루 돌아보기 쓰기/ })).toBeInTheDocument();
  expect(stored()).toHaveLength(1);
});
