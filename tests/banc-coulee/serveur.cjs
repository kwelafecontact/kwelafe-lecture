// Sert public/ du site, plus banc.html et banc.js construits par construire.cjs
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".json": "application/json", ".woff2": "font/woff2" };
module.exports = (racine) => new Promise((ok) => {
  const s = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split("?")[0]);
    let f = path.join(racine, u);
    if (u === "/banc.html" || u === "/banc.js") f = path.join("/tmp/banc-coulee", u);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); r.end(b); });
  }).listen(0, () => ok({ url: "http://127.0.0.1:" + s.address().port + "/", close: () => s.close() }));
});
