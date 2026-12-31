import { test, expect } from "@playwright/test";

async function openPicker(page) {
  await page.goto("/");
  await expect(page.locator("#year")).toBeEnabled();
  await page.locator("#year").fill("2020");
  await page.locator("#year").press("Enter");
  await page.getByRole("tab", { name: "干支 → 年" }).click();
  await expect(page.locator("#selected-animal")).toHaveText("🐭 子（ね）");
}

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

test("picker loops, synchronizes list and stems, and searches selected animal", async ({
  page,
}) => {
  await openPicker(page);
  await page.getByRole("button", { name: "前の干支" }).click();
  await expect(page.locator("#selected-animal")).toContainText("亥（い）");
  await page.getByRole("button", { name: "次の干支" }).click();
  await expect(page.locator("#selected-animal")).toContainText("子（ね）");
  await page.locator("#zodiac-scroll").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#selected-animal")).toHaveText("🐮 丑（うし）");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#selected-animal")).toHaveText("🐯 寅（とら）");
  await page.getByRole("button", { name: "年を調べる", exact: true }).click();
  await expect(page.locator("#reverse-result")).toContainText("寅年は12年ごと");
  await page.getByLabel("十干十二支", { exact: true }).check();
  await expect(page.locator("#stem")).toHaveValue("");
  await page.locator("#stem").selectOption("甲");
  await page.getByRole("button", { name: "年を調べる", exact: true }).click();
  await expect(page.locator("#reverse-result")).toContainText(
    "甲寅年は60年ごと",
  );
  await page.getByText("一覧から選ぶ", { exact: true }).click();
  await page.locator('[name=animal][value="辰"]').check();
  await expect(page.locator("#selected-animal")).toContainText("辰（たつ）");
  await expect(page.locator("#reverse-result")).toBeHidden();
  await page.getByRole("button", { name: "次の干支" }).click();
  await expect(page.locator('[name=animal][value="巳"]')).toBeChecked();
  await expect(page.locator("#stem")).toHaveValue("");
});

test("horizontal scrolling wraps without adding cards and survives tab and size changes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPicker(page);
  const scroll = page.locator("#zodiac-scroll");
  await scroll.evaluate((el) => {
    el.scrollLeft = 2 * el.clientWidth;
  });
  await expect(page.locator("#selected-animal")).toHaveText("🐮 丑（うし）");
  await scroll.evaluate((el) => {
    el.scrollLeft = 13 * el.clientWidth;
  });
  await expect(page.locator("#selected-animal")).toHaveText("🐭 子（ね）");
  await expect
    .poll(() =>
      scroll.evaluate((el) => Math.round(el.scrollLeft / el.clientWidth)),
    )
    .toBe(1);
  await scroll.evaluate((el) => {
    el.scrollLeft = 0;
  });
  await expect(page.locator("#selected-animal")).toContainText("亥（い）");
  await expect
    .poll(() =>
      scroll.evaluate((el) => Math.round(el.scrollLeft / el.clientWidth)),
    )
    .toBe(12);
  await page.evaluate(() => {
    for (let i = 0; i < 120; i++)
      document.querySelector("#next-animal").click();
  });
  await expect(page.locator(".zodiac-card")).toHaveCount(14);
  await expect(page.locator("#selected-animal")).toContainText("亥（い）");
  await page.getByRole("tab", { name: "年 → 干支" }).click();
  await page.setViewportSize({ width: 320, height: 844 });
  await page.getByRole("tab", { name: "干支 → 年" }).click();
  await expect
    .poll(() =>
      scroll.evaluate((el) => Math.round(el.scrollLeft / el.clientWidth)),
    )
    .toBe(12);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
