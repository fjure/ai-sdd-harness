import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { perform } from "./composition";
import { check } from "./domain";
import type { Store } from "./composition";
export function server(store: Store) {
  return createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
    );
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    try {
      const host = `127.0.0.1:${req.socket.localPort}`;
      check(
        req.headers.host === host &&
          (!req.headers.origin || req.headers.origin === `http://${host}`),
        "Nur lokal verfügbar",
      );
      if (req.url === "/api" || req.url === "/inspect") {
        if (req.method === "GET") return res.end(JSON.stringify(store.list()));
        check(
          req.method === "POST" && req.headers["content-type"] === "application/json",
          "JSON erforderlich",
        );
        const chunks: Buffer[] = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          check(size < 1000000, "Eingabe zu groß");
          chunks.push(chunk);
        }
        if (req.url === "/inspect") {
          const { project, path } = JSON.parse(Buffer.concat(chunks).toString());
          check(
            typeof project === "string" && typeof path === "string",
            "Projekt und Pfad erforderlich",
          );
          const { inspect } = await import("./infrastructure/inspect");
          return res.end(JSON.stringify(inspect(store.path(project), path)));
        }
        const controller = new AbortController();
        res.once("close", () => controller.abort());
        return res.end(
          JSON.stringify(
            await perform(store, JSON.parse(Buffer.concat(chunks).toString()), controller.signal),
          ),
        );
      }
      const path = req.url === "/" ? "/index.html" : (req.url ?? "");
      check(/^\/(index\.html|assets\/[\w.-]+\.(js|css))$/.test(path), "Unbekannte Seite");
      const body = readFileSync(`dist${path}`);
      res.setHeader(
        "Content-Type",
        `${path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css" : "text/html"}; charset=utf-8`,
      );
      res.end(body);
    } catch (e) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: e instanceof Error ? e.message : "Anfrage prüfen" }));
    }
  });
}
