import { Store } from "./composition";
import { server } from "./server";
import { apply } from "./composition";
const [op, name = "Demo", id, ...args] = process.argv.slice(2);
const store = new Store(process.env.AIH_HOME || ".workspace");
if (op === "serve") {
  if (!store.list().length) store.init("Demo", true);
  const port = Number(process.env.PORT || 4173);
  server(store).listen(port, "127.0.0.1", () => console.log(`AIH → http://127.0.0.1:${port}`));
} else if (op === "init" || op === "demo") store.init(name, op === "demo");
else if (op === "validate") console.log(`${store.read(name).items.length} Artefakte gültig`);
else if (op === "handoff") {
  const out = apply(store, {
    op: "take",
    project: name,
    role: "Entwicklung",
    id,
    version: store.read(name).version,
  });
  console.log(args.includes("--json") ? JSON.stringify(out.packet, null, 2) : out.markdown);
} else throw Error("serve | init NAME | demo NAME | validate NAME | handoff NAME TASK [--json]");
