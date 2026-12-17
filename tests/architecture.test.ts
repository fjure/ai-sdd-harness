import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve, relative } from "node:path";
test("Kern bleibt unabhängig von Adaptern und Demo", () => {
  for (const layer of ["domain", "application", "infrastructure", "demo", "presentation"]) {
    const dir = `src/${layer}`;
    for (const file of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
      if (!/\.tsx?$/.test(file)) continue;
      const path = `${dir}/${file}`;
      const code = readFileSync(path, "utf8");
      if (["domain", "application"].includes(layer))
        assert.doesNotMatch(code, /E-Mail|formular-v1|"node:|lucide-react/);
      for (const [, name] of code.matchAll(/(?:from\s*|import\s*\(?\s*)["'](\.[^"']+)["']/g)) {
        const target = relative("src", resolve(dirname(path), name)).split(/[\\/]/)[0];
        const allowed = [
          layer,
          "domain",
          ...(layer === "domain" ? [] : ["application"]),
          ...(layer === "presentation" ? ["demo", "composition"] : []),
        ];
        assert(allowed.includes(target), `${path} → ${name}`);
      }
    }
  }
});
