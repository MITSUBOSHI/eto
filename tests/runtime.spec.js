import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";

test("all supported years and reverse lookups agree with etoji", async ({
  page,
}) => {
  const expected = JSON.parse(
    execFileSync(
      process.env.RUBY || "ruby",
      [
        "-Ietoji/lib",
        "-retoji",
        "-rjson",
        "-e",
        `
    details = (1..3000).map do |year|
      d = Etoji.geto_details(year: year)
      { year: year, character: d.character, reading: d.reading, emoji: d.emoji, stem: d.jikkan.character,
        stemReading: d.jikkan.character_hiragana_kun, branch: d.jyunishi.character, branchReading: d.jyunishi.character_hiragana_kun }
    end
    signs = Etoji::Jyunishi.all.map(&:character) + (1984..2043).map { |year| Etoji.geto_full_string(year: year) }
    puts({details: details, years: signs.to_h { |sign| [sign, Etoji.find_years(eto: sign, from: 1, to: 3000)] }}.to_json)
  `,
      ],
      { encoding: "utf8" },
    ),
  );
  await page.goto("/");
  const actual = await page.evaluate(async () => {
    const { createRuntime } = await import("/runtime.js");
    const runtime = await createRuntime();
    const details = Array.from({ length: 3000 }, (_, i) =>
      runtime.details(i + 1),
    );
    const years = {};
    for (const entry of runtime.candidates()) {
      years[entry.branch] = runtime.findYears(entry.branch, null, 1, 3000);
      years[entry.character] = runtime.findYears(
        entry.branch,
        entry.stem,
        1,
        3000,
      );
    }
    return { details, years };
  });
  expect(actual).toEqual(expected);
});

test("invalid lookup data displays a recoverable error", async ({ page }) => {
  await page.route("**/eto-data.json*", (route) =>
    route.fulfill({ json: { version: "0.4.1", baseYear: 1984, cycle: [] } }),
  );
  await page.goto("/");
  await expect(page.locator("#load-status")).toContainText(
    "読み込めませんでした",
  );
  await expect(page.locator("#year")).toBeDisabled();
  await page.unroute("**/eto-data.json*");
  await page.getByRole("button", { name: "再読み込み" }).click();
  await expect(page.locator("#year")).toBeEnabled();
});
