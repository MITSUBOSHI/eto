import { test, expect } from "@playwright/test";

test("both display modes, reverse lookup, and preserved input", async ({
  page,
}) => {
  const errors = [];
  const dataRequests = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (request.url().includes("eto-data.json"))
      dataRequests.push(request.url());
  });
  await page.goto("/");
  await expect(page.locator("#year")).toBeEnabled({ timeout: 60000 });
  await page.locator("#year").fill("2024");
  await page.getByRole("button", { name: "干支を調べる", exact: true }).click();
  await expect(page.locator(".sign")).toHaveText("辰");
  await page.getByLabel("十干十二支", { exact: true }).check();
  await expect(page.locator(".sign")).toHaveText("甲辰");
  await expect(page.locator("#year-result")).toContainText("きのえたつ");
  await page.getByRole("tab", { name: "干支 → 年" }).click();
  await page.getByRole("button", { name: "年を調べる", exact: true }).click();
  await expect(page.locator(".years button")).toHaveText([
    "1904年甲辰",
    "1964年甲辰",
    "2024年甲辰",
    "2084年甲辰",
  ]);
  await page.getByLabel("十二支のみ", { exact: true }).check();
  await expect(page.locator("#reverse-result")).toBeHidden();
  await page.getByRole("button", { name: "年を調べる", exact: true }).click();
  await expect(page.locator(".years button")).toHaveCount(17);
  await page.getByRole("button", { name: "2024年 辰" }).click();
  await expect(page.locator("#year")).toHaveValue("2024");
  await expect(page.locator("#year-result h2")).toBeFocused();
  await page.locator("#year").fill("202");
  await expect(page.locator("#year-result")).toBeHidden();
  await page.getByRole("tab", { name: "干支 → 年" }).click();
  await expect(page.locator("#from")).toHaveValue("1900");
  await page.getByRole("tab", { name: "年 → 干支" }).click();
  await expect(page.locator("#year")).toHaveValue("202");
  await page.getByRole("button", { name: "今年", exact: true }).click();
  const currentYear = await page.evaluate(() => new Date().getFullYear());
  await expect(page.locator("#year")).toHaveValue(String(currentYear));
  expect(dataRequests).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("bounds, invalid inputs, impossible pairs, and empty results", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#year")).toBeEnabled({ timeout: 60000 });
  for (const [year, label] of [
    ["1", "前年：範囲外"],
    ["3000", "翌年：範囲外"],
  ]) {
    await page.locator("#year").fill(year);
    await page.locator("#year").press("Enter");
    await expect(page.getByRole("button", { name: label })).toBeDisabled();
  }
  for (const value of ["", "0", "3001", "2.5", "1e3"]) {
    await page.locator("#year").fill(value);
    await page.locator("#year").press("Enter");
    await expect(page.locator("#year-error")).toContainText("整数");
    await expect(page.locator("#year-result")).toBeHidden();
  }
  await page.locator("#year").fill("2024");
  await page.locator("#year").press("Enter");
  await page.getByLabel("十干十二支", { exact: true }).check();
  await page.getByRole("tab", { name: "干支 → 年" }).click();
  await page.locator(".animal-list").evaluate((el) => {
    el.open = true;
  });
  await page.locator('[name=animal][value="丑"]').check();
  await expect(page.locator("#stem")).toHaveValue("");
  await expect(page.locator("#stem option")).toHaveCount(6);
  await page.getByRole("button", { name: "年を調べる", exact: true }).click();
  await expect(page.locator("#reverse-error")).toContainText("十干を選んで");
  await page.locator(".animal-list").evaluate((el) => {
    el.open = true;
  });
  await page.locator('[name=animal][value="辰"]').check();
  await page.locator("#stem").selectOption("甲");
  await page.locator("#from").fill("2025");
  await page.locator("#to").fill("2030");
  await page.getByRole("button", { name: "年を調べる", exact: true }).click();
  await expect(page.locator("#reverse-result")).toContainText(
    "この範囲に該当する年はありません",
  );
  await page.locator("#from").fill("2031");
  await page.getByRole("button", { name: "年を調べる", exact: true }).click();
  await expect(page.locator("#reverse-error")).toContainText("開始年");
  await page.getByLabel("十二支のみ", { exact: true }).check();
  await page.locator("#from").fill("1");
  await page.locator("#to").fill("3000");
  await page.getByRole("button", { name: "年を調べる", exact: true }).click();
  await expect(page.locator(".years button")).toHaveCount(24);
  await expect(page.locator("#reverse-result")).toContainText("250件");
});

test("loading failure can be retried", async ({ page }) => {
  await page.route("**/eto-data.json*", (route) =>
    route.fulfill({ status: 503, body: "unavailable" }),
  );
  await page.goto("/");
  await expect(page.locator("#load-status")).toContainText(
    "読み込めませんでした",
  );
  await expect(page.locator("#year")).toBeDisabled();
  await page.unroute("**/eto-data.json*");
  await page.getByRole("button", { name: "再読み込み" }).click();
  await expect(page.locator("#year")).toBeEnabled({ timeout: 60000 });
  await expect(page.locator("#year-result")).toBeVisible();
});

test("responsive layout and keyboard tabs", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#year")).toBeEnabled({ timeout: 60000 });
  await page.getByRole("tab", { name: "年 → 干支" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "干支 → 年" })).toBeFocused();
  for (const width of [320, 390, 599, 600, 1200]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const tab of ["年 → 干支", "干支 → 年"]) {
      await page.getByRole("tab", { name: tab }).click();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
  }
});

test("works without WebAssembly or third-party scripts", async ({ page }) => {
  const wasmRequests = [];
  await page.addInitScript(() => {
    Object.defineProperty(window, "WebAssembly", { value: undefined });
  });
  page.on("request", (request) => {
    if (/\.wasm|jsdelivr/.test(request.url())) wasmRequests.push(request.url());
  });
  await page.goto("/");
  await expect(page.locator("#year")).toBeEnabled();
  await page.locator("#year").fill("2024");
  await page.locator("#year").press("Enter");
  await expect(page.locator(".sign")).toHaveText("辰");
  expect(wasmRequests).toEqual([]);
});

test("all 250 results remain reachable with bounded rendering", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/");
  await expect(page.locator("#year")).toBeEnabled();
  await page.getByRole("tab", { name: "干支 → 年" }).click();
  await page.locator(".animal-list").evaluate((el) => {
    el.open = true;
  });
  await page.locator('[name=animal][value="辰"]').check();
  await page.locator("#from").fill("1");
  await page.locator("#to").fill("3000");
  await page.getByRole("button", { name: "年を調べる", exact: true }).click();
  await expect(page.getByRole("button", { name: "前の24件" })).toBeDisabled();
  const years = [];
  for (let i = 0; i < 11; i++) {
    const visibleYears = await page
      .locator(".years button")
      .evaluateAll((buttons) =>
        buttons.map((button) => Number(button.dataset.year)),
      );
    expect(visibleYears.length).toBeLessThanOrEqual(24);
    years.push(...visibleYears);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    if (i < 10) await page.getByRole("button", { name: "次の24件" }).click();
  }
  expect(years).toEqual(Array.from({ length: 250 }, (_, i) => 8 + i * 12));
  await expect(page.getByRole("button", { name: "次の24件" })).toBeDisabled();
  await page.getByRole("button", { name: "前の24件" }).click();
  await expect(page.locator(".years button").first()).toHaveAttribute(
    "data-year",
    String(years[216]),
  );
  await page.locator(".years button").first().click();
  await expect(page.locator("#year")).toHaveValue(String(years[216]));
  await page.getByRole("tab", { name: "干支 → 年" }).click();
  await page.locator("#from").fill("2000");
  await expect(page.locator(".years button")).toHaveCount(0);
  await page.getByRole("button", { name: "年を調べる", exact: true }).click();
  await expect(page.getByRole("button", { name: "前の24件" })).toBeDisabled();
});

test("repeated searches do not accumulate rendered results", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(page.locator("#year")).toBeEnabled();
  await page.getByRole("tab", { name: "干支 → 年" }).click();
  await page.locator("#from").fill("1");
  await page.locator("#to").fill("3000");
  await page.getByRole("button", { name: "年を調べる", exact: true }).click();
  const count = await page.locator("#reverse-result *").count();
  await page.evaluate(() => {
    for (let i = 0; i < 100; i++)
      document.querySelector("#reverse-form").requestSubmit();
  });
  await expect(page.locator("#reverse-result *")).toHaveCount(count);
  await expect(page.locator(".years button")).toHaveCount(24);
  expect((await request.get("/etoji.wasm?v=0.4.1")).status()).toBe(404);
});
