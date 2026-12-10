import { beforeEach, describe, expect, test } from "vitest";

import { hasPin, isValidPin, savePin, verifyPin } from "@/lib/pin";

const KEY = "steady:mom-pin:v1";

beforeEach(() => {
  localStorage.clear();
});

describe("PIN 형식", () => {
  test("숫자 4자리만 PIN이다", () => {
    expect(isValidPin("1234")).toBe(true);
    expect(isValidPin("0000")).toBe(true);
    expect(isValidPin("123")).toBe(false);
    expect(isValidPin("12345")).toBe(false);
    expect(isValidPin("12a4")).toBe(false);
    expect(isValidPin("")).toBe(false);
  });
});

describe("PIN 저장과 확인", () => {
  test("처음에는 PIN이 없다", () => {
    expect(hasPin()).toBe(false);
  });

  test("정한 PIN은 맞으면 통과하고 틀리면 막힌다", async () => {
    await savePin("2468");

    expect(hasPin()).toBe(true);
    expect(await verifyPin("2468")).toBe(true);
    expect(await verifyPin("2469")).toBe(false);
    expect(await verifyPin("")).toBe(false);
  });

  test("저장소에는 PIN 원문이 아니라 해시만 남는다", async () => {
    await savePin("2468");

    const raw = localStorage.getItem(KEY) ?? "";
    expect(raw).not.toContain("2468");
    expect(JSON.parse(raw)).toEqual({ salt: expect.any(String), hash: expect.stringMatching(/^[0-9a-f]{64}$/) });
  });

  test("같은 PIN이어도 정할 때마다 저장되는 값이 다르다", async () => {
    await savePin("2468");
    const first = localStorage.getItem(KEY);
    await savePin("2468");

    expect(localStorage.getItem(KEY)).not.toBe(first);
  });

  test("형식이 틀린 PIN은 저장하지 않는다", async () => {
    await expect(savePin("12")).rejects.toThrow();
    expect(hasPin()).toBe(false);
  });

  test("저장된 값이 깨져 있으면 PIN이 없는 것으로 본다", async () => {
    localStorage.setItem(KEY, "깨짐");

    expect(hasPin()).toBe(false);
    expect(await verifyPin("1234")).toBe(false);
  });
});
