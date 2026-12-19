import { expect, test, type Page } from "@playwright/test";

const APP = "/marquette-tracker";
const dayCell = (date: string) => `[data-testid="day-cell"][data-date="${date}"]`;

/** The three days this check logs, relative to the browser's own today. */
function lastThreeDays(): [string, string, string] {
  const now = new Date();
  const key = (daysAgo: number) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo);
    const month = `${date.getMonth() + 1}`.padStart(2, "0");
    const day = `${date.getDate()}`.padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  };
  return [key(2), key(1), key(0)];
}

/** The calendar opens on the current month; logged days may be in the one before it. */
async function showMonth(page: Page, date: string): Promise<void> {
  const now = new Date();
  const target = new Date(`${date}T12:00:00`);
  await page.getByRole("button", { name: "Today", exact: true }).click();
  if (target.getMonth() !== now.getMonth() || target.getFullYear() !== now.getFullYear()) {
    await page.getByRole("button", { name: "Previous month" }).click();
  }
}

async function logPeak(page: Page, date: string): Promise<void> {
  await showMonth(page, date);
  await page.locator(dayCell(date)).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Peak", exact: true }).click();
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toBeHidden();
}

test("logged days and the status summary survive an offline reload", async ({ page, context }) => {
  test.setTimeout(90_000);
  const [older, previous, today] = lastThreeDays();

  await page.goto(`${APP}/#/`);
  await expect(page.getByTestId("calendar-summary")).toContainText(/Cycle \d+/);
  // A fresh profile auto-opens today's unlogged day. Close it before choosing days.
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();

  await logPeak(page, older);
  await logPeak(page, previous);
  await logPeak(page, today);

  await page.getByRole("link", { name: "Status", exact: true }).click();
  const card = page.locator('[data-slot="card"]');
  await expect(card).toContainText(/Status · cycle day \d+/);
  await expect(card).toContainText("Fertile from cycle day");
  await expect(card).toContainText("Peak reading");
  const summaryBefore = (await card.textContent())?.replace(/\s+/g, " ").trim() ?? "";

  // The service worker must control this page before the network is cut.
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect(page.getByTestId("date-trigger")).toHaveText(today);

  await context.setOffline(true);
  await page.reload();
  await expect(card).toHaveText(summaryBefore);

  await page.getByRole("link", { name: "Calendar", exact: true }).click();
  for (const date of [older, previous, today]) {
    await showMonth(page, date);
    await expect(
      page.locator(`${dayCell(date)} [data-testid="calendar-monitor-marker"]`),
    ).toHaveAttribute("title", "Monitor: peak");
  }
});
