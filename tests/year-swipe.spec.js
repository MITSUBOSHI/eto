import { test, expect } from "@playwright/test";

async function openYear(page, year = 1993) {
  await page.goto("/");
  await expect(page.locator("#year")).toBeEnabled();
  await page.locator("#year").fill(String(year));
  await page.locator("#year").press("Enter");
}
async function drag(page, fromFraction, toFraction, release = true) {
  const box = await page.locator("#year-stage").boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * fromFraction, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * toFraction, y, { steps: 10 });
  if (release) await page.mouse.up();
}

test("tap opens a modal, wide dragging animates cards, close preserves year and focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openYear(page);
  await page.getByLabel("十干十二支", { exact: true }).check();
  await page.locator(".sign").click();
  await expect(page.locator("#year-dialog")).toBeVisible();
  await expect(page.locator("#close-year-dialog")).toBeFocused();
  await expect(page.locator("#dialog-year-status")).toContainText("癸酉");
  await drag(page, 0.9, 0.1, false);
  expect(
    await page
      .locator("#year-track")
      .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41),
  ).toBeLessThan(-100);
  await expect(page.locator(".modal-year-card")).toHaveCount(3);
  await page.mouse.up();
  await expect(page.locator("#dialog-year-status")).toContainText(
    "1994年 甲戌",
  );
  await drag(page, 0.1, 1.1);
  await expect(page.locator("#dialog-year-status")).toContainText(
    "1993年 癸酉",
  );
  await drag(page, 0.5, 0.53);
  await expect
    .poll(() =>
      page
        .locator("#year-track")
        .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41),
    )
    .toBe(0);
  await expect(page.locator("#dialog-year-status")).toContainText("1993年");
  await page.getByRole("button", { name: "翌年 →", exact: true }).click();
  await expect(page.locator("#dialog-year-status")).toContainText("1994年");
  await page.keyboard.press("Escape");
  await expect(page.locator("#year-dialog")).not.toBeVisible();
  await expect(page.locator("#year")).toHaveValue("1994");
  await expect(page.locator("#open-year-dialog")).toBeFocused();
  await expect(page.locator(".modal-year-card")).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveClass(/modal-open/);
});

test("modal bounds, reduced motion, repeated navigation and keyboard opening", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openYear(page, 1);
  await page.locator("#open-year-dialog").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#dialog-previous")).toBeDisabled();
  await drag(page, 0.1, 0.9);
  await expect
    .poll(() =>
      page
        .locator("#year-track")
        .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41),
    )
    .toBe(0);
  await expect(page.locator("#dialog-year-status")).toContainText("1年");
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#dialog-year-status")).toContainText(
      `${i + 2}年`,
    );
  }
  await expect(page.locator(".modal-year-card")).toHaveCount(3);
  await page.locator("#close-year-dialog").click();
  await page.locator("#year").fill("3000");
  await page.locator("#year").press("Enter");
  await page.locator("#open-year-dialog").click();
  await expect(page.locator("#dialog-next")).toBeDisabled();
  await drag(page, 0.9, 0.1);
  await expect(page.locator("#dialog-year-status")).toContainText("3000年");
  await page.locator("#close-year-dialog").click();
});

test("normal card has no swipe navigation and neighbor buttons stay usable", async ({
  page,
}) => {
  await openYear(page, 2025);
  await page.locator("#year-result").evaluate((el) => {
    for (const [type, x] of [
      ["pointerdown", 200],
      ["pointermove", 50],
      ["pointerup", 50],
    ])
      el.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          pointerId: 1,
          pointerType: "touch",
          isPrimary: true,
          clientX: x,
          clientY: 200,
        }),
      );
  });
  await expect(page.locator("#year")).toHaveValue("2025");
  await expect(page.locator("#year-dialog")).not.toBeVisible();
  await page.locator(".neighbors button").first().click();
  await expect(page.locator("#year")).toHaveValue("2024");
  await expect(page.locator("#year-dialog")).not.toBeVisible();
});
