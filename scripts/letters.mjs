// 화면에 나오는 우리 문장과 이름의 글자를 모은다. 기본 글꼴(src/font/regular.woff2, bold.woff2)에 이 글자가 다 있어야 첫 화면에서 글꼴을 더 받지 않는다.
// AI 답변을 옮긴 인용은 매주 바뀌므로 넣지 않는다. 거기에만 나오는 글자는 나머지 조각에서 받는다.
import fs from "node:fs";
import path from "node:path";
const ENT = { nbsp: "\u00a0", amp: "&", lt: "<", gt: ">", quot: '"' };
export function letters(dist, data) {
  const all = new Set(), add = (s) => { for (const c of s) if (c.codePointAt(0) > 126 && !/\p{Extended_Pictographic}|\ufe0f/u.test(c)) all.add(c); };
  for (const f of fs.readdirSync(dist, { recursive: true }).map(String)) {
    if (!/\.(html|js)$/.test(f) || /^(?:data|names|strangers|answers)\.js$/.test(f)) continue; // 데이터와 이름 읽는 규칙은 화면에 나오는 이름만 아래에서 넣는다
    const t = fs.readFileSync(path.join(dist, f), "utf8");
    add(f.endsWith(".js") ? t.replace(/(^|\s)\/\/ .*$/gm, "").replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
      : t.replace(/<figure class="cite">[^]*?<\/figure>|<(script|head)\b[^]*?<\/\1>|<[^>]*>/g, "").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&(\w+);/g, (_, n) => ENT[n] ?? ""));
  }
  const { gyms, closed } = JSON.parse(fs.readFileSync(path.join(data, "gyms.json"), "utf8")), { brands } = JSON.parse(fs.readFileSync(path.join(data, "grades.json"), "utf8"));
  for (const g of [...gyms, ...closed]) add(`${g.name}${g.aka ?? ""}${g.station ?? ""}`);
  for (const b of Object.values(brands)) add(b.name);
  add(Object.values(JSON.parse(fs.readFileSync(path.join(data, "subway.json"), "utf8"))).flat(3).join("")); // 출발역은 어느 역이든 고를 수 있다
  return all;
}
// style.css에 적힌 기본 글꼴의 범위에 든 글자
export function based(css) {
  const all = new Set(), range = css.match(/font\/regular\.woff2\)[^}]*unicode-range:([^;}]+)/)[1];
  for (const r of range.split(",")) { const [a, b = a] = r.trim().slice(2).split("-").map((h) => parseInt(h, 16)); for (let c = a; c <= b; c++) all.add(String.fromCodePoint(c)); }
  return all;
}
