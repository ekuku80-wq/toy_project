import { expect, test } from "@playwright/test";

test("하루 돌아보기를 저장하면 오늘 화면 버튼이 바뀌고, 다시 열어 고칠 수 있다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /하루 돌아보기 쓰기/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "하루 돌아보기" })).toBeVisible();

  await page.getByRole("button", { name: "저장하기" }).click();
  await expect(page.getByRole("alert")).toContainText("집중");

  await page.getByRole("button", { name: "집중 4점" }).click();
  await page.getByRole("button", { name: "이해 3점" }).click();
  await page.getByRole("button", { name: "기분 좋아요" }).click();
  await page.getByLabel("잘한 점 한 줄").fill("끝까지 풀었다");
  await page.getByRole("button", { name: "저장하기" }).click();

  await expect(page.getByRole("link", { name: /하루 돌아보기 고치기/ })).toBeVisible();
  await page.reload();
  await page.getByRole("link", { name: /하루 돌아보기 고치기/ }).click();

  await expect(page.getByLabel("잘한 점 한 줄")).toHaveValue("끝까지 풀었다");
  await expect(page.getByRole("button", { name: "집중 4점" })).toHaveAttribute("aria-pressed", "true");

  await page.getByLabel("잘한 점 한 줄").fill("고쳤다");
  await page.getByRole("button", { name: "고쳐서 저장하기" }).click();
  await page.getByRole("link", { name: /하루 돌아보기 고치기/ }).click();
  await expect(page.getByLabel("잘한 점 한 줄")).toHaveValue("고쳤다");
});
