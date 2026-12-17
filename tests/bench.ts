import { writeFileSync, renameSync } from "node:fs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpus, totalmem, tmpdir } from "node:os";
import { mkdtempSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { Store } from "../src/composition";
import { server } from "../src/server";
import { graph } from "../src/domain";
const store = new Store(mkdtempSync(join(tmpdir(), "aih-perf-")));
const seed = store.init("Messung", true);
store.close();
const base = graph(seed).get("S1");
const folder = store.folder("Messung");
const dir = store.path("Messung");
for (let n = 3; n < 3 + 10000 - seed.items.length; n++) {
  const { text, ...meta } = { ...base, id: `S${n}`, title: `Story ${n}` };
  writeFileSync(
    join(folder, `${meta.id}-r1.md`),
    ["---", JSON.stringify(meta), "---", "", text, ""].join("\n"),
  );
}
const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: dir, windowsHide: true, stdio: "ignore" });
git("add", "aih");
git(
  "-c",
  "user.name=AIH",
  "-c",
  "user.email=demo@example.invalid",
  "-c",
  "core.hooksPath=none",
  "commit",
  "--no-gpg-sign",
  "-m",
  "Messbestand",
);
const stats: Record<string, number[]> = {};
function time<T>(key: string, fn: () => T) {
  const start = performance.now();
  const value = fn();
  stats[key] ??= [];
  stats[key].push(performance.now() - start);
  return value;
}
for (let n = 0; n < 5; n++) {
  renameSync(join(dir, ".git", "aih-index.sqlite"), join(dir, ".git", `old${n}.sqlite`));
  const opened = time("cold", () => store.read("Messung"));
  assert.equal(opened.items.length, 10000);
  if (n !== 4) store.close();
}
let state = store.read("Messung");
for (let n = 0; n < 30; n++) {
  const id = `S${9000 + n}`;
  const index = store.index("Messung");
  assert.equal(time("search", () => index.search(id))[0].id, id);
  assert(time("graph", () => index.neighbors("E1")).length);
  const story = graph(state).get(id);
  state = time("save", () =>
    store.write("Messung", state.version, () => ({
      ...story,
      title: `Gespeichert ${n}`,
      rev: story.rev + 1,
    })),
  );
  assert.equal(index.parsed, 1);
}
console.log(
  "ms",
  Object.fromEntries(
    Object.entries(stats).map(([k, a]) => {
      a.sort((x, y) => x - y);
      return [k, { p50: a[Math.ceil(a.length * 0.5) - 1], p95: a[Math.ceil(a.length * 0.95) - 1] }];
    }),
  ),
);
const app = server(store);
const browser = await chromium.launch({ channel: process.env.AIH_BROWSER || "msedge" });
try {
  app.listen(0, "127.0.0.1");
  await new Promise((resolve) => app.once("listening", resolve));
  const address = app.address();
  if (!address || typeof address === "string") throw Error("Port");
  const page = await browser.newPage();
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
  store.close();
}
