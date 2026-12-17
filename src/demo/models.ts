import type { Item } from "../domain";
import type { Adapter, Suggestion, selection, Packet } from "../application/context";
import { rule, testCase } from "./example";
export function promptFor({ title, text }: Item) {
  return /E-Mail/i.test(title + text)
    ? {
        question: "Wie behandeln wir eine Eingabe nur aus Leerzeichen?",
        hint: "Leerzeichen gelten als leer.",
      }
    : { question: `Welches Ergebnis erwarten wir im Grenzfall bei „${title}“?`, hint: "" };
}
export const analyst: Adapter<ReturnType<typeof selection>, Suggestion[]> = {
  recipient: "Mira · Demo 1",
  purpose: "Kriterium und Testfall entwerfen",
  receive({ title, text, answer, answers }) {
    if (answers?.length) {
      const profile = Object.values(patterns).find((list) => list.includes(answers[0].question));
      const [positive, source, boundary, failure] = profile
        ? profile.map((q) => answers.find((a) => a.question === q)?.value ?? "")
        : answers.map((a) => a.value);
      if (!positive || !source || !boundary || !failure)
        throw Error("Bitte zunächst die offenen Fragen beantworten.");
      const negative = [boundary, failure].filter(Boolean).join(" · ");
      const rules = answers.map((a) => `${a.question} ${a.value}`).join("\n");
      const delivery = profile === patterns["Versand und Zustellung"];
      const deadline = profile === patterns["Frist und Ausnahme"];
      const cases = [
        ["Regelfall", positive, source || "Voraussetzungen erfüllt"],
        [
          "Grenzfall",
          boundary,
          delivery
            ? "Im gewählten Profil fehlt die Adresse."
            : deadline
              ? "Zeitpunkt exakt auf der vereinbarten Frist."
              : "Der Grenzwert ist erreicht.",
        ],
        [
          "Fehlerfall",
          failure,
          delivery
            ? "Der Zustelldienst meldet einen Fehler."
            : deadline
              ? "Die vereinbarte Frist ist überschritten."
              : "Der Fehlerfall ist vorbereitet.",
        ],
      ].filter(([, result]) => result);
      return [
        {
          kind: "Story",
          fields: { title, text, scope: [positive, source].filter(Boolean).join(" · ") },
        },
        {
          kind: "Kriterium",
          fields: {
            title: positive,
            example: [source, positive].filter(Boolean).join(" · "),
            negative,
            method: "Ergebnis für jeden Fall mit der bestätigten Antwort vergleichen",
          },
        },
        ...cases.map(([name, result, before]) => ({
          kind: "Test" as const,
          fields: {
            title: `${name} · ${title}`,
            before,
            action: delivery
              ? "Versand anfordern."
              : deadline
                ? "Aktion zum angegebenen Zeitpunkt ausführen."
                : `${title} auslösen.`,
            result,
          },
        })),
        {
          kind: "Task",
          fields: {
            title: `${title} umsetzen`,
            text: rules,
            next: "Regelfall, Grenze und Fehlerfall in der Abnahme einzeln prüfen.",
            question: "Wo wird die Regel technisch umgesetzt?",
          },
        },
      ];
    }
    const standard = /E-Mail/i.test(title + text) && answer === "Leerzeichen gelten als leer.";
    const criterion = standard
      ? rule
      : {
          title: `${title} – ${answer}`,
          example: `Regel erfüllt – ${answer}`,
          negative: `Abweichung bei „${title}“ – das erwartete Ergebnis bleibt aus.`,
          method: "Beobachtung mit der Regel vergleichen",
        };
    const test = standard
      ? testCase
      : {
          title: `Grenzfall für ${title}`,
          before: `Ausgangslage gemäß „${text}“`,
          action: `Grenzfall für „${title}“ auslösen.`,
          result: answer,
        };
    return [
      { kind: "Kriterium", fields: criterion },
      { kind: "Test", fields: test },
    ];
  },
};
export const successor: Adapter<Packet["Kontext"], string> = {
  recipient: "Noah · Demo 2",
  purpose: "Auftrag ohne Chat fortsetzen",
  receive({ entries, gaps, omitted }) {
    const next = entries.find((e) => e.kind === "Prüfschritt");
    const task = entries.find((e) => e.why === "Arbeitsauftrag");
    const goal = entries.find((e) => e.origin.startsWith("G"));
    const approvals = entries
      .filter((e) => e.kind === "Entscheidung")
      .map((e) => `${e.why} für ${e.origin.split("@")[0]}`);
    const answers = entries
      .filter((e) => e.kind === "BA-Antwort")
      .map((e) => `${e.origin} · ${e.content}`);
    const questions = entries.filter((e) => e.kind === "Annahme").map((e) => e.content);
    const tests = entries
      .filter((e) => e.why === "Verbindlicher Test")
      .map((e) => `${e.origin} · ${e.content}`);
    return [
      `${task?.origin} · ${task?.content.split(" · ")[0] ?? "Auftrag fehlt"}`,
      `Ziel · ${goal?.content ?? "fehlt"}`,
      `Nächster Schritt → ${next?.content ?? "Prüfschritt klären"}`,
      `Entscheidungen · ${approvals.join(", ") || "ausstehend"}`,
      ...answers,
      `Offen · ${[...questions, ...gaps].join(" · ") || "Keine Angaben"}`,
      `Prüfen · ${tests.join("\n") || "Tests festlegen"}`,
      omitted.length ? `Gekürzt · ${omitted.join(", ")}` : "",
    ].join("\n");
  },
};

export const patterns: Record<string, string[]> = {
  "Freie Frage": [],
  "Versand und Zustellung": [
    "Welche Versandoption soll gelten?",
    "Woher stammt die Adresse?",
    "Was passiert bei fehlender Adresse?",
    "Was passiert bei einem Versandfehler?",
  ],
  "Frist und Ausnahme": [
    "Bis wann ist die Aktion erlaubt?",
    "Welche Zeitquelle gilt?",
    "Was passiert exakt an der Frist?",
    "Was passiert nach Ablauf der Frist?",
  ],
  "Eigener Ablauf": [
    "Was soll im Regelfall geschehen?",
    "Welche Voraussetzung gilt?",
    "Was gilt am Grenzwert?",
    "Wie sieht der Fehlerfall aus?",
  ],
};
export function patternFor(i: Item) {
  const text = `${i.title} ${i.text}`;
  return (
    Object.keys(patterns).find((k) =>
      patterns[k].some((q) => i.answers?.some((a) => a.question === q)),
    ) ??
    (/frist|storn/i.test(text)
      ? "Frist und Ausnahme"
      : /kopie|zustell|verschick/i.test(text)
        ? "Versand und Zustellung"
        : "Freie Frage")
  );
}
