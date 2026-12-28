import { expect, open, test } from "./fixtures";
import type { Page } from "@playwright/test";

const field = (page: Page) => page.getByRole("textbox", { name: "Text to read" });
const read = (page: Page) => page.getByRole("button", { name: "Read tone" });
const reading = (page: Page) => page.getByRole("region", { name: "Reading" });
const tone = (page: Page, name: string) =>
  reading(page).locator(".tl-reading-head").getByText(name, { exact: true });
const fact = (page: Page, name: string) =>
  reading(page).locator(`dl.tl-facts div:has(dt:text-is("${name}")) dd`);

test("the first reading is the mixed sample, worked out by hand", async ({ page }) => {
  await open(page);
  // fast, clear, easy sit before "but" (x0.5 each = 1.5); slow after it (-1 x1.5); 4 of 17 words count.
  await expect(tone(page, "Neutral")).toBeVisible();
  await expect(reading(page)).toContainText("Score 0");
  await expect(fact(page, "Words counted")).toHaveText("4 of 17");
  await expect(fact(page, "Per word")).toHaveText("0");
  await expect(reading(page).getByText("Sample", { exact: true })).toBeVisible();
  const words = reading(page).locator(".tl-words .tl-word");
  await expect(words).toHaveText(["fast", "clear", "easy", "slow"]);
  await expect(reading(page).locator(".tl-words .as-pill")).toHaveText([
    "+0.5",
    "+0.5",
    "+0.5",
    "−1.5",
  ]);
  await expect(reading(page).locator("mark.tl-mark")).toHaveCount(4);
});

test("the three samples read as positive, negative and mixed", async ({ page }) => {
  await open(page);
  const chips = page.getByRole("group", { name: "Try a sample" });
  await chips.getByRole("button", { name: "Positive" }).click();
  await expect(field(page)).toHaveValue(/helpful/);
  await expect(chips.getByRole("button", { name: "Positive" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  // helpful 2 + really easy 1.5 = 3.5 over 12 words
  await expect(tone(page, "Positive")).toBeVisible();
  await expect(reading(page)).toContainText("Score +3.5");
  await expect(fact(page, "Per word")).toHaveText("+0.292");

  await chips.getByRole("button", { name: "Negative" }).click();
  // terrible -3, slow -1, broken -2 over 7 words
  await expect(tone(page, "Negative")).toBeVisible();
  await expect(reading(page)).toContainText("Score −6");
  await expect(fact(page, "Per word")).toHaveText("−0.857");
  await expect(chips.getByRole("button", { name: "Positive" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

test("typing clears the old reading until Read tone is pressed, by mouse or keyboard", async ({
  page,
}) => {
  await open(page);
  await field(page).fill("I love this, it is not bad at all.");
  await expect(page.getByText("Nothing read yet")).toBeVisible();
  await expect(page.getByText("Choose Read tone to read your text.")).toBeVisible();
  await expect(page.getByText("34 characters")).toBeVisible();
  await read(page).focus();
  await page.keyboard.press("Enter");
  // love 3; "not" flips bad (-2) to +2; 9 words
  await expect(reading(page)).toContainText("Score +5");
  await expect(reading(page).locator(".tl-words")).toContainText("negated");
  await expect(reading(page).getByText("Sample", { exact: true })).toHaveCount(0);
});

test("negations: every common 'n't' form flips the word it leads", async ({ page }) => {
  await open(page);
  for (const text of [
    "I would not recommend it.",
    "I wouldn't recommend it.",
    "We weren't happy.",
    "They haven't been helpful.",
    "It hasn't been good.",
    "She hadn't enjoyed it.",
    "You mustn't love it.",
  ]) {
    await field(page).fill(text);
    await read(page).click();
    await expect(tone(page, "Negative"), text).toBeVisible();
  }
});

test("text with nothing to read is explained, never scored", async ({ page }) => {
  await open(page);
  const cases: [string, string][] = [
    ["สวัสดีครับ ขอบคุณมาก", "No English words to read"],
    ["!!! ... ???", "No words to read"],
    ["   ", "No words to read"],
  ];
  for (const [text, message] of cases) {
    await field(page).fill(text);
    await read(page).click();
    await expect(reading(page)).toContainText(message);
  }
  await field(page).fill("12345 table chair");
  await read(page).click();
  await expect(reading(page)).toContainText("No word in this text is in the word list");
  await expect(tone(page, "Neutral")).toBeVisible();
});

test("Clear empties the field and returns focus to it; a very long text still reads", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(field(page)).toHaveValue("");
  await expect(field(page)).toBeFocused();
  await expect(page.getByRole("button", { name: "Clear" })).toHaveCount(0);
  await expect(page.getByText("Type or paste a sentence")).toBeVisible();

  await field(page).fill("good ".repeat(20_000));
  await read(page).click();
  await expect(reading(page)).toContainText("Score +40000");
  await expect(fact(page, "Words counted")).toHaveText("20000 of 20000");
});

test("nothing typed is stored or sent", async ({ page }) => {
  await open(page);
  // From here on, nothing the visitor does may send a request of any kind, GET included.
  const sent: string[] = [];
  page.on("request", (request) => sent.push(`${request.method()} ${request.url()}`));
  await field(page).fill("private words, awful day");
  await read(page).click();
  await expect(reading(page)).toContainText("awful");
  expect(sent).toEqual([]);
  await page.reload();
  await expect(field(page)).toHaveValue(/The app is fast/);
  // The reload itself fetches the page again, but never carries what was typed.
  expect(sent.filter((entry) => /private|awful/i.test(entry))).toEqual([]);
  expect(sent.filter((entry) => !entry.startsWith("GET "))).toEqual([]);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
});

test("the MCP endpoint describes the app and refuses what it cannot do", async ({ request }) => {
  const rpc = (data: unknown) => request.post("/api/mcp", { data });
  const list = await (await rpc({ jsonrpc: "2.0", id: 1, method: "tools/list" })).json();
  expect(list.result.tools).toHaveLength(1);
  const call = await (
    await rpc({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: list.result.tools[0].name },
    })
  ).json();
  expect(JSON.stringify(call.result)).toContain("Sentiment");
  expect((await rpc({ jsonrpc: "2.0", method: "notifications/initialized" })).status()).toBe(202);
  const broken = await request.post("/api/mcp", {
    data: Buffer.from("{oops"),
    headers: { "content-type": "application/json" },
  });
  expect(broken.status()).toBe(400);
});

test.describe("missing page", () => {
  test.use({ outage: true });
  test("security headers, and a real 404 page", async ({ page, request }) => {
    const home = await request.get("/");
    expect(home.headers()).toMatchObject({
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    });
    expect(home.headers()["content-security-policy"]).toBe(
      "frame-ancestors 'self' https://bookchaowalit.com https://*.bookchaowalit.com",
    );
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
