// data/ 의 모양과 서로 가리키는 값, 폴더 규칙을 확인한다. 명세는 docs/architecture.md.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { counter, BRANDS } from "../src/answers.js";
const at = (f) => new URL(`../${f}`, import.meta.url), J = (f) => JSON.parse(fs.readFileSync(at(`data/${f}.json`), "utf8"));
const grades = J("grades"), G = J("gyms"), subway = J("subway"), lead = J("lead"), gen = fs.existsSync(at("data/genrank.json")) ? J("genrank") : null;
const stations = new Set(Object.values(subway).flat()), gymIds = new Set(G.gyms.map((g) => g.id)), closedIds = new Set(G.closed.map((c) => c.id)), placeIds = new Set(lead.places.map((p) => p.id));

const str = (v) => typeof v === "string", text = (v) => str(v) && v !== "", bool = (v) => typeof v === "boolean", num = Number.isFinite;
const date = (v) => str(v) && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)), url = (v) => str(v) && /^https?:\/\//.test(v), id = (v) => str(v) && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v);
const list = (f) => (v) => Array.isArray(v) && v.every(f), has = (set) => (v) => set.has(v), brand = (v) => v in grades.brands;
const regex = (v) => { try { return text(v) && !!new RegExp(v); } catch { return false; } };
// 이름 뒤에 ?가 붙은 칸은 없어도 된다. 명세에 없는 칸이 있으면 틀린 것으로 본다.
function shape(o, spec, where) {
  const names = Object.keys(spec).map((k) => k.replace("?", ""));
  for (const k of Object.keys(o)) assert.ok(names.includes(k), `${where}: 명세에 없는 칸 ${k}`);
  for (const [k, ok] of Object.entries(spec)) {
    const name = k.replace("?", "");
    if (name in o) assert.ok(ok(o[name]), `${where}.${name}: ${JSON.stringify(o[name])}`);
    else assert.ok(k.endsWith("?"), `${where}: ${name} 칸이 없음`);
  }
}
const unique = (l, where) => assert.equal(new Set(l).size, l.length, `${where}: 겹치는 id`);

test("gyms.json", () => {
  shape(G, { checked: date, gyms: Array.isArray, sources: (v) => Object.values(v).every(url), closed: Array.isArray, notice: (v) => Object.entries(v).every(([k, [name, to]]) => brand(k) && text(name) && url(to)), closedSource: url }, "gyms");
  for (const g of G.gyms) shape(g, { id, brand, name: text, addr: str, station: has(stations), src: (v) => url(v) || v in G.sources, "setDay?": (v) => Number.isInteger(v) && v >= 0 && v <= 6, "insta?": text, "aka?": text, "grade?": brand, "checked?": date }, g.id);
  for (const g of G.gyms) assert.ok(new URL(G.sources[g.src] ?? g.src).pathname !== "/", `${g.id}: src가 첫 화면이 아니라 그 지점을 볼 수 있는 주소여야 함`);
  for (const g of G.gyms) assert.ok(!("setDay" in g) || url(g.src), `${g.id}: setDay를 적으려면 src에 그 요일이 나온 주소가 있어야 함`);
  for (const c of G.closed) shape(c, { id, brand, name: text, date, seen: (v) => ["official", "person", "relayed"].includes(v), "checked?": date, text: regex, "mix?": (v) => gymIds.has(v.gym) && regex(v.sure) }, c.id);
  for (const c of G.closed) assert.ok(c.seen !== "relayed", `${c.id}: 화면은 "문을 닫았어요"라고 말하므로 확인한 지점만 넣을 수 있음`);
  unique([...G.gyms, ...G.closed].map((g) => g.id), "gyms");
  for (const { brand: b } of G.gyms) assert.ok(BRANDS.some(([k]) => k === b), `${b}: src/answers.js의 BRANDS에 없음`);
});
test("grades.json", () => {
  shape(grades, { source: (v) => text(v.name) && url(v.url) && date(v.checked) && text(v.note), axis: list(([v, r]) => /^V\d+$/.test(v) && num(r)), brands: (v) => Object.keys(v).every(id) }, "grades");
  for (const [k, b] of Object.entries(grades.brands)) {
    shape(b, { name: text, colors: list(([c, a, z]) => text(c) && a >= 0 && a <= z && z <= 31), "caveat?": text, "alt?": (v) => text(v.by) && text(v.quote) && v.quote.length <= 98 && url(v.url) && url(v.scale) && date(v.checked) && list(([c, a, z]) => text(c) && a >= 0 && a <= z && z <= 31)(v.colors), "mark?": (v) => ["tape", "label", "hold"].includes(v.by) && text(v.where) && date(v.checked) && (v.quote === undefined ? !v.url && v.seen?.length > 0 : text(v.quote) && v.quote.length <= 98 && url(v.url)) && list((s) => text(s.where) && url(s.url))(v.seen ?? []), "hint?": text, "hintUrl?": url }, k);
    for (const [c] of b.colors) for (const f of ["style.css", "photo.js"]) assert.ok(fs.readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8").includes(f === "photo.js" ? `${c}: "#` : `[data-c=${c}]`), `${k}: src/${f}가 모르는 색 이름 ${c}`);
    // 비교표와 후기가 둘 다 아는 색은 쉬운 순서가 같아야 어느 쪽이 쉬운지 견줄 수 있다
    if (b.alt) { const both = (l, m) => l.map((c) => c[0]).filter((c) => m.some((x) => x[0] === c)); assert.deepEqual(both(b.colors, b.alt.colors), both(b.alt.colors, b.colors), `${k}: alt의 색 순서가 비교표와 다름`); }
    assert.ok(b.colors.length || (b.hint && b.hintUrl), `${k}: 색 자료가 없으면 hint와 hintUrl이 있어야 함`);
  }
});
test("subway.json", () => { for (const [line, stops] of Object.entries(subway)) assert.ok(stops.length > 1 && stops.every(text), line); });
test("lead.json", () => {
  shape(lead, { checked: date, places: Array.isArray }, "lead");
  for (const p of lead.places) shape(p, { id, name: text, text: regex, area: text, addr: text, station: (v) => v === "" || stations.has(v), way: str, wall: str, season: str, alone: str, hours: text, off: str, price: str, src: url, srcName: text, "meters?": num, "stop?": text, "wrongHours?": text, "outdoor?": bool, "far?": bool, "checked?": date }, p.id);
  unique(lead.places.map((p) => p.id), "lead");
});
test("genrank.json", { skip: !gen && "아직 받은 자료가 없음" }, () => {
  shape(gen, { week: date, category: text, questions: list((q) => id(q.slug) && text(q.text)), cites: (v) => Object.keys(v).every(has(gymIds)), lead: Array.isArray, answers: (v) => v.length > 0 }, "genrank");
  const said = { week: (v) => date(v) && v <= gen.week, q: id, ai: text }, short = (v) => str(v) && v.length <= 98; // 전문이 아니라 짧은 인용만 공개한다
  const value = { day: [0, 1, 2, 3, 4, 5, 6], every: [1, 2, 3, 4], feel: [-1, 1], learn: [1], room: [1], endure: [1], wash: [1] };
  gen.answers.forEach((a, i) => {
    const where = `answers[${i}]`;
    shape(a, { ...said, color: bool, facts: Array.isArray, closed: Array.isArray, brands: Array.isArray, "path?": (v) => v.length > 2 && v.every(([n, id]) => text(n) && (id === null || gymIds.has(id) || G.closed.some((c) => c.id === id))) }, where);
    for (const f of a.facts) {
      shape(f, { brand, gym: (v) => v === null || gymIds.has(v), kind: (v) => v === "pass" || v in value, v: num, quote: short, "url?": url, "group?": (v) => v === true && f.gym !== null }, where);
      assert.ok(f.kind === "pass" ? f.v > 0 : value[f.kind].includes(f.v), `${where}: ${f.kind} ${f.v}`);
    }
    for (const c of a.closed) shape(c, { id: has(closedIds), aware: bool, quote: short, "via?": (v) => v === true }, where);
    for (const b of a.brands) shape(b, { id: brand, gyms: list(has(gymIds)) }, where);
  });
  gen.lead.forEach((l, i) => shape(l, { ...said, id: has(placeIds), m: list(num), alone: bool, h: str, quote: short, "stop?": text }, `lead[${i}]`));
  for (const [g, l] of Object.entries(gen.cites)) for (const c of l) shape(c, { ...said, title: text, url, n: (v) => v > 0 }, `cites.${g}`);
});

const walk = (dir) => fs.readdirSync(at(dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}${e.name}/`) : [`${dir}${e.name}`]));
test("파일 이름이 Windows, macOS, Linux에서 모두 통한다", () => {
  const files = ["data/", "docs/", "scripts/", "src/", "test/"].flatMap(walk);
  for (const f of files) assert.ok(!/[<>:"\\|?*]|[. ]$/.test(f) && !f.split("/").some((n) => /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n)), f);
  unique(files.map((f) => f.normalize("NFC").toLowerCase()), "대소문자나 한글 자모만 다른 이름");
});
test("core, answers, parts는 브라우저와 Node 어디서나 돈다", () => {
  for (const f of ["core", "answers", "parts"]) assert.ok(!/^import |\b(?:document|window|localStorage|process)\b/m.test(fs.readFileSync(at(`src/${f}.js`), "utf8")), `${f}.js`);
});
test("설치할 패키지가 없다", () => {
  const p = JSON.parse(fs.readFileSync(at("package.json"), "utf8"));
  assert.ok(!p.dependencies && !p.devDependencies);
});
test("화면에 적는 수는 분모보다 크지 않다", { skip: !gen }, () => {
  const c = counter(gen.answers, G.gyms);
  for (const g of G.gyms) for (const k of ["day", "every", "pass", "feel", "learn", "room", "endure", "wash"]) { const r = c.said(g, k); assert.ok(!r || (r.n > 0 && r.n <= r.of), `${g.id} ${k}: ${JSON.stringify(r)}`); }
});
