import ts from "typescript";
import { execFileSync } from "node:child_process";
import { lstatSync } from "node:fs";
import { join } from "node:path";
import { check } from "../domain";
export function inspect(dir: string, path: string) {
  check(
    /^(?:[\w-]+\/)*[\w.-]+\.tsx?$/.test(path) && !path.includes(".."),
    "Nur relativer TypeScript-Pfad",
  );
  check(
    lstatSync(dir).isDirectory() && lstatSync(join(dir, ".git")).isDirectory(),
    "Eigenes Git-Projekt erforderlich",
  );
  const git = (...args: string[]) =>
    execFileSync("git", ["--no-replace-objects", "--no-lazy-fetch", "--no-pager", ...args], {
      cwd: dir,
      windowsHide: true,
      maxBuffer: 120000,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  const commit = git("rev-parse", "--verify", "HEAD").trim();
  let code: string;
  try {
    const object = `${commit}:${path}`;
    check(Number(git("cat-file", "-s", object)) <= 100000, "Quelle zu groß");
    code = git("cat-file", "blob", object);
  } catch {
    throw Error("Quelle fehlt im Commit oder überschreitet 100 KB");
  }
  const file = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true);
  const flows: { symbol: string; line: number; steps: string[] }[] = [];
  function walk(node: ts.Node) {
    if (flows.length >= 30) return;
    if (
      (ts.isFunctionDeclaration(node) ||
        ts.isMethodDeclaration(node) ||
        ts.isArrowFunction(node)) &&
      node.body
    ) {
      const symbol =
        ts.isArrowFunction(node) && ts.isVariableDeclaration(node.parent)
          ? node.parent.name.getText(file)
          : node.name?.getText(file);
      if (!symbol) return;
      const steps: string[] = [];
      function read(n: ts.Node) {
        if (steps.length >= 15 || ts.isFunctionLike(n)) return;
        if (ts.isIfStatement(n)) {
          const expr = n.expression;
          steps.push(
            ts.isPrefixUnaryExpression(expr) && expr.operator === ts.SyntaxKind.ExclamationToken
              ? `Prüft, ob ${expr.operand.getText(file).slice(0, 100)} fehlt oder falsch ist.`
              : `Prüft die Bedingung ${expr.getText(file).slice(0, 100)}.`,
          );
          read(n.thenStatement);
          if (n.elseStatement) {
            steps.push("Andernfalls");
            read(n.elseStatement);
          }
          return;
        }
        if (ts.isCallExpression(n)) {
          const name = n.expression.getText(file).slice(0, 100);
          steps.push(
            `Ruft ${name} auf. ${file.statements.some((x) => ts.isFunctionDeclaration(x) && x.name?.text === name) ? "Definition in dieser Datei." : "Weitere Quelle fehlt im Ausschnitt."}`,
          );
        }
        if (ts.isReturnStatement(n))
          steps.push(`Beendet diesen Pfad${n.expression ? " mit einem Rückgabewert." : "."}`);
        ts.forEachChild(n, read);
      }
      read(node.body);
      flows.push({
        symbol,
        line: file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1,
        steps,
      });
      return;
    }
    ts.forEachChild(node, walk);
  }
  walk(file);
  return { commit, path, flows };
}
