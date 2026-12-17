import { type Item, ref } from "../domain";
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
  receive({ title, text, answer }) {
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
export const successor: Adapter<Packet, string> = {
  recipient: "Noah · Demo 2",
  purpose: "Auftrag ohne Chat fortsetzen",
  receive(p) {
    return `${ref(p.Task)} · ${p.Task.title} für „${p.Ziel.title}“. Nächster Schritt → ${p.Prüfschritt}`;
  },
};
