import type { Item, Entry } from "../domain";
import { check } from "../domain";
export type Input = {
  test: Item;
  criterion: Item;
  basis: string;
  report?: string;
  answer?: string;
  verdict?: "Passed" | "Failed" | "Skipped";
};
export interface VerificationAdapter {
  verify(input: Input): { result: NonNullable<Entry["result"]>; note: string };
}
export const manual: VerificationAdapter = {
  verify({ answer, verdict }) {
    check(answer?.trim() && verdict, "Beobachtung und Bewertung erforderlich");
    return { result: verdict, note: answer ?? "" };
  },
};
export function local(
  run: (c: Item, t: Item) => { passed: boolean; note: string },
): VerificationAdapter {
  return {
    verify({ criterion, test }) {
      const { passed, note } = run(criterion, test);
      return { result: passed ? "Passed" : "Failed", note };
    },
  };
}
