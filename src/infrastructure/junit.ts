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
    const result =
      "error" in t ? "Unknown" : "failure" in t ? "Failed" : "skipped" in t ? "Skipped" : "Passed";
    return { result, note: [test.id, t["@_classname"], result].filter(Boolean).join(" · ") };
  },
};
