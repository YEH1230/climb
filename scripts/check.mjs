// 만든 페이지를 올리기 전에 검사한다: 끊긴 링크, 빠진 파일, 나가면 안 되는 것.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const dist = process.env.DIST || fileURLToPath(new URL("../dist", import.meta.url)), files = fs.readdirSync(dist, { recursive: true }).map(String), bad = [];
const text = files.filter((f) => /\.(html|js|css|json|txt|xml)$/.test(f)).map((f) => [f, fs.readFileSync(path.join(dist, f), "utf8")]);
// 주소를 넣어 만들면 404 화면은 /climb/처럼 사이트 주소에서 시작하는 링크를 쓴다. 그 앞부분은 dist의 맨 위와 같다
const home = text.find(([f]) => f === "index.html")?.[1].match(/<link rel="canonical" href="([^"]+)"/)?.[1], base = home ? new URL(home).pathname : "/";
let links = 0;
for (const [f, t] of text.filter(([f]) => f.endsWith(".html"))) {
  if (!t.includes("GenRank.com")) bad.push(`${f}: 출처 표시가 없습니다`);
  for (const [, to] of t.matchAll(/(?:href|src)="([^"#:?]+)(?:[#?][^"]*)?"/g)) {
    links++;
    const at = to.startsWith(base) ? path.join(dist, decodeURIComponent(to.slice(base.length))) : path.join(dist, to.startsWith("/") ? "" : path.dirname(f), decodeURIComponent(to));
    if (!fs.existsSync(to.endsWith("/") ? path.join(at, "index.html") : at)) bad.push(`${f}: ${to} 가 없습니다`);
  }
}
for (const [f, t] of text.filter(([f]) => f.endsWith(".js"))) for (const [, to] of t.matchAll(/from "\.\/([^"]+)"/g)) if (!files.includes(to)) bad.push(`${f}: ${to} 를 불러오지 못합니다`);
const key = process.env.GENRANK_API_KEY?.trim();
for (const [f, t] of text) if (key && t.includes(key)) bad.push(`${f}: API 키가 들어 있습니다`);
for (const f of files) if (/(^|[\\/])(\.env|raw\.json)$/.test(f)) bad.push(`${f}: 올리면 안 되는 파일입니다`);
if (bad.length) { console.error(bad.slice(0, 30).join("\n")); console.error(`문제 ${bad.length}개`); process.exit(1); }
console.log(`${text.filter(([f]) => f.endsWith(".html")).length}쪽, 링크 ${links}개를 확인했습니다`);
