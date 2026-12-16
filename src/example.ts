import { artifact, type Item } from "./domain";
export const rule = {
  title: "Ohne E-Mail bleibt der Versand gesperrt",
  example: "Eine gültige Adresse löst genau einen Request aus.",
  negative: "Leer oder nur Leerzeichen → Feldhinweis und kein Request.",
  method: "Request-Zähler und Feldhinweis prüfen",
};
export const testCase = {
  title: "Versand mit drei Eingaben prüfen",
  before: "Alle anderen Pflichtfelder sind vollständig.",
  action: "Je einmal mit leerer Eingabe, Leerzeichen und gültiger E-Mail absenden.",
  result: "0 / 0 / 1 Requests, Hinweis in beiden Fehlerfällen.",
  data: "formular-v1",
  code: "src/example.ts#submit",
};
export function submit(email: string, request: () => void) {
  if (!email.trim()) return "E-Mail fehlt";
  request();
  return "";
}
export function execute(c: Item, t: Item) {
  const matches = (a: Item, b: Partial<Item>) =>
    Object.entries(b).every(([k, v]) => a[k as keyof Item] === v);
  if (!matches(c, rule) || !matches(t, testCase) || c.rev !== 1 || t.rev !== 1)
    throw Error("Ungeklärt – der kontrollierte Test deckt diese Fassung nicht ab.");
  const rows = ["", "   ", "test@example.org"].map((email, n) => {
    let count = 0;
    const hint = submit(email, () => {
      count++;
    });
    return {
      passed: count === (n === 2 ? 1 : 0) && Boolean(hint) === (n !== 2),
      text: `${["Leer", "Leerzeichen", "Gültig"][n]} → ${count} Request(s)${hint ? ` · ${hint}` : ""}`,
    };
  });
  return { passed: rows.every((r) => r.passed), note: rows.map((r) => r.text).join("\n") };
}
const common = {
  owner: "Lea · Produkt",
  exclude: "Nachträgliche Änderungen",
  benefit: "Weniger unvollständige Anträge",
  scope: "Online-Antrag",
};
export const demo = [
  {
    kind: "Ziel",
    id: "G1",
    title: "Rückfragen reduzieren",
    text: "Antragstellende erhalten direkt eine verständliche Rückmeldung.",
  },
  {
    kind: "Epic",
    id: "E1",
    parent: "G1",
    title: "Vollständige Bestätigung",
    text: "Alle übermittelten Pflichtangaben korrekt wiedergeben.",
    ...common,
  },
  { kind: "Kriterium", id: "K1", parent: "E1", title: "Bestätigung enthält alle Pflichtangaben" },
  {
    kind: "Story",
    id: "S1",
    parent: "E1",
    title: "E-Mail vor dem Versand prüfen",
    text: "Als antragstellende Person möchte ich vor dem Absenden auf eine fehlende E-Mail hingewiesen werden.",
    ...common,
    scope: "E-Mail-Feld und Absenden",
    exclude: "Zustellbarkeit der Adresse",
    links: ["S2"],
  },
  {
    kind: "Story",
    id: "S2",
    parent: "E1",
    title: "Bestätigung anzeigen",
    text: "Zusammenfassung nach dem Versand zeigen.",
    ...common,
    links: ["S1"],
  },
  ...[
    "Formular validieren",
    "REST-Schnittstelle anbinden",
    "Gesamtablauf prüfen",
    "Bestätigung texten",
  ].map((title, n) => ({
    title,
    kind: "Task",
    id: `T${n + 1}`,
    parent: n === 3 ? "S2" : "S1",
    requires: n === 2 ? ["T1", "T2"] : [],
    code: n === 3 ? "" : "src/example.ts#submit",
    text:
      n === 1 ? "Im Frontend nur vollständige Anträge an die REST-Schnittstelle übergeben." : "",
    next: n === 3 ? "Text prüfen" : "In Abnahme den kontrollierten Test ausführen.",
  })),
].map((i) => artifact.parse({ ...i, rev: 1 }));
