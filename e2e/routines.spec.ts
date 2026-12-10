import { expect, test } from "@playwright/test";

test("루틴을 추가하고 끄고 고치고 삭제한다", async ({ page }) => {
  await page.goto("/routines");
  await expect(page.getByText("첫 루틴을 만들어 보세요")).toBeVisible();

  await page.getByRole("button", { name: "+ 루틴 추가" }).click();

  // 비어 있으면 저장되지 않고 안내가 나온다.
  await page.getByRole("button", { name: "저장하기" }).click();
  await expect(page.getByText("과제명을 적어 주세요.")).toBeVisible();
  await expect(page.getByText("과목을 골라 주세요.")).toBeVisible();
  await expect(page.getByText("요일을 하나 이상 골라 주세요.")).toBeVisible();

  await page.getByLabel("과제명").fill("수학 문제집");
  await page.getByRole("button", { name: "수학" }).click();
  for (const day of ["월", "수", "금"]) {
    await page.getByRole("button", { name: `${day}요일` }).click();
  }
  await page.getByRole("button", { name: "저장하기" }).click();

  await expect(page.getByRole("heading", { name: "수학 문제집" })).toBeVisible();
  await expect(page.getByText("주 3회")).toBeVisible();

  // 새로고침해도 남는다.
  await page.reload();
  await expect(page.getByRole("heading", { name: "수학 문제집" })).toBeVisible();

  // 끄기
  const toggle = page.getByRole("switch", { name: "수학 문제집 켜기/끄기" });
  await toggle.click();
  await expect(page.getByText("주 3회 · 꺼져 있어요")).toBeVisible();

  // 고치기
  await page.getByRole("button", { name: "수학 문제집 고치기" }).click();
  await page.getByLabel("과제명").fill("수학 심화");
  await page.getByRole("button", { name: "저장하기" }).click();
  await expect(page.getByRole("heading", { name: "수학 심화" })).toBeVisible();

  // 삭제
  await page.getByRole("button", { name: "수학 심화 고치기" }).click();
  await page.getByRole("button", { name: "이 루틴 삭제" }).click();
  await page.getByRole("button", { name: "삭제", exact: true }).click();
  await expect(page.getByText("첫 루틴을 만들어 보세요")).toBeVisible();
});
