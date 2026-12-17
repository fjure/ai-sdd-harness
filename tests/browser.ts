import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { Store } from "../src/composition";
import { server } from "../src/server";
const store = new Store(mkdtempSync(join(tmpdir(), "aih-browser-")));
import { fixture } from "./fixture";
fixture(store.root);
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
  for (const [name, file] of [
    ["BA", "dashboard"],
    ["Product Owner", "po"],
    ["Entwicklung", "entwicklung"],
    ["QA", "qa"],
  ]) {
    await role(name);
    await page.getByText(`Nächster Schritt · ${name}`).waitFor();
    await shot(file);
  }
  await role("BA");
  await page.getByRole("button", { name: /^Gesamtablauf prüfen.*T3 →/ }).click();
  await page.locator(".network").waitFor();
  await shot("abhaengigkeiten");
  await page.locator(".nodes button").filter({ hasText: "T1" }).click();
  await page.locator(".center").filter({ hasText: "T1" }).waitFor();
  await click("Hierarchie");
  await shot("hierarchie");
  await page.locator(".nodes button").filter({ hasText: "S1" }).click();
  await click("Traceability");
  await shot("trace");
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
  await page.getByText("Manueller Nachweis oder JUnit-XML").click();
  await page.getByLabel("Beobachtung oder vollständiger XML-Bericht").fill("Nachprüfung");
  await click("Manuell · Bestanden");
  await page.locator(".evidence p").filter({ hasText: "Nachprüfung" }).waitFor();
  const basis = await page
    .locator("details")
    .filter({ hasText: "Manueller Nachweis oder JUnit-XML" })
    .locator("pre")
    .innerText();
  await page
    .getByLabel("Beobachtung oder vollständiger XML-Bericht")
    .fill(`<testsuite><testcase name="P1" aih-basis="${basis}"/></testsuite>`);
  await click("JUnit importieren");
  await page.getByText(/JUnit · Bestanden/).waitFor();
  await shot("nachweis");
  await click("Graph");
  await click("Traceability");
  await page.locator(".nodes button").filter({ hasText: "K2" }).click();
  await page.locator(".nodes button").filter({ hasText: "P1" }).click();
  await shot("trace");
  await page.locator("nav button").filter({ hasText: "REST" }).click();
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
  await click("Übersicht");
  await shot("mobil");
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await click("Kriterium prüfen");
  await click("Kriterium freigeben und Tests neu zuordnen");
  await page.getByText("BA · freigegeben").waitFor();
  await click("Abnahme");
  await page.getByText(/Prüfstatus · Veraltet/).waitFor();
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
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByLabel("Projekt", { exact: true }).selectOption("Antragsportal");
  await page.locator("nav button").filter({ hasText: "Bestätigung anzeigen" }).click();
  await click("S2 bearbeiten");
  await page.getByLabel("Titel", { exact: true }).fill("Kopie der Antragsbestätigung");
  await page
    .getByLabel("Beschreibung / Ziel")
    .fill(
      "Als Vermittler möchte ich eine Kopie der Antragsbestätigung erhalten, um den Abschluss zu dokumentieren.",
    );
  await click("Speichern");
  const choices = [
    "Nur auf ausdrücklichen Wunsch versenden",
    "Geprüfte Adresse aus dem Profil",
    "Ohne Adresse keinen Versand auslösen und Hinweis zeigen",
    "Zustellfehler sichtbar melden",
  ];
  for (const [n, value] of choices.entries()) {
    await page.getByLabel("Festlegung").fill(value);
    await page.getByLabel("Begründung").fill("Abschluss nachvollziehbar dokumentieren");
    if (n === 1) await shot("klaerung");
    await click("Antwort bestätigen");
    await page
      .locator(".clarify")
      .getByText(new RegExp(`${n + 1} von 4`))
      .waitFor();
  }
  await click("Neu laden");
  await page.getByText("Jetzt Entwürfe erstellen und einzeln prüfen.").waitFor();
  await page.getByLabel("Modell", { exact: true }).selectOption("external");
  assert(await page.getByRole("button", { name: "An Anthropic senden" }).isDisabled());
  await page.getByText("Exakter Versandinhalt").click();
  assert((await page.locator(".assistant pre").innerText()).includes("claude-haiku-4-5"));
  await page.getByText("Exakter Versandinhalt").click();
  await page.locator(".assistant article").screenshot({ path: "docs/screens/versand.png" });
  await page.getByLabel("Modell", { exact: true }).selectOption("demo");
  await click("Vorschläge erstellen");
  await page.getByText("Annahme · Task").waitFor();
  for (let n = 0; n < 6; n++) {
    await click("Prüfen & übernehmen");
    if (n >= 2 && n <= 4) {
      await page.getByLabel("Quelldateien", { exact: false }).fill("src/example.ts");
      await page.getByLabel("Testdatenstand").fill("synthetisch");
    }
    await click("Speichern");
    await page.locator("dialog").waitFor({ state: "detached" });
  }
  await click("Refinement");
  await role("Product Owner");
  await click("Story freigeben");
  await page.getByText("Product Owner · freigegeben").waitFor();
  await role("BA");
  await click("Kriterium freigeben");
  await page.getByText("BA · freigegeben").waitFor();
  await page.reload();
  await role("Entwicklung");
  await page
    .locator("nav button")
    .filter({ hasText: "Kopie der Antragsbestätigung umsetzen" })
    .click();
  await click("Übernehmen");
  await click("An Noah übergeben");
  await page.getByText(/Nächster Schritt →/).waitFor();
  await shot("frische-sitzung");
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Refinement");
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await shot("kopie-mobil");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await role("BA");
  await page.getByText("Bestehenden Code verstehen").click();
  await page.getByLabel("Projektordner").fill("Bestand");
  await page.getByLabel("TypeScript-Datei").fill("aktion.ts");
  await click("Datei erklären");
  await page.getByText(/Ruft reservieren auf/).waitFor();
  await page.locator(".inspect").screenshot({ path: "docs/screens/bestand.png" });
  await click("Als Entwurf für S2 prüfen");
  await click("Verwerfen");
  await page.getByText("Bestehenden Code verstehen").click();
  await click("Übersicht");
  await page
    .locator(".coverage")
    .getByText(/Wirkung offen/)
    .waitFor();
  let snapshot = store.read("Antragsportal");
  const epic = snapshot.items.find((i) => i.id === "E1");
  const rule = snapshot.items.find((i) => i.id === "S2")?.answers?.[0];
  assert(epic && rule);
  snapshot = store.write("Antragsportal", snapshot.version, () => ({
    ...epic,
    rev: epic.rev + 1,
    answers: [{ ...rule, value: "Immer automatisch senden" }],
  }));
  await page.reload();
  await page.locator(".coverage summary").click();
  await shot("zielbild");
  await page.locator(".coverage button").filter({ hasText: "Widerspruch klären" }).click();
  await page
    .locator(".conflict")
    .getByText(/Immer automatisch/)
    .waitFor();
  await page.getByText(/Zuerst den Widerspruch/).waitFor();
  await shot("konflikt");
  for (const [id, requires] of [
    ["T4", "T3"],
    ["T3", "T2"],
    ["T2", "T1"],
  ]) {
    const task = snapshot.items.find((i) => i.id === id);
    assert(task);
    snapshot = store.write("Antragsportal", snapshot.version, () => ({
      ...task,
      rev: task.rev + 1,
      requires: [requires],
    }));
  }
  await page.reload();
  await page.locator("nav button").filter({ hasText: "Bestätigung texten" }).click();
  await click("Graph");
  await page
    .locator(".path")
    .getByText(/T4 → T3 → T2 → T1/)
    .waitFor();
  await shot("blockerpfad");
  await page.locator(".path button").filter({ hasText: "T1" }).click();
  await page.locator(".center").getByText(/T1@/).waitFor();
  const template = snapshot.items.find((i) => i.id === "S1");
  assert(template);
  for (let n = 3; n <= 32; n++)
    snapshot = store.write("Antragsportal", snapshot.version, () => ({
      ...template,
      id: `S${n}`,
      rev: 1,
      title: `Nachbar ${n}`,
    }));
  await page.reload();
  await page.locator("nav button").filter({ hasText: "Vollständige Bestätigung" }).click();
  await click("Graph");
  await page.getByRole("button", { name: /Weitere anzeigen/ }).click();
  await page.locator(".nodes button").filter({ hasText: "Nachbar 32" }).click();
  await page.locator(".center").getByText("Nachbar 32").waitFor();
  assert.deepEqual(errors, []);
  console.log("S5 + S8 OK · Browser, mobile Breite, Neuanlage");
} finally {
  await browser.close();
  app.close();
}
