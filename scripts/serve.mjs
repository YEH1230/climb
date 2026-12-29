// dist/ 를 내 컴퓨터에서만 보이게 연다.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Told, tellErrors } from "./io.mjs";
const dist = process.env.DIST ? path.join(process.env.DIST, path.sep) : fileURLToPath(new URL("../dist/", import.meta.url));
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".json": "application/json; charset=utf-8" };
const lost = () => { try { return fs.readFileSync(path.join(dist, "404.html")); } catch { return "페이지를 만드는 중입니다. 잠시 뒤 새로 고치세요."; } };
const handler = (req, res) => {
  let f;
  try { f = path.join(dist, decodeURIComponent(req.url.split(/[?#]/)[0])); } catch { res.writeHead(400).end(); return; }
  if (!f.startsWith(dist)) { res.writeHead(403).end(); return; }
  if (f.endsWith(path.sep)) f = path.join(f, "index.html");
  fs.readFile(f, (e, b) => e ? res.writeHead(404, { "content-type": types[".html"] }).end(lost()) : res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }).end(b));
};
const listen = (port) => new Promise((ok, no) => { const s = http.createServer(handler).once("error", no).listen(port, "127.0.0.1", () => ok(s)); });
const ours = (url) => fetch(url, { signal: AbortSignal.timeout(2000) }).then((r) => r.text()).then((t) => t.includes('<a class="logo"') && t.includes("새벽")).catch(() => false);

// 기록은 브라우저가 주소(포트까지)마다 따로 두므로, 앱이 이미 켜져 있으면 새 포트를 열지 않고 그 주소를 쓴다.
export async function serve(first = Number(process.env.PORT || 8000)) {
  if (!fs.existsSync(path.join(dist, "index.html"))) throw new Told("아직 화면을 만들지 않았습니다. npm start로 열어 주세요.");
  if (!Number.isInteger(first) || first < 1 || first > 65526) throw new Told(`PORT=${process.env.PORT}은 쓸 수 없습니다. 8000 같은 숫자로 적어 주세요.`);
  for (let port = first; port < first + 10; port++) {
    const url = `http://localhost:${port}`;
    try { await listen(port); } catch (e) {
      if (e.code !== "EADDRINUSE" && e.code !== "EACCES") throw e;
      if (await ours(`http://127.0.0.1:${port}/`)) return { url, already: true };
      continue;
    }
    if (port !== first) console.log(`${first}번을 다른 프로그램이 쓰고 있어 ${port}번으로 엽니다. 저장한 기록은 번호마다 따로 보입니다.`);
    return { url, already: false };
  }
  throw new Told(`${first}번부터 ${first + 9}번까지 모두 쓰이고 있습니다. .env에 PORT=9000처럼 다른 번호를 적고 다시 열어 주세요.`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  tellErrors();
  const { url, already } = await serve();
  console.log(already ? `새벽이 이미 열려 있습니다: ${url}` : `새벽을 열었습니다: ${url} (끄려면 Ctrl+C)`);
}
