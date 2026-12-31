import { chromium } from "@playwright/test";
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : {},
);
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
  });
  const cdp = await page.context().newCDPSession(page);
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:8765");
  await page.waitForFunction(() => !document.querySelector("#year").disabled);
  await page.getByRole("tab", { name: "干支 → 年" }).click();
  await page.locator("#from").fill("1");
  await page.locator("#to").fill("3000");
  const measure = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    return {
      ...(await cdp.send("Memory.getDOMCounters")),
      ...(await cdp.send("Runtime.getHeapUsage")),
      ...(await page.evaluate(() => ({
        height: document.documentElement.scrollHeight,
        buttons: document.querySelectorAll(".years button").length,
      }))),
    };
  };
  await page.locator("#reverse-form").evaluate((f) => f.requestSubmit());
  console.log("after 1", JSON.stringify(await measure()));
  await page.evaluate(() => {
    for (let i = 0; i < 100; i++)
      document.querySelector("#reverse-form").requestSubmit();
  });
  console.log("after 101", JSON.stringify(await measure()));
} finally {
  await browser.close();
}
