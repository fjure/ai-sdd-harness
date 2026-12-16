import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { Store } from "../src/store";
import { server } from "../src/server";
const store = new Store(mkdtempSync(join(tmpdir(), "aih-browser-")));
store.init("Antragsportal", true);
const app = server(store);
const browser = await chromium.launch({ channel: process.env.AIH_BROWSER || "msedge" });
try {
  app.listen(0, "127.0.0.1");
  await new Promise((resolve) => app.once("listening", resolve));
  const address = app.address();
  assert(address && typeof address !== "string");
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(15000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) => page.getByRole("button", { name, exact: true }).first().click();
  const role = (r: string) => page.getByLabel("Testrolle").selectOption(r);
  const shot = async (name: string) => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `docs/screens/${name}.png`, fullPage: true });
  };
  await page.goto(`http://127.0.0.1:${address.port}`);
  await page.locator("nav button").filter({ hasText: "Rückfragen" }).click();
  await page.getByText("Produktziel", { exact: true }).waitFor();
  await page.locator("nav button").filter({ hasText: "E-Mail" }).click();
  await click("Leerzeichen gelten als leer.");
  await page.getByText("Kontextvorschau").click();
  const fail = page.getByLabel("Modellfehler simulieren");
  await fail.check();
  await click("Vorschläge erstellen");
  await page.getByRole("alert").waitFor();
  await click("Abnahme");
  await click("Refinement");
  assert.equal(await page.getByLabel("Antwort").inputValue(), "Leerzeichen gelten als leer.");
  await page.getByText("Kontextvorschau").click();
  await fail.uncheck();
  await page.getByText("Kontextvorschau").click();
  await click("Vorschläge erstellen");
  for (let n = 0; n < 2; n++) {
    await click("Prüfen & übernehmen");
    await click("Speichern");
    await page.locator("dialog").waitFor({ state: "detached" });
  }
  await shot("refinement");
  await role("Product Owner");
  await click("Story freigeben");
  await page.getByText("Product Owner · freigegeben").waitFor();
  await role("BA");
  await click("Kriterium freigeben");
  await page.getByText("BA · freigegeben").waitFor();
  await role("Entwicklung");
  await page.locator("nav button").filter({ hasText: "REST" }).click();
  await click("Übernehmen");
  await click("An Noah übergeben");
  await page.getByText(/Nächster Schritt →/).waitFor();
  await shot("uebergabe");
  await role("QA");
  await click("Abnahme");
  await click("Test ausführen");
  await page.getByText(/Ausgeführt · Bestanden/).waitFor();
  await role("Entwicklung");
  await click("Arbeitsplan");
  await click("Task freigeben");
  await page.getByText("Entwicklung · freigegeben").waitFor();
  await role("BA");
  await click("Abnahme");
  await click("K2 bearbeiten");
  await page.getByLabel("Titel", { exact: true }).fill("Bei Folgeanträgen ist die E-Mail optional");
  await click("Speichern");
  await page.getByText(/Veraltet · Ausgeführt/).waitFor();
  await page
    .getByText(/Veraltet · Freigabe/)
    .first()
    .waitFor();
  await shot("abnahme");
  await page.setViewportSize({ width: 390, height: 844 });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await click("Neues Projekt");
  await page.getByLabel("Projektname").fill("Neustart");
  await click("Projekt anlegen");
  await page.getByText("Was möchten wir erreichen?").waitFor();
  for (const k of ["Ziel", "Epic", "Story", "Task"]) {
    await click(k);
    await page.getByLabel("Titel", { exact: true }).fill(`Neu ${k}`);
    await click("Speichern");
    await page.locator("dialog").waitFor({ state: "detached" });
  }
  assert.equal(store.read("Neustart").items.length, 4);
  assert.deepEqual(errors, []);
  console.log("S5 + S8 OK · Browser, mobile Breite, Neuanlage");
} finally {
  await browser.close();
  app.close();
}
