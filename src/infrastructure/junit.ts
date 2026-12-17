import { createHash } from "node:crypto";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import type { VerificationAdapter } from "../application/verification";
import { check } from "../domain";
export const junit: VerificationAdapter = {
  verify({ test, basis, report }) {
    check(
      report &&
        report.length <= 200000 &&
        !/<!DOCTYPE|<!ENTITY/i.test(report) &&
        XMLValidator.validate(report) === true,
      "Ungültiges JUnit-XML",
    );
    const xml = new XMLParser({
      ignoreAttributes: false,
      processEntities: false,
      isArray: (name) => ["testcase", "testsuite"].includes(name),
    }).parse(report);
    const suites = xml.testsuites?.testsuite ?? xml.testsuite;
    check(Array.isArray(suites), "JUnit-Suite fehlt");
    const cases = suites.flatMap((s) => s.testcase ?? []).filter((t) => t["@_name"] === test.id);
    check(cases.length === 1, "Test-ID fehlt oder ist mehrdeutig");
    const t = cases[0];
    check(
      t["@_aih-basis"] === basis,
      "Bericht ohne passende Ausführungsbasis – historisch oder ungeklärt",
    );
    check(!suites.some((s) => s.testsuite), "Verschachtelte JUnit-Suite nicht unterstützt");
    const values = ["error", "failure", "skipped"].filter((k) => k in t);
    if (
      Object.keys(t).some(
        (k) =>
          !k.startsWith("@_") &&
          !["error", "failure", "skipped", "system-out", "system-err", "properties"].includes(k),
      )
    )
      values.push("error");
    for (const k of ["status", "result"]) {
      const v = t[`@_${k}`]?.toLowerCase();
      if (v === undefined || (k === "status" && v === "run")) continue;
      values.push(
        ["notrun", "suppressed", "skipped", "disabled"].includes(v)
          ? "skipped"
          : v === "passed"
            ? "passed"
            : v === "failed"
              ? "failure"
              : "error",
      );
    }
    const result =
      new Set(values).size > 1 || values.includes("error")
        ? "Unknown"
        : values.includes("failure")
          ? "Failed"
          : values.includes("skipped")
            ? "Skipped"
            : "Passed";
    const digest = createHash("sha256").update(report).digest("hex");
    const sequence = t["@_aih-sequence"];
    if (sequence !== undefined)
      check(
        /^\d+$/.test(sequence) && t["@_aih-source"]?.trim() && t["@_aih-run"]?.trim(),
        "Quelle und Lauf-ID für Sequenz erforderlich",
      );
    return {
      result,
      digest,
      source: t["@_aih-source"] || "JUnit",
      runId: t["@_aih-run"] || digest,
      sequence: sequence === undefined ? undefined : Number(sequence),
      executedAt: t["@_timestamp"] ?? suites.find((s) => s.testcase?.includes(t))?.["@_timestamp"],
      note: [test.id, t["@_classname"], result].filter(Boolean).join(" · "),
    };
  },
};
