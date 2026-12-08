import { chromium } from "/tmp/outils/node_modules/playwright-core/index.mjs"; import http from "http"; import fs from "fs"; import path from "path";
const srv = http.createServer((q, s) => { const f = path.join("/tmp/gu", decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); s.end(); } else { s.writeHead(200, { "Content-Type": f.endsWith(".js") ? "text/javascript" : f.endsWith(".html") ? "text/html" : "application/octet-stream" }); s.end(d); } }); }).listen(8124);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 600, height: 300 } }); p.on("pageerror", e => console.log("err:", e.message)); p.on("console", m => { if (/error/i.test(m.text())) console.log("c:", m.text().slice(0, 200)); });
await p.goto("http://localhost:8124/atlas.html" + (process.argv[2] || "")); await p.waitForFunction("window.fini", null, { timeout: 170000 });
console.log(JSON.stringify(await p.evaluate("window.INFO")));
fs.writeFileSync("/tmp/gu/atlas.png", Buffer.from((await p.evaluate("window.ATLAS")).split(",")[1], "base64")); await b.close(); srv.close();
