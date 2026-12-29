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
test("새 문제 표시: 세팅판처럼 세팅하는 날만 도드라진다", () => {
  const g = { id: "a", name: "가", station: "강남" }, row = (n) => p.gymRow(g, { wall: { n } });
  assert.ok(row(0).includes("hot") && row(0).includes("<b>세팅</b>") && !row(1).includes("hot") && row(1).includes("1일 전"));
  assert.ok(!p.gymRow(g).includes("새 문제"));
});
test("디자인 규칙: 글자 크기는 정한 이름으로만, 색은 정한 곳에서만", () => {
  const css = read("style.css"), rules = css.slice(css.indexOf("*{box-sizing"));
  const sizes = [...rules.matchAll(/font-size:([^;}]+)/g)].map((m) => m[1]).filter((v) => !/^(min\()?var\(--t\d\)/.test(v));
  assert.deepEqual([...new Set(sizes)].sort(), ["112.5%"], "아주 넓은 화면에서 전체를 키우는 한 줄만 예외");
  for (const f of fs.readdirSync(new URL("../src/", import.meta.url)).filter((x) => x.endsWith(".js") && x !== "photo.js")) assert.ok(!/style="[^"]*(color|font|margin|padding)/.test(read(f)), `${f}에 화면별 스타일이 있다`);
});

test("세팅판: 세팅하는 날, 지난 날수, 모르는 곳을 글로도 적고 비교표의 칸은 손가락으로 누를 만하다", async () => {
  const { weekBoard, rungs } = await import("../src/parts.js"), days = Array.from({ length: 7 }, (_, i) => new Date(2026, 11, 28 + i));
  const html = weekBoard([{ g: { id: "a", name: "가", station: "강남" }, color: "파랑", week: days.map((_, i) => ({ n: i })) }, { g: { id: "b", name: "나", station: "역삼", notice: "https://a.b" }, week: days.map(() => null) }], { days, at: 1, on: "a", to: "#2026-12-29" });
  assert.match(html, /aria-label="새 문제가 나오는 날, 가, 오늘 28일"/); assert.match(html, /aria-label="3일 전 새 문제, 가, 목 31일"/); assert.match(html, /gym\/a\/#2026-12-29/);
  assert.match(html, /세팅 요일을 몰라요/); assert.match(html, /https:\/\/a\.b/); assert.equal(html.match(/tabindex="0"/g).length, 1); assert.equal(html.match(/aria-selected/g).length, 1);
  const brands = [{ colors: [["가", 1, 1], ["나", 2, 9]] }, { colors: [["다", 1, 4]] }], y = rungs(brands, 12);
  for (const [, a, z] of brands.flatMap((b) => b.colors)) assert.ok(y[z + 1] - y[a] >= 46); for (let i = 1; i < y.length; i++) assert.ok(y[i] > y[i - 1]);
});

test("첫 화면의 답은 근거의 수를 밝히고, 분모와 기간, 브랜드 전체 이야기를 감추지 않는다", async () => {
  const { scene, swapText, countBy } = await import("../src/parts.js"), g = { id: "a", name: "가", plan: { answers: 1, heard: { n: 1, of: 64, brand: true }, days: [3], said: { href: "https://www.genrank.com/ko-kr/q/x" } }, days: [3] };
  countBy({ n: 223, weeks: 8 });
  const today = scene(g, { color: "파랑", colors: ["파랑"], wall: { n: 0 }, when: "오늘" }), past = scene(g, { color: "파랑", wall: { n: 3 }, when: "오늘" });
  assert.match(past, /이 브랜드를 말한 AI 답변 64개\s중\s1개, 최근\s8주/); assert.match(past, /<a href="https:\/\/www\.genrank\.com\/ko-kr\/q\/x"[^>]*>근거/); assert.match(past, /3일 전에 .*나왔을 거예요/); assert.match(past, /그림이에요/);
  assert.match(today, /오늘 세팅하는 날이래요/); assert.match(scene({ id: "b", name: "나" }), /아직 몰라요/);
  assert.equal(swapText("더클라임", "파랑", "서울숲", { match: "남색", also: [] }), "더클라임 파랑은 서울숲에서 남색");
});

test("AI의 말이 맞았는지는 AI가 말한 요일을 오늘 볼 때만 묻고, 답하면 되돌릴 수 있다", () => {
  const { askRow, canAsk } = p;
  const g = { plan: { answers: 2 } }, ai = { n: 3, mine: false };
  assert.ok(canAsk(g, ai));
  const no = p.scene({ id: "a", name: "가", key: "k", days: [3], plan: { answers: 2, days: [3], said: { href: "https://www.genrank.com/ko-kr/q/x" } } }, { when: "오늘" });
  assert.doesNotMatch(no, /요일 근거/); assert.match(no, /아직 몰라요/);
  for (const [x, w, today] of [[g, ai, false], [g, { ...ai, n: 0 }, true], [g, { ...ai, mine: true }, true], [g, null, true], [{ plan: { answers: 0 } }, ai, true], [{ plan: null }, ai, true]]) assert.equal(canAsk(x, w, today), false);
  assert.match(askRow(), /다녀왔다면/); assert.match(askRow(), /data-check="1".*data-check="-1"/);
  for (const v of [1, -1]) { assert.match(askRow(v), /data-check="0"/); assert.match(askRow(v), /이 기기의 기록/); }
});
test("첫 화면의 벽은 스크립트 없이도 문제 넷과 표시가 보이고, 표시가 없는 문제는 고를 수 없다", async () => {
  const { wallHtml, PROBLEMS } = await import("../src/wall.js"), html = wallHtml(["파랑", "초록", "남색"], { man: "<i>사람</i>" });
  for (const n of PROBLEMS.keys()) assert.ok(html.match(new RegExp(`class="h" data-n="${n}"`, "g")).length > 6);
  assert.match(html, /파랑 표시, 노란 홀드 문제 켜기/); assert.match(html, /<i>사람<\/i>/); assert.equal(html.match(/aria-pressed="false" hidden/g).length, 1);
  assert.match(wallHtml(["파랑"], { lit: 0 }), /class="h on" data-n="0"/);
});
test("홀드 그림은 날수마다 다르고, 날이 갈수록 초크 자국이 는다", async () => {
  const { holdsSvg } = await import("../scripts/holds.mjs"), svg = holdsSvg(), cells = svg.split('<g transform="translate(').slice(1);
  assert.equal(cells.length, 32);
  for (let k = 0; k < 4; k++) { const n = cells.slice(k * 8, k * 8 + 7).map((c) => c.match(/<circle/g).length); assert.ok(n[1] > n[0] && n.every((v, i) => !i || v > n[i - 1]), n.join()); }
});
