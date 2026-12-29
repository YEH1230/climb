import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as c from "../src/core.js";
import * as n from "../src/names.js";
import * as x from "../src/strangers.js";
import { wall, HOLDS, LIGHTS, WALLS } from "./wall.mjs";
import { readAnswer, readLead } from "../src/answers.js";
const J = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const grades = J("grades"), { gyms, closed } = J("gyms"), places = [...gyms, ...closed], graph = c.buildGraph(J("subway"));
test("후기와 같은 결과: 더클라임 빨강은 서울숲 보라, 피커스 회색이나 보라", () => {
  const s = c.convert(grades, "theclimb", "빨강", "seoulforest");
  assert.ok([s.match, ...s.also].includes("보라"));
  const p = c.convert(grades, "theclimb", "빨강", "peakers");
  assert.ok([p.match, ...p.also].includes("보라"));
});
test("비교표와 후기가 갈리면 더 쉬운 색을 권하고 양쪽 답을 남긴다", () => {
  const go = (a, x, b) => { const r = c.convert(grades, a, x, b); return [r.match, r.split]; };
  assert.deepEqual(go("theclimb", "파랑", "seoulforest"), ["파랑", { table: "남색", review: "파랑" }]);
  assert.deepEqual(go("theclimb", "초록", "seoulforest"), ["초록", { table: "파랑", review: "초록" }]); // 비교표에 없는 색
  assert.deepEqual(go("seoulforest", "남색", "theclimb"), ["파랑", { table: "파랑", review: "빨강" }]); // 거꾸로 볼 때도 쉬운 쪽
  assert.deepEqual(go("theclimb", "노랑", "seoulforest"), ["주황", undefined]);
  assert.deepEqual(go("theclimb", "파랑", "peakers"), ["남색", undefined]);
  const green = c.convert(grades, "seoulforest", "초록", "theclimb"); // 비교표에 없는 색에서 출발
  assert.deepEqual([green.match, green.warmup, green.project, green.only, green.split], ["초록", "주황", "파랑", "review", undefined]);
  assert.ok(c.convert(grades, "seoulforest", "초록", "peakers").match && c.convert(grades, "seoulforest", "초록", "park").match);
  assert.equal(c.convert(grades, "seoulforest", "초록", "son"), null);
  assert.equal(c.convert(grades, "seoulforest", "없는색", "theclimb"), null);
  // 어느 색에서 보든 비교표만 볼 때보다 어려운 색을 권하지 않는다
  const plain = { brands: Object.fromEntries(Object.entries(grades.brands).map(([k, { alt, ...b }]) => [k, b])) };
  for (const [k, b] of Object.entries(grades.brands)) for (const [x] of b.colors) for (const to of Object.keys(grades.brands)) if (to !== k && grades.brands[to].colors.length) {
    const r = c.convert(grades, k, x, to), t = c.convert(plain, k, x, to), names = c.colorNames(grades.brands[to]);
    if (t.match) assert.ok(names.indexOf(r.match) >= names.indexOf(t.match), `${k} ${x} → ${to}`);
  }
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
// 그린 벽으로 잰 값이다. 실제 벽에서는 훨씬 낮다(README의 "알아 둘 한계"). 실제 벽에 맞추느라 색을 넓게 받아들여, 여기서 잘못 켜는 비율의 한도는 2%에서 5%로 늘었다.
for (const [name, light] of Object.entries(LIGHTS)) test(`한 문제만 켜기: ${name}`, () => {
  const img = wall({ light, base: WALLS.나무, seed: 3 }), back = c.mainColors(img.data), size = img.holds.map((_, i) => img.id.reduce((n, v) => n + (v === i), 0));
  let hit = 0, mine = 0, wrong = 0, others = 0;
  for (const color of Object.keys(HOLDS)) {
    const h = img.holds.find((x) => x.name === color), at = [...Array(25).keys()].map((i) => ((Math.round(h.y) + (i % 5) - 2) * img.w + Math.round(h.x) + Math.floor(i / 5) - 2) * 4);
    const near = [0, 1, 2].map((k) => at.map((p) => img.data[p + k]).sort((x, y) => x - y)[12]);
    const on = c.picker([near], back), r = c.lightUp(img.data.slice(), img.w, img.h, on), lit = size.map(() => 0);
    img.id.forEach((v, i) => { if (v >= 0 && r.keep[((i / img.w) >> 2) * r.cw + ((i % img.w) >> 2)]) lit[v]++; });
    img.holds.forEach((x, i) => { const full = lit[i] > size[i] / 2; if (x.name === color) { mine++; hit += full; } else { others++; wrong += full; } });
  }
  assert.ok(hit / mine >= 0.9 && wrong / others <= 0.05, `켠 비율 ${hit}/${mine}, 잘못 켠 비율 ${wrong}/${others}`);
});
test("한 문제만 켜기: 벽을 누르면 넓이로 알아채고, 홀드를 더하면 줄지 않고, 노출이 바뀌면 기준색도 옮긴다", () => {
  const img = wall({ light: LIGHTS.보통, base: WALLS.나무, seed: 3 }), list = c.mainColors(img.data), lit = (...refs) => c.lightUp(img.data.slice(), img.w, img.h, c.picker(refs, list));
  const wallAt = lit(list[0]), bare = img.id.findIndex((v, i) => v < 0 && i > img.w * 8 && i % img.w > 8), at = (i) => ((i / img.w) >> 2) * wallAt.cw + ((i % img.w) >> 2);
  assert.ok(wallAt.flat[at(bare)] && !wallAt.keep[at(bare)], "벽을 누름"); assert.ok(img.holds.every((x) => !wallAt.flat[(x.y >> 2) * wallAt.cw + (x.x >> 2)]), "홀드는 벽이 아님");
  const [a, b] = ["빨강", "파랑"].map((n) => { const h = img.holds.find((x) => x.name === n), i = (Math.round(h.y) * img.w + Math.round(h.x)) * 4; return [...img.data.slice(i, i + 3)]; });
  const one = lit(a), two = lit(a, b); assert.ok(one.area > 0 && one.area < 0.3 && two.area > one.area && two.area < 0.3);
  assert.deepEqual(c.relight([200, 80, 80], [200, 180, 150], [[100, 90, 75]]), [100, 40, 40]); // 벽이 반으로 어두워지면 기준색도 같이
  assert.equal(c.relight([200, 80, 80], [200, 180, 150], [[90, 110, 190]]), null); // 다른 색 벽
});
test("한 문제만 켜기: 켜진 홀드마다 자리와 크기와 믿을 만한 정도를 준다", () => {
  const img = wall({ light: LIGHTS.보통, base: WALLS.나무, seed: 3 }), mine = img.holds.filter((x) => x.name === "빨강"), i = (Math.round(mine[0].y) * img.w + Math.round(mine[0].x)) * 4;
  const r = c.lightUp(img.data, img.w, img.h, c.picker([[...img.data.slice(i, i + 3)]], c.mainColors(img.data)), [], false);
  assert.equal(r.holds.length, r.count);
  for (const h of mine) { const q = r.holds.find((o) => Math.hypot(o.x - h.x, o.y - h.y) < 8); assert.ok(q && q.w > 8 && q.w < 50 && q.h > 8 && q.h < 50 && q.size <= q.w * q.h && q.sure > 0.45 && q.sure <= 1, JSON.stringify(q)); }
  for (const q of r.holds) assert.equal(r.keep[(q.y >> 2) * r.cw + (q.x >> 2)], 2);
});
test("한 문제만 켜기: 나무 벽에서 노란 홀드를 눌러도 둘레의 벽으로 번지지 않는다", () => {
  const cell = ([r, g, b]) => ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2), on = c.picker([[222, 178, 40]], [[176, 142, 92, 0.5], [222, 178, 40, 0.04]]);
  for (const wood of [[176, 142, 92], [190, 150, 88], [186, 146, 80]]) assert.ok(!on.more(cell(wood)), String(wood));
  for (const shade of [[150, 115, 30], [170, 130, 35]]) assert.ok(on.more(cell(shade)), String(shade));
});
test("한 문제만 켜기: 뺀 자리의 홀드만 꺼지고, 자리를 지우면 돌아온다", () => {
  const img = wall({ light: LIGHTS.보통, base: WALLS.나무, seed: 3 }), h = img.holds.find((x) => x.name === "빨강"), p = { x: Math.round(h.x), y: Math.round(h.y) }, i = (p.y * img.w + p.x) * 4;
  const on = c.picker([[...img.data.slice(i, i + 3)]], c.mainColors(img.data)), run = (out) => { const d = img.data.slice(); return { ...c.lightUp(d, img.w, img.h, on, out), d }; }, at = (p.y >> 2) * run().cw + (p.x >> 2);
  const all = run(), cut = run([p]);
  assert.equal(cut.count, all.count - 1); assert.equal(all.keep[at], 2); assert.equal(cut.keep[at], 3); assert.ok(cut.cuts.length === 1 && cut.cuts[0].includes(at));
  assert.ok(Math.max(...cut.d.slice(i, i + 3)) - Math.min(...cut.d.slice(i, i + 3)) <= 1, "뺀 홀드는 회색");
  assert.deepEqual(run([]).d, all.d); assert.equal(run([{ x: 0, y: 0 }]).count, all.count); // 꺼진 곳을 가리켜도 그대로
});
test("역 이름: 줄임말, 띄어쓰기, 한글로 바꾸지 않고 친 말을 받는다", () => {
  const at = (s) => n.stationOf(graph.stations, s);
  assert.deepEqual(["홍대", "강남역", " 잠실 새내 ", "서울", "서울역", "rkdskadur", "구디"].map(at), ["홍대입구", "강남", "잠실새내", "서울역", "서울역", "강남", "구로디지털단지"]);
  assert.equal(at("종로"), "종로"); // 종로3가와 종로5가 가운데 정할 수 없으면 그대로 둔다
  assert.deepEqual(["ejzmffkdla", "dlwkd", "Ehr", "abc1!", "qwe"].map(n.unkey), ["더클라임", "이장", "똑", "", ""]);
});
test("암장 찾기: 줄임말, 앞뒤가 바뀐 말, 영문 이름과 오타를 같은 암장으로 읽는다", () => {
  const find = (s, by = "exact") => { const q = n.seek(s, graph.stations, places); return gyms.filter(q[by]).map((g) => g.id); };
  for (const s of ["더클 강남", "더클강남", "강남 더클라임", "더클라이밍 강남점", "The Climb 강남", "ejzmf rkdska"]) assert.deepEqual(find(s), ["theclimb-gangnam"], s);
  assert.deepEqual(find("클팍 성수"), ["park-seongsu"]); assert.deepEqual(find("피커즈 신촌"), ["peakers-sinchon"]); assert.deepEqual(find("서울 숲 잠실"), ["seoulforest-jamsil"]);
  assert.deepEqual(find("홍대", "hit"), ["theclimb-yeonnam"]); // 이름에 없으면 역으로
  assert.deepEqual(find("서울숲역", "hit"), []); assert.equal(n.seek("서울숲역", graph.stations, places).at, "서울숲"); // 역이라고 하면 브랜드가 아니다
  assert.equal(n.seek("  ", graph.stations, places).empty, true); assert.deepEqual(find("없는암장", "hit"), []); assert.deepEqual(find("ㅋㅋ", "hit"), []);
});
test("찾기와 비교, AI 추천 확인이 줄임말을 똑같이 읽는다", () => {
  const find = (s) => { const q = n.seek(s, graph.stations, places); return gyms.filter(q.exact).map((g) => g.id); }, ai = (s) => readAnswer(n.spell(s, places), { gyms, closed }).brands.flatMap((b) => b.gyms);
  for (const [s, id] of [["더클 강남", "theclimb-gangnam"], ["더클강남점", "theclimb-gangnam"], ["클파 성수", "park-seongsu"], ["클파성수", "park-seongsu"], ["클팍 한티", "park-seolleung"], ["peekers 신촌", "peakers-sinchon"], ["피커즈 종로", "peakers-jongno"], ["손상원 강남", "son-gangnam"], ["서울숲 구로", "seoulforest-guro"]]) assert.deepEqual([find(s), ai(s)], [[id], [id]], s);
  assert.equal(find("클파").length, 5); assert.equal(find("peekers").length, 3); assert.equal(n.seek("서울대", graph.stations, places).at, "서울대입구");
  assert.equal(n.spell("서울숲역 근처 더클라임 성수점이 좋아요. 더클래식 음악도 나와요", places), "서울숲역 근처 더클라임 성수점이 좋아요. 더클래식 음악도 나와요");
});
test("모르는 암장은 이름을 돌려주고, 아는 암장과 보통 말은 돌려주지 않는다", () => {
  const f = (s) => x.strangers(s, places, graph.stations);
  assert.deepEqual(f("손상원클라이밍짐 판교점, 볼더프렌즈"), ["손상원클라이밍짐 판교점", "볼더프렌즈"]);
  assert.deepEqual(f("더클 강남, 온더락"), ["온더락"]); assert.deepEqual(f("더클라임 강남점, 판교점이 좋아요"), ["더클라임 판교점"]);
  for (const s of ["더클라임 강남점은 볼더링 전문점이에요. 실내 클라이밍장 중에 장점이 많아요.", "클라이밍파크 한티점, 더클라임 홍대점", "강남역 근처 암장 추천", "처음이면 클라이밍을 배우기 좋은 피커스 종로점", "더클 강남이랑 피커스 신촌", ""]) assert.deepEqual(f(s), [], s);
});
// 챗봇이 쓰는 꼴을 흉내 내어 지어낸 글이다. [글, 모르는 암장, 남는 이야기]
const CHAT = [
  ["더클라임 강남점, 피커스 종로점이 좋고 볼더링 초보라면 락트리 분당점도 추천해요", "락트리 분당점", ""],
  ["피커스 종로점은 초보에게 추천해요. 락트리 분당점은 샤워실이 있어요.", "락트리 분당점", "peakers-jongno/learn"],
  ["1. **더클라임 강남점** (서울 강남구 테헤란로8길 21)\n   - 샤워실이 있어요\n2. **락트리 분당점** (경기 성남시 분당구 어느길 1)\n   - 초보자에게 추천\n3. **피커스 종로점**\n   - 지구력 벽이 있어요", "락트리 분당점", "theclimb-gangnam/wash peakers-jongno/endure"],
  ["- **락트리 클라이밍 분당점**: 초보 강습이 좋아요\n- 피커스 종로점: 샤워실", "락트리 클라이밍 분당점", "peakers-jongno/wash"],
  ["- 피커스 종로점: 샤워실\n- 락트리(분당점): 초보에게 추천", "락트리 분당점", "peakers-jongno/wash"],
  ["### 락트리 분당점\n- 초보에게 추천\n- 샤워실\n\n### 손상원클라이밍짐 강남점\n- 샤워실", "락트리 분당점", "son-gangnam/wash"],
  ["| 암장 | 특징 |\n| 락트리 분당점 | 초보에게 추천 |\n| 피커스 종로점 | 샤워실 |", "락트리 분당점", "peakers-jongno/wash"],
  ["초보라면 락트리 분당점, 지구력이라면 클라이밍파크 성수점을 추천해요", "락트리 분당점", ""],
  ["더클라임 양재점과 온더락 강남점이 초보에게 좋아요", "온더락 강남점", ""], // 아는 지점과 같은 동네라도 그 브랜드의 지점이 아니다
  ["더클라임 강남점은 락트리 분당점보다 초보에게 친절해요", "락트리 분당점", "theclimb-gangnam/learn"],
  ["락트리 분당점, 판교점과 더클라임 강남점이 있어요. 강남점은 초보에게 추천해요", "락트리 분당점, 락트리 판교점", "theclimb-gangnam/learn"],
  ["더클라임은 강남점과 판교점이 있고 초보에게 추천해요", "더클라임 판교점", ""],
  ["더클라임강남점이랑 락트리분당점 가봤어요", "락트리분당점", ""],
  ["Rocktree 분당점에서 초보 강습을 추천받았어요", "Rocktree 분당점", ""],
  ["서울숲클라이밍 잠실점은 샤워실이 있고, 그 밖에 판교점도 괜찮아요", "판교점", "seoulforest-jamsil/wash"],
  ["더클라임 강남점은 매주 월요일 세팅, 비블럭클라이밍 송파점은 매주 화요일 세팅이에요", "비블럭클라이밍 송파점", "theclimb-gangnam/day theclimb-gangnam/every"],
  ["1. 피커스 종로점\n   - 샤워실\n2. 그립 클라이밍짐\n   - 초보에게 추천", "그립 클라이밍짐", "peakers-jongno/wash"],
  ["1. 피커스 종로점 / 2. 그립 클라이밍짐", "그립 클라이밍짐", ""],
  ["피커스 종로점은 샤워실이 있고, 락트리 클라이밍짐은 초보에게 추천해요", "락트리 클라이밍짐", "peakers-jongno/wash"],
  ["- **V10 클라이밍**: 초보에게 추천\n- **그립 클라이밍** (분당)\n- **그립 클라이밍짐 수원점**", "V10 클라이밍, 그립 클라이밍", ""],
  // 지점이 아닌 말
  ["피커스 종로점은 샤워실이 있어요. 실내 클라이밍, 스포츠 클라이밍, 서울 클라이밍, 추천 클라이밍장, 강남 클라이밍짐, 요즘 클라이밍은 인기예요", "", "peakers-jongno/wash"],
  ["1. 실내 클라이밍\n2. 스포츠 클라이밍\n3. **리드 클라이밍**\n4. 서울 클라이밍짐\n5. 추천 클라이밍장\n6. 유명한 클라이밍 센터\n7. 자연 암벽 클라이밍", "", ""],
  ["피커스 종로점이 좋아요. 강남점수가 높아서 장점이 많고, 가장 큰 장점은 샤워실이에요. 암벽화 전문점도 있어요", "", "peakers-jongno/wash"],
  ["더클라임의 인기 지점인 강남점은 초보에게 추천해요. 단점은 주말에 붐비는 점이에요", "", "theclimb-gangnam/learn"],
  ["피커스 신촌점의 시작 지점과 도착 지점, 평점 5점 만점에 4점이에요. 차이점도, 아쉬운점도 있어요", "", ""],
  ["더클라임 강남점 옆 스타벅스 강남점에서 쉬어요. 샤워실도 있어요", "", "theclimb-gangnam/wash"],
  ["더클라임은 체인점이라 다지점 이용권이 있어요. 신상 매장 강남점과 양재점에 샤워실이 있어요", "", "theclimb-gangnam/wash theclimb-yangjae/wash"],
  ["클라이밍파크\n더클라임과 더불어 큰 곳이에요 (성수점, 신논현점 등).", "", ""],
];
test("AI 추천 확인: 문장 속의 모르는 암장을 알리고, 그 이야기를 아는 암장에 붙이지 않는다", () => {
  for (const [s, strange, said] of CHAT) assert.deepEqual([x.strangers(s, places, graph.stations).join(", "), readAnswer(x.ours(s, places, graph.stations), { gyms, closed }).facts.filter((f) => f.gym).map((f) => `${f.gym}/${f.kind}`).join(" ")], [strange, said], s);
  const r = readAnswer(x.ours("더클라임 강남점, 락트리 분당점을 추천해요. 홍대점은 폐업했어요", places), { gyms, closed });
  assert.deepEqual([r.brands[0].gyms, r.closed.length], [["theclimb-gangnam"], 1]); // 모르는 암장 뒤에 나온 아는 지점은 그대로 읽는다
});
test("체감 보정은 더 쉬운 색으로 옮긴다", () => {
  assert.equal(c.convert(grades, "theclimb", "빨강", "seoulforest", 4).split.table, "남색");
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
const at = (s) => new Date(`${s}T12:00`);
test("새 문제가 나온 날을 한 번 적으면 주기만큼 뒤도 센다", () => {
  assert.equal(c.wallOn(at("2027-01-05"), null, "2026-12-23", 1).n, 6);
  assert.equal(c.wallOn(at("2027-01-05"), null, "2026-12-23", 2).n, 13);
  assert.equal(c.wallOn(at("2027-01-07"), null, "2026-12-23", 2).n, 1);
  assert.deepEqual(c.wallOn(at("2026-12-28"), null, "2026-12-27"), { n: 1, days: null, mine: true }); // 날짜 하나로는 매주인지 모른다
  assert.equal(c.wallOn(at("2027-01-05"), null, "", 1), null); // 요일도 날짜도 모르면 모른다
});
test("다녀온 뒤로 새 문제가 나온 횟수", () => {
  const now = at("2026-12-27"); // 일요일
  assert.equal(c.setsSince("2026-12-10", now, [2]).n, 2); // 15일, 22일
  assert.equal(c.setsSince("2026-12-22", now, [2]).n, 0); // 다녀온 날 나온 것은 이미 봤다
  assert.equal(c.setsSince("2026-12-24", now, [3, 4]).n, 0);
  assert.equal(c.setsSince("2026-12-20", now, null, "2026-12-23").n, 1); // 적어 둔 날짜 하나
  assert.equal(c.setsSince("2026-12-10", now, null, "2026-12-09", 1).n, 2); // 16일, 23일
  assert.deepEqual(c.setsSince("2026-12-01", now, null, "", 2), { n: 1, gone: 26, about: true });
  assert.equal(c.setsSince("2026-12-01", now, null, ""), null);
  assert.equal(c.setsSince("2026-12-30", now, [2]), null);
});
test("추천 순서: 가까운 곳, 새 문제, 아직 그대로인 곳은 뒤", () => {
  const s = (o) => c.pickScore({ min: 10, wall: { n: 1 }, ...o });
  assert.ok(s({}) < s({ min: 40 }) && s({}) < s({ wall: { n: 5 } }) && s({}) < s({ since: { n: 0 } }) && s({ since: { n: 2 } }) === s({}));
  assert.ok(c.settingDay({ n: 0 }) && !c.settingDay({ n: 1 }) && !c.settingDay(null));
  assert.ok(s({ wall: null, every: 1 }) < s({ wall: null, every: 2 }) && s({ wall: null, every: 2 }) <= s({ wall: null }));
});
test("줄 세우기: 그날 세팅하는 곳은 아는 곳 모두의 뒤, 모르는 곳의 앞", () => {
  const rows = [["모름", null, 1], ["오늘", { n: 0 }, 2], ["엿새", { n: 6 }, 80], ["하루", { n: 1 }, 60], ["이틀", { n: 2 }, 5]].map(([id, wall, min]) => ({ id, wall, min })), ids = (l) => l.map((r) => r.id).join();
  assert.equal(ids([...rows].sort((a, b) => c.byNews(a.wall, b.wall))), "하루,이틀,엿새,오늘,모름"); // 새 문제 순
  assert.equal(ids([...rows].sort(c.byPick)), "이틀,하루,엿새,오늘,모름"); // 추천 순: 역이 있을 때
  assert.equal(ids(rows.map((r) => ({ ...r, min: null })).sort(c.byPick)), "하루,이틀,엿새,오늘,모름"); // 역이 없을 때
});
test("월요일에 맨 위는 그날 세팅하지 않는 암장", () => {
  const monday = at("2026-12-28"), days = [[1], [3], [1, 4], null, [2]], rows = days.map((d, i) => ({ i, wall: c.wallOn(monday, d), min: [3, 40, 5, 1, 90][i] }));
  for (const l of [[...rows].sort(c.byPick), rows.map((r) => ({ ...r, min: null })).sort(c.byPick), [...rows].sort((a, b) => c.byNews(a.wall, b.wall))]) {
    assert.ok(l[0].wall.n > 0); assert.deepEqual(l.slice(2).map((r) => r.wall?.n), [0, 0, undefined]);
  }
});
test("날짜 칸: 비었거나 지났거나 너무 먼 날", () => {
  const f = (d) => c.dateSlip(d, "2025-12-28", "2026-12-28");
  assert.deepEqual(["2026-12-28", "2025-12-28", "", null, "2026-99-99", "1990-01-01", "2028-01-01"].map(f), ["", "", "none", "none", "none", "early", "late"]);
});
test("주기: 지점을 집은 말이 먼저, 갈리면 많이 나온 쪽", () => {
  const f = (o) => ({ kind: "every", gym: null, brand: "park", v: 1, week: "2026-12-20", q: "a", ai: "x", ...o }), g = { id: "p1", brand: "park" };
  assert.deepEqual([c.cycleOf([f({}), f({ gym: "p1", v: 2 })], g)].map((r) => [r.v, r.whole]), [[2, false]]);
  assert.equal(c.cycleOf([f({ v: 2 }), f({ ai: "y" }), f({ ai: "z" })], g).v, 1);
  assert.equal(c.cycleOf([], g), null);
  assert.deepEqual(c.weigh([f({}), f({}), f({ ai: "y", week: "2026-12-13" })]), { n: 2, ais: 2, weeks: 2 });
});
test("리드 시설: 높이는 실내벽 이야기에서만 읽는다", () => {
  const { places } = J("lead"), r = readLead("### 1. 북한산 국제클라이밍센터 (강북구)\n* **시설:** 높이 12m, 폭 18m의 실내 리드월이 있어 겨울에도 탈 수 있습니다.\n* **참고:** 실외 리드벽은 15m입니다.\n### 2. 다른 암장\n* **시설:** 리드벽 14m", places);
  assert.deepEqual(r.map((x) => [x.id, x.m]), [["bukhansan", [12]]]);
  assert.match(r[0].quote, /실내 리드월/);
  for (const p of places) assert.ok(!p.station || graph.stations.has(p.station), p.name);
});
test("역에서 가까운 암장: 암장이 없는 역에서도 찾는다", () => {
  const near = c.nearby(graph, gyms, "합정");
  assert.ok(near.has("theclimb-yeonnam") && [...near.values()].every((m) => m <= 15));
  assert.equal(c.nearby(graph, gyms, "의정부").size, 5);
});
test("묶어 한 말: 콕 집은 말이 먼저고, 처음 나온 말인지는 묶어 한 말까지 견준다", () => {
  const gs = [{ id: "p1", brand: "park" }, { id: "p2", brand: "park" }], f = (o) => ({ kind: "day", gym: "p1", brand: "park", v: 1, week: "2026-12-27", q: "a", ai: "x", ...o }), many = (o) => gs.map((g) => f({ gym: g.id, group: true, ...o }));
  const r = c.setDays([...many({}), f({ gym: null, week: "2026-12-20" }), f({ gym: null, v: 3, week: "2026-11-22" })], gs[0]);
  assert.deepEqual([r.days, r.whole, r.answers, r.older.map((x) => x.v)], [[1], true, 2, [3]]);
  assert.deepEqual([c.setDays([...many({ v: 3 }), f({ week: "2026-12-20" })], gs[0])].map((x) => [x.days, x.whole]), [[[1], false]]);
  const news = (l) => c.dayNews(l, gs, "2026-12-27").map((x) => [x.id, x.was?.v ?? null]);
  assert.deepEqual(news(many({})), [["park", null]]);
  assert.deepEqual(news([...many({}), f({ gym: null, week: "2026-12-20" }), f({ gym: null, v: 3, week: "2026-11-22" })]), []); // 지난번과 같은 말
  assert.deepEqual(news([...many({}), f({ gym: null, v: 3, week: "2026-12-20" })]), [["park", 3]]);
  const first = (l) => c.firstSaid(l, gs, "2026-12-27").map((x) => x.gym);
  assert.deepEqual(first([f({ kind: "room" }), ...many({ kind: "wash" })]), ["p1"]);
  assert.deepEqual(first([f({ kind: "room" }), ...many({ kind: "room", week: "2026-12-20" })]), []);
});

test("자료가 열흘째 그대로면 묵은 것으로 본다", () => {
  const at = (d) => c.dataAge("2026-12-27", new Date(`${d}T12:00+09:00`));
  assert.deepEqual(at("2026-12-27"), { days: 0, late: false });
  assert.deepEqual(at("2027-01-05"), { days: 9, late: false });
  assert.deepEqual(at("2027-01-06"), { days: 10, late: true });
  assert.equal(c.dataAge(null).late, false);
});

test("AI의 말을 확인한 답: 세고, 되돌리고, 말이 바뀌면 예전 답을 쓰지 않는다", () => {
  const a = { id: "a", days: [2], plan: { answers: 3 } }, b = { id: "b", days: [3, 4], plan: { answers: 1 } }, site = { id: "site", days: [1], plan: { answers: 0 } }, none = { id: "none", days: null, plan: null }, all = [a, b, site, none];
  const now = new Date("2026-12-27T19:00"); // 일요일
  assert.deepEqual(c.scoreSaid([], all, now), { n: 0, ok: 0, next: { g: a, day: "2026-12-29" } }); // 처음 온 사람에게도 다음에 확인할 곳이 있다. 지점 안내로 안 곳은 묻지 않는다
  let l = c.answerSaid([], a, "2026-12-22", 1);
  l = c.answerSaid(l, a, "2026-12-22", 1); assert.equal(l.length, 1); // 같은 날을 두 번 눌러도 한 번
  l = c.answerSaid(l, a, "2026-12-22", -1);
  assert.deepEqual(c.scoreSaid(l, all, now), { n: 1, ok: 0, next: { g: b, day: "2026-12-30" } }); // 다르다고 한 곳은 빠지고 다음 곳
  assert.deepEqual(c.answerSaid(l, a, "2026-12-22", 0), []); // 되돌리면 처음으로
  l = c.answerSaid(c.answerSaid(l, a, "2026-12-29", 1), b, "2026-12-24", 1);
  const s = c.scoreSaid(l, all, now); assert.deepEqual([s.n, s.ok], [3, 2]);
  assert.equal(c.saidOf(l, a).v, 1); assert.equal(c.saidOf(l, a, "2026-12-22").v, -1); assert.equal(c.saidOf(l, a, "2026-12-15"), null); // 나중 날의 답을 쓰되 날마다 답이 남는다
  const no = c.answerSaid([], a, "2026-12-22", -1), moved = { ...a, days: [5] };
  assert.equal(c.saidOf(no, moved), null); assert.deepEqual(c.scoreSaid(no, [moved], now), { n: 1, ok: 0, next: { g: moved, day: "2027-01-01" } });
  assert.equal(c.scoreSaid([], [a, b], now, { been: (g) => g.id === "b" }).next.g, b); // 다녀온 곳 먼저
  assert.equal(c.scoreSaid([], [none, site], now).next, null);
  assert.equal(c.turnDay([2], new Date("2026-12-29T23:30")), "2026-12-29"); assert.equal(c.turnDay([2], new Date("2026-12-29T00:10"), 1), "2027-01-05");
});
test("날짜 없이 남긴 예전 답도 읽는다", () => {
  const a = { id: "a", days: [2], plan: { answers: 3 } }, old = c.readSaid({ a: { v: -1, days: [2] }, gone: { v: 1, days: [1] } });
  assert.equal(c.saidOf(old, a).v, -1);
  assert.deepEqual([c.scoreSaid(old, [a], new Date()).n, c.scoreSaid(old, [a], new Date()).next], [1, null]);
  assert.deepEqual(c.answerSaid(old, a, "2026-12-22", 0).map((x) => x.g), ["gone"]); // 되돌리면 예전 답도 풀린다
  assert.equal(c.answerSaid(old, a, "2026-12-22", 1).filter((x) => x.g === "a").length, 1); // 두 번으로 세지 않는다
  const l = c.answerSaid(old, a, "2026-12-22", 1); assert.deepEqual(c.readSaid(JSON.parse(JSON.stringify(l))), l);
  for (const bad of [null, "x", 3, [null, { g: "a", v: 2, days: [1], d: null }, { g: "a", v: 1, days: [1], d: "어제" }], { a: null }]) assert.deepEqual(c.readSaid(bad), []);
});
test("화살표는 홀드에서 홀드로 옮기고, 그쪽에 없으면 그대로 있다", () => {
  const img = wall({ light: LIGHTS.보통, base: WALLS.나무, seed: 3 }), l = c.holdSpots(img.data, img.w, img.h);
  assert.ok(l.length > 5 && l.every((p) => p.x < img.w && p.y < img.h));
  const at = [{ x: 0, y: 0 }, { x: 50, y: 5 }, { x: 20, y: 90 }];
  assert.deepEqual([c.nextSpot(at, at[0], 1, 0), c.nextSpot(at, at[0], 0, 1), c.nextSpot(at, at[0], -1, 0)], [at[1], at[2], null]);
});
test("한 문제만 켜기: 하늘색을 눌러도 회색 볼륨과 흰 홀드는 켜지 않고, 노란 홀드를 눌러도 그늘진 나무 벽은 켜지 않는다", () => {
  const cell = ([r, g, b]) => ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2), wood = [222, 184, 135, 0.6], sky = c.picker([[82, 182, 198]], [wood]);
  assert.ok(sky(cell([96, 190, 205]))); for (const [name, rgb] of [["회색 볼륨", [120, 135, 145]], ["흰 홀드", [205, 212, 210]], ["하늘빛 옷", [205, 222, 230]]]) assert.ok(!sky(cell(rgb)), name);
  const shade = [150, 112, 62], yellow = c.picker([[194, 167, 52]], [wood, [...shade, 0.035]]);
  assert.ok(yellow(cell([215, 185, 50]))); assert.ok(!yellow(cell(shade)) && !yellow.more(cell(shade)));
});
