// 휴대폰과 PC 폭으로 화면을 열어 옆으로 넘치는 곳과 작은 단추를 재고, 일이 잘못됐을 때의 화면을 실제로 일으켜 찍는다. Chrome이나 Edge가 필요하다.
//   npm run build && npm run phone          모양이 다른 화면을 하나씩, 다섯 폭에서 잰다
//   npm run phone -- --all                  모든 화면을 잰다
//   npm run phone -- --shots                잘못됐을 때의 화면을 docs/states/에 찍는다(폭 390px)
// 브라우저를 찾지 못하면 CHROME=실행 파일 경로를 앞에 적는다. 패키지는 쓰지 않는다.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { serve } from "./serve.mjs";
import { Told, tellErrors } from "./io.mjs";
tellErrors();
const root = fileURLToPath(new URL("..", import.meta.url)), dist = process.env.DIST || path.join(root, "dist"), WIDTHS = [320, 390, 768, 1280, 1920], SMALL = 44;
const { PROGRAMFILES: pf = "", "PROGRAMFILES(X86)": pf86 = "", LOCALAPPDATA: local = "" } = process.env;
const chrome = [process.env.CHROME, "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  ...[pf, pf86, local].filter(Boolean).flatMap((d) => [`${d}\\Google\\Chrome\\Application\\chrome.exe`, `${d}\\Microsoft\\Edge\\Application\\msedge.exe`])].find((f) => f && fs.existsSync(f));
if (!chrome) throw new Told("Chrome이나 Edge를 찾지 못했습니다. CHROME=실행 파일 경로를 앞에 적어 주세요.");

const { url: home } = await serve(8140), profile = fs.mkdtempSync(path.join(os.tmpdir(), "saebyeok-"));
const app = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", ...(process.platform === "linux" ? ["--no-sandbox"] : []), "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const address = await new Promise((ok, no) => { let s = ""; app.stderr.on("data", (d) => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); app.once("error", no); app.once("exit", () => no(new Told("브라우저가 바로 닫혔습니다."))); });
const ws = new WebSocket(address), waits = new Map(), hears = new Set(); let last = 0;
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
ws.onmessage = ({ data }) => { const m = JSON.parse(data), w = waits.get(m.id); if (w) { waits.delete(m.id); m.error ? w[1](new Error(m.error.message)) : w[0](m.result); } else for (const h of hears) h(m); };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { waits.set(++last, [ok, no]); ws.send(JSON.stringify({ id: last, method, params, sessionId })); });
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

// 창마다 저장 공간을 따로 써서 앞에서 한 일이 남지 않게 한다
async function open() {
  const { browserContextId } = await send("Target.createBrowserContext"), { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId }), { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const t = (method, params) => send(method, params, sessionId), on = (method, f) => { const h = (m) => m.sessionId === sessionId && m.method === method && f(m.params); hears.add(h); return () => hears.delete(h); };
  await Promise.all([t("Page.enable"), t("Runtime.enable")]);
  const run = async (f, ...args) => { const r = await t("Runtime.evaluate", { expression: `(${f})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  const size = (width, dpr = 1) => t("Emulation.setDeviceMetricsOverride", { width, height: width < 700 ? 844 : 900, deviceScaleFactor: dpr, mobile: width < 700 });
  const go = async (to) => { const done = new Promise((ok) => { const off = on("Page.loadEventFired", () => { off(); ok(); }); }); await t("Page.navigate", { url: `${home}/${to}` }); await done; await run(() => document.fonts.ready.then(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))))); };
  return { t, on, run, size, go, browserContextId, close: () => send("Target.disposeBrowserContext", { browserContextId }) };
}

// 옆으로 넘치면 그 폭을, 44px보다 낮은 단추와 칸이 있으면 이름을 돌려준다. 문장 안의 링크는 뺀다.
const measure = (small, width) => {
  const seen = (e) => e.checkVisibility({ visibilityProperty: true }) && e.getClientRects().length, over = document.documentElement.scrollWidth - width; // 넘치면 휴대폰 화면은 innerWidth도 함께 늘어난다
  const low = [...document.querySelectorAll("a[href], button, input:not([type=hidden], [type=file]), select, textarea, summary")].filter((e) => seen(e) && !e.closest(".skip") && getComputedStyle(e).display !== "inline").map((e) => [e, (e.labels?.[0] ?? e).getBoundingClientRect()]).filter(([e, r]) => Math.max(r.height, e.getBoundingClientRect().height) < small - 0.5);
  return { over: Math.max(0, over), low: low.map(([e, r]) => `${(e.getAttribute("aria-label") || e.textContent || e.id).trim().slice(0, 16)} ${Math.round(r.height)}px`) };
};
async function widths() {
  const all = fs.readdirSync(dist, { recursive: true }).map(String).filter((f) => f.endsWith(".html")).map((f) => f.split(path.sep).join("/")).sort();
  const kind = (f) => (f.split("/").length > 2 && f !== "find/리드/index.html" ? f.split("/")[0] : f), list = process.argv.includes("--all") ? all : [...new Map(all.map((f) => [kind(f), f])).values()];
  const p = await open(), bad = [];
  for (const width of WIDTHS) { await p.size(width); for (const f of list) { await p.go(encodeURI(f)); const { over, low } = await p.run(measure, SMALL, width); if (over) bad.push(`${width}px ${f}: 옆으로 ${over}px 넘침`); if (low.length) bad.push(`${width}px ${f}: 낮은 단추 ${low.join(", ")}`); } }
  await p.close();
  console.log(bad.concat(`화면 ${list.length}개를 폭 ${WIDTHS.join(", ")}px에서 쟀습니다. ${bad.length ? `문제 ${bad.length}개` : "넘치는 곳과 44px보다 낮은 단추가 없습니다"}`).join("\n"));
  if (bad.length) process.exitCode = 1;
}

// 이름, 그 일을 일으키는 법, 화면에 나와야 하는 말. 말이 나오지 않으면 찍지 않고 실패한다.
const type = (sel, v) => { const e = document.querySelector(sel); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.form?.requestSubmit(); };
const file = (name, body) => { const e = document.querySelector("#file"), d = new DataTransfer(); d.items.add(new File([body], name, { type: "image/jpeg" })); e.files = d.files; e.dispatchEvent(new Event("change", { bubbles: true })); };
const block = async (p, name, then) => { await p.t("Fetch.enable", { patterns: [{ urlPattern: `*/${name}` }] }); p.on("Fetch.requestPaused", ({ requestId }) => then(requestId)); };
const CASES = [
  ["empty", "맞는 암장이 없을 때", async (p) => { await p.go("find/"); await p.run(type, "#word", "부산"); }, "맞는 암장이 없어요"],
  ["closed", "문 닫은 지점을 찾을 때", async (p) => { await p.go("find/"); await p.run(type, "#word", "신사점"); }, "문을 닫았어요"],
  ["unknown", "모르는 암장만 있는 답변을 붙여 넣었을 때", async (p) => { await p.go("ai/"); await p.run(type, "#paste", "부산 웨이브락 서면점을 추천해요."); }, "새벽이 모르는 곳이에요"],
  ["slow", "화면의 코드가 늦게 올 때", async (p) => { await block(p, "home.js", () => {}); p.t("Page.navigate", { url: `${home}/` }); await wait(1500); }, "불러오고 있어요"],
  ["broken", "화면의 코드를 받지 못했을 때", async (p) => { await block(p, "home.js", (requestId) => p.t("Fetch.failRequest", { requestId, errorReason: "ConnectionFailed" })); await p.go(""); }, "화면을 다 받지 못해서"],
  ["offline", "보던 중에 인터넷이 끊겼을 때", async (p) => { await p.go(""); await p.t("Network.enable"); await p.t("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 }); }, "인터넷 연결이 없어요"],
  ["late", "새 주의 답변을 오래 받지 못했을 때", async (p) => { await p.t("Page.addScriptToEvaluateOnNewDocument", { source: `{ const D = Date, gap = 24 * 864e5; Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + gap); } static now() { return D.now() + gap; } }; }` }); await p.go(""); }, "새 주를 아직 받지 못해"],
  ["camera", "카메라를 거절했을 때", async (p) => { await send("Browser.setPermission", { permission: { name: "camera" }, setting: "denied", browserContextId: p.browserContextId }); await p.go("photo/"); await p.run(() => [...document.querySelectorAll("button")].find((b) => /카메라/.test(b.textContent)).click()); }, "카메라를 켤 수 없어요"],
  ["photo", "사진이 아닌 파일을 골랐을 때", async (p) => { await p.go("photo/"); await p.run(file, "벽.jpg", "사진이 아님"); }, "이 사진은 열 수 없어요"],
  ["404", "없는 주소를 열었을 때", async (p) => { await p.go("없는-주소"); }, "이 주소에는 화면이 없어요"],
];
async function shots() {
  const out = path.join(root, "docs/states"); fs.mkdirSync(out, { recursive: true });
  for (const [name, when, make, says] of CASES) {
    const p = await open(); await p.size(390, 2); await make(p);
    const find = (says) => { const e = [...document.querySelectorAll("main *")].filter((x) => x.textContent.includes(says) && x.checkVisibility({ visibilityProperty: true, opacityProperty: true })).at(-1); if (!e) return false; const r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight - 90) e.scrollIntoView({ block: "center" }); return true; };
    let ok = false; for (let i = 0; i < 20 && !ok; i++) { await wait(150); ok = await p.run(find, says); }
    if (!ok) { console.error(`${name}: "${says}"가 화면에 나오지 않았습니다`); process.exitCode = 1; }
    else { await wait(300); const { data } = await p.t("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(data, "base64")); console.log(`${name}.png  ${when}: "${says}"`); }
    await p.close();
  }
}
try { await (process.argv.includes("--shots") ? shots() : widths()); }
finally { await send("Browser.close").catch(() => {}); await Promise.race([new Promise((ok) => app.once("exit", ok)), wait(3000)]); fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
process.exit();
