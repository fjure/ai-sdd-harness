import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

import { join } from "node:path";

export function fixture(root: string) {
  const dir = join(root, "Bestand");
  execFileSync("git", ["init", "-q", dir]);
  const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, windowsHide: true });
  writeFileSync(
    join(dir, "aktion.ts"),
    "throw Error('nie ausführen'); export function buchen(frei:boolean){if(!frei)return; reservieren()}",
  );
  git("add", "aktion.ts");
  git(
    "-c",
    "user.name=AIH",
    "-c",
    "user.email=test@example.invalid",
    "-c",
    "core.hooksPath=none",
    "commit",
    "--no-gpg-sign",
    "-m",
    "Test",
  );
  return dir;
}
