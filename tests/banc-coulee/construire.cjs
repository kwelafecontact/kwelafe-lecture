// node tests/banc-2d/construire.cjs : empaquette entree.ts dans /tmp/banc-coulee/banc.js + page banc.html
const esbuild = require("/home/claude/kwelafe-lecture/node_modules/esbuild"), fs = require("fs");
fs.mkdirSync("/tmp/banc-coulee", { recursive: true });
esbuild.buildSync({ entryPoints: ["tests/banc-coulee/entree.ts"], bundle: true, outfile: "/tmp/banc-coulee/banc.js", platform: "browser", target: "es2020", tsconfig: "tsconfig.json", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error" });
fs.writeFileSync("/tmp/banc-coulee/banc.html", '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000}#zone{position:fixed;inset:0}</style><div id=zone></div><script src="/jeux-3d/commun/kwelafe-fx.js"></script><script src="/banc.js"></script>');
