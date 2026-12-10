import { expect, test } from "@playwright/test";

test("홈 화면이 열리고 오늘 할 일 제목과 아래 탭이 보인다", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Steady");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("오늘 할 일");
  await expect(page.getByRole("link", { name: /루틴/ })).toBeVisible();
});
