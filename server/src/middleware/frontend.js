import express from "express";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../../../client/dist/", import.meta.url));
const pages = /^\/(?:login|register|dashboard|applications(?:\/(?:new|[a-f0-9]{24}(?:\/edit)?))?)?\/?$/i;

function validateBuild() {
  try {
    const html = readFileSync(join(dist, "index.html"), "utf8");
    const files = Array.from(html.matchAll(/(?:src|href)="\/((?:assets\/[\w.-]+|favicon\.svg))"/g), m => m[1]);
    if (!files.some(file => file.endsWith(".js")) || !files.some(file => file.endsWith(".css"))) {
      throw new Error();
    }
    for (const file of files) {
      const stat = statSync(join(dist, file));
      if (!stat.isFile() || !stat.size) throw new Error();
    }
  } catch {
    throw new Error("Missing or incomplete client build. Run npm run build --prefix client before startup.");
  }
}

export function mountFrontend(app) {
  validateBuild();
  app.use("/assets", express.static(join(dist, "assets"), {
    index: false,
    redirect: false,
    setHeaders(res, file) {
      const fingerprint = /-[\w-]{8,}\.[a-z0-9]+$/i.test(file);
      res.setHeader("Cache-Control", fingerprint ? "public, max-age=31536000, immutable" : "no-cache");
    },
  }));
  app.get("/favicon.svg", (_req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(join(dist, "favicon.svg"));
  });
  app.get(pages, (_req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(join(dist, "index.html"));
  });
}
