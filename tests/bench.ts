import { cpus, totalmem, tmpdir } from "node:os";
import { mkdtempSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { Store } from "../src/store";
import { server } from "../src/server";
import { graph, validate } from "../src/domain";
const store = new Store(mkdtempSync(join(tmpdir(), "aih-perf-")));
const state = store.init("Messung", true);
const base = graph(state).get("S1");
for (let n = 3; state.items.length < 10000; n++) {
  const story = { ...base, id: `S${n}`, title: `Story ${n}` };
  state.items.push(story);
  state.history.push(story);
}
validate(state);
const app = server(store);
const browser = await chromium.launch({ channel: process.env.AIH_BROWSER || "msedge" });
try {
  app.listen(0, "127.0.0.1");
  await new Promise((resolve) => app.once("listening", resolve));
  const address = app.address();
  if (!address || typeof address === "string") throw Error("Port");
  const page = await browser.newPage();
  await page.route("**/api", (route) =>
    route.fulfill({ json: route.request().method() === "POST" ? { state } : ["Messung"] }),
  );
  await page.goto(`http://127.0.0.1:${address.port}`);
  await page.locator("h1").waitFor();
  const result = await page.evaluate(async () => {
    const input: number[] = [],
      story: number[] = [];
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>("nav button")).filter(
      (b) => b.textContent?.startsWith("Story "),
    );

    for (let n = 0; n < 55; n++) {
      const button = buttons[n % buttons.length];
      const start = performance.now();
      button.click();
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
      if (!button.textContent?.startsWith(document.querySelector("h1")?.textContent || "missing"))
        throw Error("Story fehlt");
      if (n >= 5) story.push(performance.now() - start);
      const el = document.querySelector("textarea");
      if (!el) throw Error("Antwortfeld fehlt");
      const then = performance.now();
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(
        el,
        String(n),
      );
      el.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
      if (el.value !== String(n)) throw Error("Eingabe fehlt");
      if (n >= 5) input.push(performance.now() - then);
    }
    input.sort((x, y) => x - y);
    story.sort((x, y) => x - y);
    return { input: { p50: input[24], p95: input[47] }, story: { p50: story[24], p95: story[47] } };
  });
  console.log(cpus()[0].model, Math.round(totalmem() / 2 ** 30), "GiB", browser.version(), result);
} finally {
  await browser.close();
  app.close();
}
