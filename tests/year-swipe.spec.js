import { test, expect } from "@playwright/test";

async function gesture(
  page,
  {
    dx = -100,
    dy = 0,
    pointerType = "touch",
    cancel = false,
    target = "#year-result",
    multi = false,
  } = {},
) {
  await page.locator(target).evaluate(
    (element, args) => {
      const send = (type, x, y, extra = {}) =>
        element.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            pointerId: 1,
            isPrimary: true,
            pointerType: args.pointerType,
            clientX: x,
            clientY: y,
            ...extra,
          }),
        );
      send("pointerdown", 150, 150);
      if (args.multi)
        send("pointerdown", 160, 150, { pointerId: 2, isPrimary: false });
      send("pointermove", 150 + args.dx, 150 + args.dy);
      send(
        args.cancel ? "pointercancel" : "pointerup",
        150 + args.dx,
        150 + args.dy,
      );
    },
    { dx, dy, pointerType, cancel, multi },
  );
}
async function openYear(page, year) {
  await page.goto("/");
  await expect(page.locator("#year")).toBeEnabled();
  await page.locator("#year").fill(String(year));
  await page.locator("#year").press("Enter");
}

test("touch swipes navigate years and preserve full zodiac mode", async ({
  page,
}) => {
  await openYear(page, 1993);
  await page.getByLabel("十干十二支", { exact: true }).check();
  await gesture(page);
  await expect(page.locator("#year")).toHaveValue("1994");
  await expect(page.locator(".sign")).toHaveText("甲戌");
  await gesture(page, { dx: 100 });
  await expect(page.locator("#year")).toHaveValue("1993");
  await expect(page.locator(".sign")).toHaveText("癸酉");
  for (const year of [1, 3000]) {
    await page.locator("#year").fill(String(year));
    await page.locator("#year").press("Enter");
    await gesture(page, { dx: year === 1 ? 100 : -100 });
    await expect(page.locator("#year")).toHaveValue(String(year));
  }
});

test("scrolling, short touches, pinch, cancellation, and buttons do not trigger year swipes", async ({
  page,
}) => {
  await openYear(page, 2025);
  for (const options of [
    { dx: 10 },
    { dx: 60, dy: 100 },
    { pointerType: "mouse" },
    { cancel: true },
    { multi: true },
    { target: ".neighbors button:first-child" },
  ]) {
    await gesture(page, options);
    await expect(page.locator("#year")).toHaveValue("2025");
  }
  await page.locator(".neighbors button").first().click();
  await expect(page.locator("#year")).toHaveValue("2024");
});
