import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { RecordsScreen } from "@/components/records/records-screen";
import type { Routine } from "@/lib/routines";
import type { Task } from "@/lib/today";

const TASKS_KEY = "steady:tasks:v1";
const ROUTINES_KEY = "steady.routines.v1";

const task = (over: Partial<Task> & Pick<Task, "id" | "date">): Task => ({
  title: "수학 문제집",
  subject: "수학",
  zone: "아침",
  memo: "",
  done: false,
  doneAt: null,
  ...over,
});
const routine: Routine = {
  id: "r1",
  title: "영단어 외우기",
  subject: "영어",
  zone: "아침",
  days: [0, 1, 2, 3, 4, 5, 6],
  enabled: true,
  lastGeneratedDate: null,
};
function seed(tasks: Task[], routines: Routine[] = [routine]) {
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  localStorage.setItem(ROUTINES_KEY, JSON.stringify(routines));
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-10T12:00:00+09:00")); // 목요일
});
afterEach(() => vi.useRealTimers());

const cell = (name: string) => screen.getByRole("img", { name });

test("기록 탭은 이번 주 기록을 주간으로 먼저 보여 준다", () => {
  render(<RecordsScreen />);
  expect(screen.getByRole("heading", { level: 1, name: "이번 주 기록" })).toBeInTheDocument();
  expect(screen.getByText("12월 7일 ~ 13일")).toBeInTheDocument();
});

test("월요일 영단어 루틴을 완료하면 체크표의 영단어-월 칸이 완료다", () => {
  seed([
    task({ id: "a", date: "2026-12-07", title: "영단어 외우기", subject: "영어", routineId: "r1", done: true }),
    task({ id: "b", date: "2026-12-08", title: "영단어 외우기", subject: "영어", routineId: "r1" }),
  ]);
  render(<RecordsScreen />);
  expect(cell("영단어 외우기 월요일 완료")).toBeInTheDocument();
  expect(cell("영단어 외우기 화요일 안 함")).toBeInTheDocument();
  expect(cell("영단어 외우기 금요일 예정")).toBeInTheDocument();
  expect(screen.getByText("완료", { selector: "li" })).toBeInTheDocument();
});

test("주간 요약은 오늘까지의 완료율과 지난주 완료율을 보여 준다", () => {
  seed([
    task({ id: "a", date: "2026-12-07", done: true }),
    task({ id: "b", date: "2026-12-08", done: false }),
    task({ id: "c", date: "2026-12-11", done: false }), // 내일 계획은 세지 않는다
    task({ id: "d", date: "2026-12-02", done: true }),
  ]);
  render(<RecordsScreen />);
  expect(screen.getByText("50%")).toBeInTheDocument();
  expect(screen.getByText("오늘까지 2개 중 1개 완료")).toBeInTheDocument();
  expect(screen.getByText(/지난주\s+100%/)).toBeInTheDocument();
  expect(screen.getByText("수학")).toBeInTheDocument();
  expect(screen.getByText("1/2")).toBeInTheDocument();
});

test("지난주로 넘기면 지난주 기록이 나오고 다음 주로 돌아올 수 있다", () => {
  seed([task({ id: "d", date: "2026-12-02", done: true })]);
  render(<RecordsScreen />);

  fireEvent.click(screen.getByRole("button", { name: "지난주" }));
  expect(screen.getByRole("heading", { level: 1, name: "지난주 기록" })).toBeInTheDocument();
  expect(screen.getByText("11월 30일 ~ 12월 6일")).toBeInTheDocument();
  expect(screen.getByText("100%")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "다음 주" }));
  expect(screen.getByRole("heading", { level: 1, name: "이번 주 기록" })).toBeInTheDocument();
});

test("할 일도 루틴도 없는 주는 오류 없이 빈 상태 안내를 보여 준다", () => {
  render(<RecordsScreen />);
  expect(screen.getByText("이 주에는 루틴 기록이 없어요")).toBeInTheDocument();
  expect(screen.getByText("이 주에는 할 일이 없어요")).toBeInTheDocument();
  expect(screen.getByText(/지난주\s+기록 없음/)).toBeInTheDocument();
});

test("월간 달력은 12월 10일 8개 중 6개 완료를 그날 칸에 반영하고 눌러서 그날 상세를 본다", () => {
  const day = Array.from({ length: 8 }, (_, i) =>
    task({ id: `t${i}`, date: "2026-12-10", title: `할 일 ${i + 1}`, done: i < 6, memo: i === 0 ? "12쪽" : "" }),
  );
  seed(day);
  render(<RecordsScreen />);
  fireEvent.click(screen.getByRole("button", { name: "월간" }));

  expect(screen.getByRole("heading", { level: 1, name: "이번 달 기록" })).toBeInTheDocument();
  const ten = screen.getByRole("button", { name: "12월 10일 8개 중 6개 완료" });
  expect(ten.className).toMatch(/bg-mint(\s|$)/); // 중간 농도
  expect(ten).toHaveClass("border-primary"); // 오늘

  // 오늘이 기본 선택이라 상세가 이미 보인다
  expect(screen.getByRole("heading", { name: "12월 10일 (목) · 6/8 완료" })).toBeInTheDocument();
  expect(screen.getByText("쓴 돌아보기가 없어요")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "12월 1일" }));
  expect(screen.getByRole("heading", { name: "12월 1일 (화) · 할 일 없음" })).toBeInTheDocument();
  expect(screen.getByText("이 날은 할 일이 없었어요")).toBeInTheDocument();
});

test("다른 달로 가면 날짜를 고르기 전 안내가 보이고 다음 달은 한 달까지만 간다", () => {
  render(<RecordsScreen />);
  fireEvent.click(screen.getByRole("button", { name: "월간" }));

  fireEvent.click(screen.getByRole("button", { name: "이전 달" }));
  expect(screen.getByText("날짜를 눌러 보세요")).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 1, name: "11월 기록" })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "다음 달" }));
  fireEvent.click(screen.getByRole("button", { name: "다음 달" }));
  expect(screen.getByRole("button", { name: "다음 달" })).toBeDisabled();
  expect(within(screen.getByRole("group", { name: /달력/ })).getAllByRole("button")).toHaveLength(31);
});

test("기록을 보는 동안 저장된 할 일과 루틴은 바뀌지 않는다", () => {
  seed([task({ id: "a", date: "2026-12-07", done: true })]);
  const before = [localStorage.getItem(TASKS_KEY), localStorage.getItem(ROUTINES_KEY)];
  render(<RecordsScreen />);
  fireEvent.click(screen.getByRole("button", { name: "월간" }));
  fireEvent.click(screen.getByRole("button", { name: "12월 7일 1개 중 1개 완료" }));
  expect([localStorage.getItem(TASKS_KEY), localStorage.getItem(ROUTINES_KEY)]).toEqual(before);
});

test("그날 쓴 하루 돌아보기가 있으면 점수, 기분, 글이 상세에 보인다", () => {
  seed([task({ id: "a", date: "2026-12-10", done: true })]);
  localStorage.setItem(
    "steady:reflections:v1",
    JSON.stringify([
      { date: "2026-12-10", focus: 4, understanding: 3, mood: 3, good: "오답 노트를 꼼꼼히 썼어요", next: "서술형 천천히 읽기" },
    ]),
  );
  render(<RecordsScreen />);
  fireEvent.click(screen.getByRole("button", { name: "월간" }));

  expect(screen.getByText("집중 4/5")).toBeInTheDocument();
  expect(screen.getByText("이해 3/5")).toBeInTheDocument();
  expect(screen.getByText(/🙂/)).toBeInTheDocument();
  expect(screen.getByText("오답 노트를 꼼꼼히 썼어요")).toBeInTheDocument();
  expect(screen.getByText("내일 더 신경 쓸 점: 서술형 천천히 읽기")).toBeInTheDocument();
  expect(screen.queryByText("쓴 돌아보기가 없어요")).toBeNull();
});

test("칭찬 스티커를 받은 날 칸에는 🌼가 붙고 받지 않은 날에는 붙지 않는다", () => {
  seed([
    task({ id: "a", date: "2026-12-10", done: true }),
    task({ id: "b", date: "2026-12-09", done: true }),
  ]);
  localStorage.setItem(
    "steady:stickers:v1",
    JSON.stringify([
      { targetType: "task", targetId: "a", date: "2026-12-10", kind: "careful", note: "", seen: true },
      { targetType: "reflection", targetId: "2026-12-10", date: "2026-12-10", kind: "best", note: "", seen: false },
    ]),
  );
  render(<RecordsScreen />);
  fireEvent.click(screen.getByRole("button", { name: "월간" }));

  const received = screen.getByRole("button", { name: "12월 10일 1개 중 1개 완료 칭찬 스티커 받음" });
  expect(within(received).getAllByText("🌼")).toHaveLength(1); // 한 날에 스티커가 둘이어도 🌼는 하나
  const none = screen.getByRole("button", { name: "12월 9일 1개 중 1개 완료" });
  expect(within(none).queryByText("🌼")).toBeNull();
  expect(within(screen.getByRole("group", { name: /달력/ })).getAllByText("🌼")).toHaveLength(1);
});
