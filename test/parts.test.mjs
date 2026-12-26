import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as p from "../src/parts.js";
import { wallOn } from "../src/core.js";
const read = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
const day = (s) => new Date(`${s}T12:00`);
test("새 문제: 내가 적은 날짜가 AI가 말한 요일보다 먼저", () => {
  assert.deepEqual(wallOn(day("2026-12-24"), [2]), { n: 2, days: [2], mine: false }); // 목요일, 화요일 세팅
  assert.deepEqual(wallOn(day("2026-12-24"), [2], "2026-12-23"), { n: 1, days: [3], mine: true });
  assert.equal(wallOn(day("2026-12-31"), [2], "2026-12-23").n, 1); // 매주 바뀌는 곳은 같은 요일에 다시 바뀐다
  assert.deepEqual(wallOn(day("2027-01-05"), null, "2026-12-23"), { n: 13, days: null, mine: true }); // 주기를 모르면 날짜 그대로 센다
  assert.equal(wallOn(day("2026-12-20"), null, "2026-12-23"), null);
  assert.equal(wallOn(day("2026-12-20"), null, ""), null);
});
test("바깥에서 온 글자는 태그가 되지 않는다", () => {
  const bad = `<img src=x onerror=1>"'`;
  const html = p.cite({ quote: bad, ai: bad, q: bad, href: `https://a.b/"onclick="1`, week: "" }) + p.gymRow({ id: "a", name: bad, station: "강남" });
  assert.ok(!html.includes("<img") && !html.includes('"onclick='));
});
test("새 문제 표시: 오늘과 하루 전만 도드라진다", () => {
  const g = { id: "a", name: "가", station: "강남" }, row = (n) => p.gymRow(g, { wall: { n } });
  assert.ok(row(0).includes("hot") && row(1).includes("hot") && !row(2).includes("hot"));
  assert.ok(!p.gymRow(g).includes("새 문제"));
});
test("디자인 규칙: 글자 크기는 정한 이름으로만, 색은 정한 곳에서만", () => {
  const css = read("style.css"), rules = css.slice(css.indexOf("*{box-sizing"));
  const sizes = [...rules.matchAll(/font-size:([^;}]+)/g)].map((m) => m[1]).filter((v) => !/^(min\()?var\(--t\d\)/.test(v));
  assert.deepEqual([...new Set(sizes)].sort(), [".6875rem", ".75rem"], "비교표의 눈금과 얇은 칸만 예외");
  for (const f of fs.readdirSync(new URL("../src/", import.meta.url)).filter((x) => x.endsWith(".js") && x !== "photo.js")) assert.ok(!/style="[^"]*(color|font|margin|padding)/.test(read(f)), `${f}에 화면별 스타일이 있다`);
});
