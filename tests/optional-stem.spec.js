import { test, expect } from "@playwright/test";

test("optional stem searches all matching years and labels each with its full zodiac", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#year")).toBeEnabled();
  await page.locator("#year").fill("2024");
  await page.locator("#year").press("Enter");
  await page.getByLabel("十干十二支", { exact: true }).check();
  await page.getByRole("tab", { name: "干支 → 年" }).click();
  await page.locator("#stem").selectOption("");
  await page.locator("#from").fill("2000");
  await page.locator("#to").fill("2048");
  const search = page.getByRole("button", { name: "年を調べる", exact: true });
  await search.click();
  await expect(page.locator("#reverse-result h2")).toHaveText("辰年は12年ごと");
  await expect(page.locator(".years button")).toHaveText([
    "2000年庚辰",
    "2012年壬辰",
    "2024年甲辰",
    "2036年丙辰",
    "2048年戊辰",
  ]);
  await page.locator("#stem").selectOption("甲");
  await search.click();
  await expect(page.locator("#reverse-result h2")).toHaveText(
    "甲辰年は60年ごと",
  );
  await expect(page.locator(".years button")).toHaveText(["2024年甲辰"]);
  await page.locator("#stem").selectOption("");
  await page.locator("#from").fill("1");
  await page.locator("#to").fill("3000");
  await search.click();
  await expect(page.locator("#reverse-result")).toContainText("250件");
  await expect(page.locator(".years button")).toHaveCount(24);
  await page.getByRole("button", { name: "次の24件" }).click();
  const labels = await page.locator(".years small").allTextContents();
  expect(new Set(labels).size).toBe(5);
  expect(labels.every((label) => /^[甲丙戊庚壬]辰$/.test(label))).toBe(true);
  const selected = await page.locator(".years small").first().textContent();
  await page.locator(".years button").first().click();
  await expect(page.locator(".sign")).toHaveText(selected);
  await page.getByRole("tab", { name: "干支 → 年" }).click();
  await page.getByLabel("十二支のみ", { exact: true }).check();
  await search.click();
  await expect(page.locator(".years small").first()).toHaveText("辰");
});
