// 받아서 여는 길: 포트가 겹칠 때, 파일이 깨졌을 때, 한도에 닿았을 때
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url));
const tmp = (t) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "saebyeok-")); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
const env = (more) => ({ ...process.env, GENRANK_API_KEY: "", DEBUG: "", ...more });
const run = (args, more) => new Promise((ok) => { let out = ""; const p = spawn(process.execPath, args, { cwd: root, env: env(more) }); for (const s of [p.stdout, p.stderr]) s.on("data", (b) => (out += b)); p.on("close", (code) => ok({ code, out })); });
const listen = (t, fn) => new Promise((ok) => { const s = http.createServer(fn).listen(0, "127.0.0.1", () => ok(s.address().port)); t.after(() => { s.closeAllConnections(); s.close(); }); });
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));

test("쓰이는 포트는 건너뛰고, 이미 열린 새벽은 그 주소를 쓴다", async (t) => {
  const d = tmp(t);
  assert.equal(spawnSync(process.execPath, ["scripts/build.mjs"], { cwd: root, env: env({ DIST: d }) }).status, 0);
  const port = await listen(t, (q, r) => r.end("다른 프로그램"));
  const open = (first) => new Promise((ok) => { const p = spawn(process.execPath, ["scripts/serve.mjs"], { cwd: root, env: env({ DIST: d, PORT: first }) }); let out = ""; t.after(() => p.kill()); p.on("close", () => ok(out)); p.stdout.on("data", (b) => { out += b; if (/Ctrl\+C/.test(out)) ok(out); }); });
  const out = await open(port), now = out.match(/localhost:(\d+)/)[1];
  assert.match(out, new RegExp(`${port}번을 다른 프로그램이 쓰고 있어 ${now}번으로`));
  assert.match(await open(now), new RegExp(`이미 열려 있습니다: http://localhost:${now}`));
  const page = await fetch(`http://127.0.0.1:${now}/no-such`);
  assert.equal(page.status, 404);
});
test("만들지 않았거나 자료가 깨졌으면 할 일을 알린다", async (t) => {
  const d = tmp(t), bad = path.join(d, "genrank.json");
  fs.writeFileSync(bad, '{"week":');
  const a = await run(["scripts/serve.mjs"], { DIST: d }), b = await run(["scripts/build.mjs"], { DIST: path.join(d, "out"), GENRANK_OUT: bad });
  assert.match(a.out, /npm start로 열어/); assert.match(b.out, /genrank\.json을 읽을 수 없습니다/);
  for (const x of [a, b]) { assert.equal(x.code, 1); assert.doesNotMatch(x.out, /\n\s+at /); }
});
test("키가 없으면 저장된 주를 알리고 오류로 보지 않는다", async () => {
  const { code, out } = await run(["scripts/fetch-genrank.mjs", "--soft"]);
  assert.equal(code, 0); assert.ok(out.includes(`(${read(path.join(root, "data/genrank.json")).week} 주)`));
});
test("깨진 전문은 옆에 남기고, 분당 한도에 닿으면 기다렸다 받는다", async (t) => {
  const d = tmp(t), raw = path.join(d, "raw.json"), out = path.join(d, "genrank.json");
  fs.copyFileSync(path.join(root, "data/genrank.json"), out); fs.writeFileSync(raw, '{"results":{"잘린');
  const { week, questions } = read(out); let hits = 0;
  const port = await listen(t, (q, r) => {
    const at = new URL(q.url, "http://x"), send = (o, code = 200, h = {}) => r.writeHead(code, h).end(JSON.stringify(o));
    if (++hits === 1) return send({ code: "RATE_LIMITED" }, 429, { "retry-after": "1" });
    if (at.pathname.endsWith("/rankings")) return send({ week_start: week });
    if (at.pathname.endsWith("/questions")) return send({ questions: questions.map((x) => ({ ...x, status: "active" })) });
    if (at.pathname.endsWith("/regions")) return send({ regions: [] });
    send({ code: "WEEK_NOT_MEASURED" }, 404);
  });
  const before = read(out).answers.length;
  const r = await run(["scripts/fetch-genrank.mjs"], { GENRANK_API_KEY: "test", GENRANK_BASE: `http://127.0.0.1:${port}`, GENRANK_GAP: "0", GENRANK_RAW: raw, GENRANK_OUT: out });
  assert.equal(r.code, 0, r.out); assert.match(r.out, /1초 기다립니다/);
  const kept = fs.readdirSync(d).filter((f) => f.includes(".bad-"));
  assert.equal(kept.length, 1); assert.equal(fs.readFileSync(path.join(d, kept[0]), "utf8"), '{"results":{"잘린');
  assert.equal(read(out).answers.length, before); assert.ok(read(raw).results);
});
test("새 주가 비어 오면 앞 주를 그대로 두고, 채워지면 다시 받는다", async (t) => {
  const d = tmp(t), raw = path.join(d, "raw.json"), out = path.join(d, "genrank.json");
  fs.copyFileSync(path.join(root, "data/genrank.json"), out);
  const { week, questions, answers } = read(out), next = new Date(Date.parse(week) + 6048e5).toISOString().slice(0, 10); let full = false;
  const port = await listen(t, (q, r) => {
    const at = new URL(q.url, "http://x"), send = (o, code = 200) => r.writeHead(code).end(JSON.stringify(o));
    if (at.pathname.endsWith("/rankings")) return send({ week_start: next });
    if (at.pathname.endsWith("/questions")) return send({ questions: questions.map((x) => ({ ...x, status: "active" })) });
    if (at.pathname.endsWith("/regions")) return send({ regions: [] });
    if (at.searchParams.get("week") !== next) return send({ code: "WEEK_NOT_MEASURED" }, 404);
    send({ week_start: next, models: [{ model_id: "m", name: "시험 AI" }], responses: [full ? { status: "ok", model_id: "m", response_text: "피커스 종로점은 매주 화요일에 세팅해요." } : { status: "error", model_id: "m" }] });
  });
  const go = () => run(["scripts/fetch-genrank.mjs"], { GENRANK_API_KEY: "test", GENRANK_BASE: `http://127.0.0.1:${port}`, GENRANK_GAP: "0", GENRANK_RAW: raw, GENRANK_OUT: out });
  for (let i = 0; i < 2; i++) { // 두 번 켜도 그대로
    const r = await go();
    assert.equal(r.code, 0, r.out); assert.match(r.out, /아직 답변이 없어 앞 주/);
    assert.equal(read(out).week, week); assert.equal(read(out).answers.length, answers.length);
  }
  full = true;
  assert.equal((await go()).code, 0); assert.equal(read(out).week, next);
});
test("예전에 빈 주로 저장된 파일이 있어도 열린다", async (t) => {
  const d = tmp(t), out = path.join(d, "genrank.json"), good = read(path.join(root, "data/genrank.json"));
  for (const x of [{ ...good, week: "2099-01-04" }, { ...good, answers: [], lead: [], cites: {} }, {}]) {
    fs.writeFileSync(out, JSON.stringify(x));
    const r = await run(["scripts/build.mjs"], { DIST: path.join(d, "out"), GENRANK_OUT: out });
    assert.equal(r.code, 0, r.out); assert.ok(fs.existsSync(path.join(d, "out/index.html")));
  }
});
