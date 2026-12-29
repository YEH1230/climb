import test from "node:test";
import assert from "node:assert/strict";
import { lightUp, mainColors, picker } from "../src/core.js";
import { dull, litHolds, plan, LEAP } from "../src/climber.js";

const H = (...l) => l.map(([x, y]) => ({ x, y, n: 20 })), at = (p) => p.steps.map((s) => [s.x, s.y]);

test("켜진 칸을 홀드로 묶는다", () => {
  const cw = 50, keep = new Uint8Array(50 * 50), put = (x, y, v = 2) => { for (let b = y; b < y + 3; b++) for (let a = x; a < x + 3; a++) keep[b * cw + a] = v; };
  put(10, 10); put(30, 30); put(20, 20, 3); put(40, 46);
  const l = litHolds({ keep, cw });
  assert.equal(l.length, 3); // 사람이 뺀 것(3)은 들지 않는다
  assert.deepEqual([l[0].x, l[0].y, l[0].n], [46, 46, 9]);
  assert.equal(litHolds({ keep, cw }, true).length, 2, "진짜 벽에서는 맨 아래 바닥에 걸린 것을 잡지 않는다");
  assert.equal(litHolds({ keep, cw }, true, { x: 165, y: 190 }).length, 3, "누른 홀드는 아래에 있어도 남긴다");
});
test("lightUp이 holds를 주면 그것을 쓴다. 조각난 홀드는 하나로 보고, 진짜 벽에서는 색이 많이 다른 것을 뺀다", () => {
  const holds = [{ x: 20, y: 20, size: 90, sure: 1 }, { x: 120, y: 90, size: 60, sure: 0.5 }], r = { keep: new Uint8Array(2500), cw: 50, holds };
  assert.deepEqual(litHolds(r), [{ x: 20, y: 20, n: 90 }, { x: 120, y: 90, n: 60 }]);
  assert.deepEqual(litHolds(r, true), [{ x: 20, y: 20, n: 90 }]);
  assert.deepEqual(litHolds({ ...r, holds: [holds[0], { ...holds[0], x: 26, size: 30 }] }), [{ x: 21.5, y: 20, n: 120 }]);
});
test("누른 홀드에서 가까운 홀드를 이어 맨 위까지 간다", () => {
  const l = H([100, 540], [150, 460], [90, 380], [140, 300], [100, 220], [150, 140]), p = plan(l, 620, { x: 102, y: 538 });
  assert.deepEqual(at(p), l.map((h) => [h.x, h.y])); assert.equal(p.far, null);
});
test("하나가 빠져 있으면 뛰고, 너무 멀면 거기서 멈춘다", () => {
  const near = H([100, 540], [150, 460], [90, 380], [100, 220], [150, 140]), p = plan(near, 620, { x: 100, y: 540 });
  assert.equal(p.steps.length, 5); assert.equal(p.far, null);
  const wide = H([100, 900], [150, 830], [100, 760], [120, 100]), q = plan(wide, 1000, { x: 100, y: 900 });
  assert.equal(q.steps.length, 3); assert.deepEqual([q.far.x, q.far.y], [120, 100]);
  for (const r of [p, q]) for (let i = 1; i < r.steps.length; i++) assert.ok(Math.hypot(r.steps[i].x - r.steps[i - 1].x, r.steps[i].y - r.steps[i - 1].y) <= LEAP * r.u);
});
test("누른 홀드보다 아래에 켜진 것이 있어도 누른 홀드에서 시작한다", () => {
  const p = plan(H([120, 590], [80, 530], [100, 450], [150, 370], [90, 290], [140, 210], [100, 130]), 640, { x: 150, y: 370 });
  assert.deepEqual(at(p)[0], [150, 370]); assert.equal(p.steps.at(-1).y, 130);
});
test("벽이나 그늘과 헷갈리는 색을 가른다", () => {
  for (const c of [[235, 232, 220], [230, 210, 170], [140, 143, 143], [26, 26, 28], [116, 74, 42], [90, 70, 50]]) assert.ok(dull(c), String(c));
  for (const c of [[242, 206, 40], [236, 126, 34], [40, 140, 72], [44, 110, 212], [28, 48, 112], [206, 42, 42], [120, 30, 35], [226, 84, 150], [118, 64, 178]]) assert.ok(!dull(c), String(c));
});
test("맨 위 홀드를 눌러도 아래에서 그 홀드까지 오른다", () => {
  const p = plan(H([100, 540], [150, 460], [90, 380], [140, 300]), 620, { x: 140, y: 300 });
  assert.equal(p.steps.length, 4); assert.equal(p.steps.at(-1).y, 300);
});
test("홀드가 하나뿐이거나 모두 같은 높이면 길이 없다", () => {
  assert.equal(plan([], 620), null); assert.equal(plan(H([1, 1]), 620), null); assert.equal(plan(H([100, 300], [200, 300]), 620, { x: 100, y: 300 }), null);
});
// 회색 벽에 빨간 홀드를 그려 진짜로 켜고, out의 자리는 뺀다. 화면이 하는 일과 같은 차례다
const SPOTS = [[100, 540], [150, 460], [90, 380], [140, 300], [100, 220], [150, 140]];
const climbed = (spots, press, out = []) => {
  const w = 260, h = 620, d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) d.set(spots.some(([a, b]) => Math.hypot(x - a, y - b) < 14) ? [200, 40, 40, 255] : [190, 188, 184, 255], i);
  const at = { x: press[0], y: press[1] }, r = lightUp(d, w, h, picker([[200, 40, 40]], mainColors(d)), out.map(([x, y]) => ({ x, y })), false);
  return plan(litHolds(r, true, at), h, at);
};
const same = (p, spots) => { assert.equal(p.steps.length, spots.length); p.steps.forEach((s, i) => assert.ok(Math.hypot(s.x - spots[i][0], s.y - spots[i][1]) < 5, `${i}: ${s.x},${s.y}`)); };
test("홀드를 빼면 그 홀드 없이 다시 오르고, 되돌리면 처음 길로 돌아온다", () => {
  same(climbed(SPOTS, SPOTS[0]), SPOTS);
  same(climbed(SPOTS, SPOTS[0], [SPOTS[2]]), SPOTS.filter((_, i) => i !== 2));
  same(climbed(SPOTS, SPOTS[0], [SPOTS[0]]), SPOTS.slice(1)); // 누른 홀드를 빼면 남은 것 가운데 가장 가까운 것에서
  same(climbed(SPOTS, SPOTS[0], []), SPOTS);
});
test("켜서 얻은 홀드에서도 다음이 멀면 그 앞에서 멈춘다", () => {
  const p = climbed([...SPOTS.slice(0, 3), [100, 40]], SPOTS[0]);
  same(p, SPOTS.slice(0, 3)); assert.ok(Math.hypot(p.far.x - 100, p.far.y - 40) < 5);
});
test("켜진 것이 하나뿐이면 오르지 않는다", () => {
  assert.equal(climbed([SPOTS[0]], SPOTS[0]), null);
  assert.equal(climbed(SPOTS.slice(0, 2), SPOTS[0], [SPOTS[1]]), null, "빼서 하나만 남아도");
});
test("사람은 벽 높이의 15%보다 작거나 23%보다 크지 않다", () => {
  for (const gap of [45, 60, 300]) { const p = plan(H([100, 900], [110, 900 - gap], [100, 900 - 2 * gap]), 1000); assert.ok(172 * p.u >= 149 && 172 * p.u <= 231); }
});
test("옆으로 퍼진 홀드는 옆으로 건너가고, 거의 제자리면 사람이 나오지 않는다", () => {
  const p = plan(H([100, 500], [220, 490], [340, 505], [460, 488]), 1000, { x: 100, y: 500 });
  assert.deepEqual(p.steps.map((s) => s.x), [100, 220, 340, 460]);
  assert.equal(plan(H([100, 900], [110, 870]), 1000, { x: 100, y: 900 }), null, "둘이 바로 옆");
  assert.equal(plan(H([100, 900], [900, 100]), 1000, { x: 100, y: 900 }), null, "둘이 너무 멀다");
});
test("브라우저에서 도는 파일은 모두 문법이 맞다", async () => {
  const { readdirSync, readFileSync } = await import("node:fs"), { execFileSync } = await import("node:child_process"), dir = new URL("../src/", import.meta.url);
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".js"))) execFileSync(process.execPath, ["--input-type=module", "--check"], { input: readFileSync(new URL(f, dir)), stdio: ["pipe", "ignore", "pipe"] });
});
test("사람을 숨길 때 홀드 그림의 원본까지 숨기지 않는다", async () => {
  const { readFileSync } = await import("node:fs"), css = readFileSync(new URL("../src/style.css", import.meta.url), "utf8");
  // 사파리 계열은 defs 안의 g가 display:none이면 그것을 가져다 쓰는 use도 그리지 않는다
  assert.ok(!/\.still\.done g\{/.test(css)); assert.ok(css.includes(".still.done svg>g{display:none}"));
});
