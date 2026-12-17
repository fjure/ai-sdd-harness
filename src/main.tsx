import { createRoot } from "react-dom/client";
import { App, api } from "./presentation/Workspace";
import "./style.css";
async function boot() {
  const names: string[] = await (await fetch("/api")).json();
  const { state } = await api({ op: "open", project: names[0], role: "BA" });
  if (state)
    createRoot(document.getElementById("root") as HTMLElement).render(
      <App names={names} initial={state} />,
    );
}
boot().catch((e) => {
  document.body.textContent = `Projekt prüfen und neu laden · ${e.message}`;
});
