// Trusted, fixed worker. No evaluation or imports from project or provider.
for (const name of ["read", "write", "net", "run", "env", "ffi", "sys"]) {
  if ((await Deno.permissions.query({ name })).state !== "denied") Deno.exit(2);
}
for (const probe of [
  () => Deno.readTextFile("package.json"),
  () => Deno.writeTextFile(".aih-denial-probe", "", { create: false }),
  () => Deno.connect({ hostname: "127.0.0.1", port: 1 }),
  () => new Deno.Command(Deno.args[0], { args: ["--version"] }).output(),
]) {
  try {
    await probe();
    Deno.exit(3);
  } catch (e) {
    if (!(e instanceof Deno.errors.NotCapable)) throw e;
  }
}
const { mode, value } = await new Response(Deno.stdin.readable).json();
if (mode === "request") {
  if (value.messages.length !== 1 || value.tools || value.max_tokens > 1200) Deno.exit(4);
  console.log(JSON.stringify(value));
} else {
  const reply = JSON.parse(value);
  if (
    reply.stop_reason !== "end_turn" ||
    reply.content.length !== 1 ||
    reply.content[0].type !== "text"
  )
    Deno.exit(5);
  console.log(JSON.stringify(JSON.parse(reply.content[0].text)));
}
