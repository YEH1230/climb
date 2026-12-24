import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as c from "../src/core.js";
const J = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const grades = J("grades"), { gyms } = J("gyms"), graph = c.buildGraph(J("subway"));
test("후기와 같은 결과: 더클라임 빨강은 서울숲 보라, 피커스 회색이나 보라", () => {
  assert.equal(c.convert(grades, "theclimb", "빨강", "seoulforest").match, "보라");
  const p = c.convert(grades, "theclimb", "빨강", "peakers");
  assert.ok([p.match, ...p.also].includes("보라"));
});
test("자료가 없는 암장은 추측하지 않는다", () => assert.equal(c.convert(grades, "theclimb", "빨강", "son"), null));
test("상대 암장에 없는 난이도", () => assert.equal(c.convert(grades, "theclimb", "갈색", "peakers").beyond, "hard"));
test("색 구간은 빈틈과 겹침이 없다", () => {
  for (const b of Object.values(grades.brands)) b.colors.forEach((x, i) => i && assert.equal(x[1], b.colors[i - 1][2] + 1));
});
test("모든 암장 역이 노선도에 있다", () => gyms.forEach((g) => assert.ok(graph.stations.has(g.station), g.station)));
test("지하철 시간", () => {
  assert.equal(c.minutesFrom(graph, "강남").get("역삼"), 2);
  assert.equal(c.minutesFrom(graph, "시청").get("을지로입구"), 2);
  const all = c.minutesFrom(graph, "강남");
  for (const s of graph.stations.keys()) assert.ok(all.has(s), s);
});
test("추천은 자료 없는 암장을 따로 둔다", () => {
  const members = [{ name: "a", station: "강남", brand: "theclimb", color: "초록" }, { name: "b", station: "홍대입구", brand: "theclimb", color: "핑크" }];
  const r = c.recommend({ gyms, grades, graph, members });
  assert.equal(r.ranked.length + r.unknown.length, gyms.length);
  assert.ok(r.unknown.every((x) => ["son", "damjang"].includes(x.gym.brand)));
});
test("크루 링크 왕복", () => assert.deepEqual(c.decodeCrew(c.encodeCrew({ m: [["은한", "강남"]] })), { m: [["은한", "강남"]] }));
test("사진 색 읽기", () => {
  const all = ["흰색", "노랑", "주황", "초록", "파랑", "남색", "빨강", "핑크", "보라", "회색", "갈색", "검정"];
  for (const [rgb, n] of [[[190, 35, 38], "빨강"], [[52, 120, 205], "파랑"], [[30, 50, 100], "남색"], [[250, 215, 60], "노랑"], [[60, 150, 85], "초록"], [[105, 60, 160], "보라"], [[215, 100, 155], "핑크"], [[225, 120, 45], "주황"], [[40, 40, 42], "검정"], [[225, 225, 220], "흰색"], [[120, 80, 50], "갈색"], [[125, 127, 128], "회색"]]) assert.equal(c.nearestColors(rgb, all)[0], n);
});
test("체감 보정은 더 쉬운 색으로 옮긴다", () => {
  assert.equal(c.convert(grades, "theclimb", "빨강", "seoulforest", 4).match, "남색");
});
test("세팅 요일: 지점을 집은 말이 먼저, 최근 주가 먼저", () => {
  const f = (o) => ({ kind: "day", gym: null, brand: "park", week: "2026-12-20", q: "a", ai: "x", ...o });
  const g = { id: "p1", brand: "park" };
  assert.deepEqual(c.setDays([f({ v: 1 }), f({ v: 3, gym: "p1", week: "2026-11-01" })], g).days, [3]);
  const r = c.setDays([f({ v: 1 }), f({ v: 3, week: "2026-11-01" })], g);
  assert.deepEqual([r.days, r.whole, r.older.length, r.answers], [[1], true, 1, 1]);
  assert.equal(c.setDays([], g), null);
  assert.equal(c.wallAge(4, [3, 4]), 0); assert.equal(c.wallAge(1, [3]), 5); assert.equal(c.wallAge(1, null), null);
});
