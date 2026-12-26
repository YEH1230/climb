// dist/ 를 내 컴퓨터에서만 보이게 연다.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const dist = fileURLToPath(new URL("../dist/", import.meta.url)), port = Number(process.env.PORT || 8000);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".json": "application/json; charset=utf-8" };
http.createServer((req, res) => {
  let f;
  try { f = path.join(dist, decodeURIComponent(req.url.split(/[?#]/)[0])); } catch { res.writeHead(400).end(); return; }
  if (!f.startsWith(dist)) { res.writeHead(403).end(); return; }
  if (f.endsWith(path.sep)) f = path.join(f, "index.html");
  fs.readFile(f, (e, b) => e ? res.writeHead(404, { "content-type": types[".html"] }).end(fs.readFileSync(path.join(dist, "404.html"))) : res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }).end(b));
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port} 에서 열렸습니다. 끄려면 Ctrl+C`));
