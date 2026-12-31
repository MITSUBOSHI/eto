import { test, expect } from "@playwright/test";

test("year fields use bounded number inputs", async ({ page }) => {
  await page.goto("/");
  for (const id of ["year", "from", "to"]) {
    const input = page.locator(`#${id}`);
    await expect(input).toHaveAttribute("type", "number");
    await expect(input).toHaveAttribute("min", "1");
    await expect(input).toHaveAttribute("max", "3000");
    await expect(input).toHaveAttribute("step", "1");
  }
  await expect(page.locator("#year")).toBeEnabled();
  await page.locator("#year").evaluate((input) => {
    input.value = "not a number";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.getByRole("button", { name: "干支を調べる", exact: true }).click();
  await expect(page.locator("#year-error")).toContainText("整数");
});
