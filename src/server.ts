import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { apply } from "./application";
import { check } from "./domain";
import type { Store } from "./store";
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
      if (req.url === "/api") {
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
        return res.end(JSON.stringify(apply(store, JSON.parse(Buffer.concat(chunks).toString()))));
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
