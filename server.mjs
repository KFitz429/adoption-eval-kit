import { createServer } from "node:http";
import { readFileSync } from "node:fs";

const assets = new Map();
for (const [file, type] of Object.entries({
  "index.html": "text/html",
  "style.css": "text/css",
  "app.mjs": "text/javascript",
  "pilot.mjs": "text/javascript",
})) {
  assets.set(file === "index.html" ? "/" : "/" + file, {
    type,
    body: readFileSync(new URL("./public/" + file, import.meta.url)),
  });
}
createServer((req, res) => {
  const asset = assets.get(req.url.split("?")[0]);
  if (!asset || !["HEAD", "GET"].includes(req.method))
    return res.writeHead(404).end();
  res.writeHead(200, {
    "Content-Type": asset.type + "; charset=utf-8",
    "Content-Security-Policy":
      "default-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(asset.body);
}).listen(Number(process.env.PORT || 3000), "0.0.0.0");
