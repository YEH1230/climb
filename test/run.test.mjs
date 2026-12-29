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
// 답이 오지 않는 서버. 끝내 답이 없는 시험만 기다리는 시간을 20초에서 줄인다. 답이 오는 시험까지 줄이면 느린 컴퓨터에서 까닭 없이 실패한다.
const HOLD = { GENRANK_API_KEY: "test", GENRANK_GAP: "0" };
test("늦거나 끊기거나 막히면 까닭을 알리고 저장된 자료를 그대로 둔다", async (t) => {
  const good = fs.readFileSync(path.join(root, "data/genrank.json"), "utf8"), no = (code, status) => (q, r) => r.writeHead(status).end(JSON.stringify({ code }));
  await Promise.all(Object.entries({
    "아무 답이 없음": [() => {}, /0\.3초 안에 오지 않아 저장된 자료로/],
    "받다가 느려짐": [(q, r) => r.writeHead(200).write('{"week_start":'), /0\.3초 안에 오지 않아 저장된 자료로/],
    "받다가 끊김": [(q, r) => { r.writeHead(200, { "content-length": "999" }).write('{"week_start":'); setTimeout(() => r.destroy(), 50); }, /연결하지 못해 저장된 자료로/],
    "바로 끊김": [(q) => q.socket.destroy(), /연결하지 못해 저장된 자료로/],
    "한도를 다 씀": [no("QUOTA_EXCEEDED", 429), /호출 한도를 다 써서 저장된 자료로/],
    "틀린 키": [no("UNAUTHORIZED", 401), /키가 맞지 않아 저장된 자료로/],
  }).map(async ([name, [answer, says]]) => {
    const d = tmp(t), out = path.join(d, "genrank.json"), port = await listen(t, answer);
    fs.writeFileSync(out, good);
    const r = await run(["scripts/fetch-genrank.mjs", "--soft"], { ...HOLD, ...(says.source.startsWith("0") && { GENRANK_TIMEOUT: "300" }), GENRANK_BASE: `http://127.0.0.1:${port}`, GENRANK_RAW: path.join(d, "raw.json"), GENRANK_OUT: out });
    assert.equal(r.code, 0, `${name}: ${r.out}`); assert.match(r.out, says, name); assert.doesNotMatch(r.out, /\n\s+at /, name);
    assert.equal(fs.readFileSync(out, "utf8"), good, name);
  }));
});
test("받다가 멈추면 받은 데까지 남기고, 다음에는 나머지만 받는다", async (t) => {
  const d = tmp(t), raw = path.join(d, "raw.json"), out = path.join(d, "genrank.json"), good = fs.readFileSync(path.join(root, "data/genrank.json"), "utf8");
  fs.writeFileSync(out, good);
  const { week, questions } = JSON.parse(good), next = new Date(Date.parse(week) + 6048e5).toISOString().slice(0, 10); let asked = [], stuck = true;
  const port = await listen(t, (q, r) => {
    const at = new URL(q.url, "http://x"), send = (o, code = 200) => r.writeHead(code).end(JSON.stringify(o));
    if (at.pathname.endsWith("/rankings")) return send({ week_start: next });
    if (at.pathname.endsWith("/questions")) return send({ questions: questions.map((x) => ({ ...x, status: "active" })) });
    if (at.pathname.endsWith("/regions")) return send({ regions: [] });
    if (at.searchParams.get("week") !== next) return send({ code: "WEEK_NOT_MEASURED" }, 404);
    asked.push(at.pathname);
    if (stuck && asked.length === 3) return;
    send({ week_start: next, models: [{ model_id: "m", name: "시험 AI" }], responses: [{ status: "ok", model_id: "m", response_text: "피커스 종로점은 매주 화요일에 세팅해요." }] });
  });
  const go = () => run(["scripts/fetch-genrank.mjs"], { ...HOLD, GENRANK_TIMEOUT: "4000", GENRANK_BASE: `http://127.0.0.1:${port}`, GENRANK_RAW: raw, GENRANK_OUT: out });
  const a = await go();
  assert.equal(a.code, 1); assert.match(a.out, /새 자료를 받지 못했습니다/); assert.equal(fs.readFileSync(out, "utf8"), good);
  const first = asked.slice(0, 2); asked = []; stuck = false;
  const b = await go();
  assert.equal(b.code, 0, b.out); assert.equal(read(out).week, next);
  assert.equal(asked.length, questions.length - 2); assert.ok(!asked.some((p) => first.includes(p)));
});
test("GenRank.com이 답하지 않아도 화면은 먼저 열리고, 멈춘 뒤에도 그대로 열려 있다", async (t) => {
  const d = tmp(t), port = await listen(t, () => {}), out = path.join(d, "genrank.json");
  fs.copyFileSync(path.join(root, "data/genrank.json"), out);
  const p = spawn(process.execPath, ["scripts/start.mjs", "--no-open"], { cwd: root, env: env({ ...HOLD, GENRANK_TIMEOUT: "3000", GENRANK_BASE: `http://127.0.0.1:${port}`, DIST: path.join(d, "dist"), GENRANK_RAW: path.join(d, "raw.json"), GENRANK_OUT: out, PORT: "18700" }) });
  let said = ""; const closed = new Promise((ok) => p.on("close", ok)); t.after(async () => { p.kill(); await closed; });
  const until = (re) => new Promise((ok, no) => { const see = () => re.test(said) && ok(said.match(re)); p.on("close", () => no(new Error(said))); for (const s of [p.stdout, p.stderr]) s.on("data", (b) => { said += b; see(); }); see(); });
  const [, url] = await until(/열었습니다: (http:\S+)/), home = async () => { const r = await fetch(url.replace("localhost", "127.0.0.1")); return r.status === 200 && (await r.text()).includes("GenRank.com"); };
  assert.ok(await home()); assert.doesNotMatch(said, /저장된 자료로 엽니다/); // 아직 기다리는 중
  await until(/3초 안에 오지 않아 저장된 자료로 엽니다/);
  assert.ok(await home());
});
test("새 주를 오래 받지 못하면 모든 화면이 며칠 전 자료인지 알린다", async (t) => {
  const d = tmp(t), out = path.join(d, "genrank.json"), good = read(path.join(root, "data/genrank.json"));
  const made = async (ago) => { // 마지막 주가 ago일 전이 되도록 옮긴다
    const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); // 앱처럼 한국 날짜로 센다
    const move = Date.parse(today) - ago * 864e5 - Date.parse(good.week), day = (w) => new Date(Date.parse(w) + move).toISOString().slice(0, 10);
    fs.writeFileSync(out, JSON.stringify({ ...good, week: day(good.week), answers: good.answers.map((a) => ({ ...a, week: day(a.week) })) }));
    const r = await run(["scripts/build.mjs"], { DIST: path.join(d, "out"), GENRANK_OUT: out });
    assert.equal(r.code, 0, r.out);
    return ["index.html", "find/index.html"].map((f) => fs.readFileSync(path.join(d, "out", f), "utf8"));
  };
  for (const h of await made(30)) assert.match(h, /<p data-late>새 주를 아직 받지 못해 30일 전 자료예요/);
  for (const h of await made(3)) assert.match(h, /<p data-late hidden><\/p>/);
});
test("공개 주소를 넣어 만든 화면도 링크 검사를 통과하고, 끊긴 링크는 잡는다", async (t) => {
  const d = tmp(t), at = { DIST: d, SITE_URL: "https://example.org/climb" };
  assert.equal((await run(["scripts/build.mjs"], at)).code, 0);
  assert.equal((await run(["scripts/check.mjs"], { DIST: d })).code, 0);
  // 첫 화면의 떨어지는 장면: 인용에 있는 이름만 차례대로 쓰고, 센 수는 옆 문장과 같다
  const home = fs.readFileSync(path.join(d, "index.html"), "utf8"), slip = home.match(/id="slip"[^>]*data-slip="([^"]+)"[^>]*><b>([^<]+)<\/b>/);
  assert.match(home, /벽은 그림이에요/);
  if (slip) { const s = JSON.parse(slip[1].replaceAll("&#34;", '"').replaceAll("&quot;", '"').replaceAll("&amp;", "&")), at = s.names.map((n) => s.quote.indexOf(n)); assert.ok(s.names.length > 1 && at.every((x, i) => x >= 0 && (!i || x > at[i - 1]))); assert.ok(s.line.includes(slip[2])); assert.match(s.href, /^https:\/\/www\.genrank\.com\//); }
  fs.rmSync(path.join(d, "gyms"), { recursive: true });
  assert.equal((await run(["scripts/check.mjs"], { DIST: d })).code, 1);
});
