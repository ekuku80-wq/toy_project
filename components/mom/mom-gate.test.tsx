import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { MomGate } from "@/components/mom/mom-gate";
import { savePin } from "@/lib/pin";

const PIN_KEY = "steady:mom-pin:v1";

function Secret() {
  return <p>엄마 화면 안쪽</p>;
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

beforeEach(() => {
  localStorage.clear();
});

describe("PIN이 아직 없을 때", () => {
  test("PIN을 정하는 화면이 나오고 안쪽은 보이지 않는다", async () => {
    render(<MomGate><Secret /></MomGate>);

    expect(await screen.findByRole("heading", { level: 1, name: "엄마 PIN 정하기" })).toBeInTheDocument();
    expect(screen.queryByText("엄마 화면 안쪽")).not.toBeInTheDocument();
  });

  test("두 번 입력한 값이 같으면 PIN이 정해지고 엄마 화면이 열린다", async () => {
    render(<MomGate><Secret /></MomGate>);
    await screen.findByLabelText("PIN 4자리");

    type("PIN 4자리", "1357");
    type("PIN 한 번 더", "1357");
    fireEvent.click(screen.getByRole("button", { name: "PIN 정하기" }));

    expect(await screen.findByText("엄마 화면 안쪽")).toBeInTheDocument();
    expect(localStorage.getItem(PIN_KEY)).not.toContain("1357");
  });

  test("두 번 입력한 값이 다르면 정해지지 않고 안내가 나온다", async () => {
    render(<MomGate><Secret /></MomGate>);
    await screen.findByLabelText("PIN 4자리");

    type("PIN 4자리", "1357");
    type("PIN 한 번 더", "1358");
    fireEvent.click(screen.getByRole("button", { name: "PIN 정하기" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("두 번 입력한 PIN이 같지 않아요");
    expect(screen.queryByText("엄마 화면 안쪽")).not.toBeInTheDocument();
    expect(localStorage.getItem(PIN_KEY)).toBeNull();
  });

  test("숫자 4자리가 아니면 정해지지 않는다", async () => {
    render(<MomGate><Secret /></MomGate>);
    await screen.findByLabelText("PIN 4자리");

    type("PIN 4자리", "12");
    type("PIN 한 번 더", "12");
    fireEvent.click(screen.getByRole("button", { name: "PIN 정하기" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("숫자 4자리");
    expect(localStorage.getItem(PIN_KEY)).toBeNull();
  });
});

describe("해시 기능을 쓸 수 없을 때", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("PIN을 정하려 해도 안내가 나오고 엄마 화면은 열리지 않는다", async () => {
    vi.spyOn(crypto.subtle, "digest").mockRejectedValue(new TypeError("unavailable"));
    render(<MomGate><Secret /></MomGate>);
    await screen.findByLabelText("PIN 4자리");

    type("PIN 4자리", "1357");
    type("PIN 한 번 더", "1357");
    fireEvent.click(screen.getByRole("button", { name: "PIN 정하기" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("이 주소에서는 PIN을 쓸 수 없어요");
    expect(screen.queryByText("엄마 화면 안쪽")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "PIN 정하기" })).toBeEnabled();
  });
});

describe("PIN이 있을 때", () => {
  beforeEach(async () => {
    await savePin("2468");
  });

  test("PIN을 묻고 안쪽은 보이지 않는다", async () => {
    render(<MomGate><Secret /></MomGate>);

    expect(await screen.findByRole("heading", { level: 1, name: "엄마 화면" })).toBeInTheDocument();
    expect(screen.queryByText("엄마 화면 안쪽")).not.toBeInTheDocument();
  });

  test("PIN이 틀리면 들어갈 수 없고 다시 입력하라는 안내가 나온다", async () => {
    render(<MomGate><Secret /></MomGate>);
    await screen.findByLabelText("PIN 4자리");

    type("PIN 4자리", "1111");
    fireEvent.click(screen.getByRole("button", { name: "들어가기" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("PIN이 맞지 않아요. 다시 입력해 주세요.");
    expect(screen.queryByText("엄마 화면 안쪽")).not.toBeInTheDocument();
  });

  test("PIN이 맞으면 엄마 화면이 열린다", async () => {
    render(<MomGate><Secret /></MomGate>);
    await screen.findByLabelText("PIN 4자리");

    type("PIN 4자리", "2468");
    fireEvent.click(screen.getByRole("button", { name: "들어가기" }));

    expect(await screen.findByText("엄마 화면 안쪽")).toBeInTheDocument();
  });

  test("화면을 새로 열면 다시 PIN을 묻는다", async () => {
    const first = render(<MomGate><Secret /></MomGate>);
    await screen.findByLabelText("PIN 4자리");
    type("PIN 4자리", "2468");
    fireEvent.click(screen.getByRole("button", { name: "들어가기" }));
    await screen.findByText("엄마 화면 안쪽");
    first.unmount();

    render(<MomGate><Secret /></MomGate>);

    expect(await screen.findByLabelText("PIN 4자리")).toBeInTheDocument();
    expect(screen.queryByText("엄마 화면 안쪽")).not.toBeInTheDocument();
  });

  test("아이 화면으로 돌아가는 링크가 있다", async () => {
    render(<MomGate><Secret /></MomGate>);

    expect(await screen.findByRole("link", { name: "아이 화면으로 돌아가기" })).toHaveAttribute("href", "/");
  });
});
