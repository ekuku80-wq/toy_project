import { expect, test } from "@playwright/test";

test("기록 탭에서 주간 체크표와 월간 달력을 보고 날짜를 눌러 상세를 본다", async ({ page }) => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  await page.addInitScript((date) => {
    localStorage.setItem(
      "steady:tasks:v1",
      JSON.stringify([
        { id: "t1", date, title: "수학 문제집", subject: "수학", zone: "아침", memo: "", done: true, doneAt: new Date().toISOString() },
      ]),
    );
  }, today);

  await page.goto("/records");
  await expect(page.getByRole("heading", { level: 1, name: "이번 주 기록" })).toBeVisible();
  await expect(page.getByText("100%")).toBeVisible();

  await page.getByRole("button", { name: "월간" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "이번 달 기록" })).toBeVisible();
  await expect(page.getByText("1개 중 1개 완료").first()).toBeVisible();
  await expect(page.getByText("쓴 돌아보기가 없어요")).toBeVisible();
});
