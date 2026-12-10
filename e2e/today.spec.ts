import { expect, test } from "@playwright/test";

test("오늘 할 일을 추가해 완료하면 스티커가 보이고 새로고침해도 남는다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("오늘 할 일이 아직 없어요")).toBeVisible();

  await page.getByRole("button", { name: "수학", exact: true }).click();
  await page.getByLabel("할 일 이름").fill("수학 문제집");
  await page.getByLabel(/범위/).fill("12~15쪽");
  await page.getByRole("button", { name: "오늘 할 일 추가" }).click();

  await page.getByRole("checkbox", { name: "수학 문제집" }).click();
  await expect(page.getByText("1개 중 1개 완료 · 100%")).toBeVisible();
  await expect(page.getByText("스티커를 받았어요")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("checkbox", { name: "수학 문제집" })).toBeChecked();
});
