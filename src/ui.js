// 브라우저에서 같이 쓰는 것: 이 기기에만 남는 기록, 내 정보, 달력, 복사
import { convert, dataAge, readSaid, saidOf, answerSaid, turnDay, scoreSaid, colorNames, colorSpot, buildGraph, minutesFrom, wallOn, setsSince } from "./core.js";
import { seek, stationOf } from "./names.js";
import { grades, gyms, closed, subway, measured, total } from "./data.js";
import { chips, tapes, meBar, lateText, countBy, keepBy } from "./parts.js";
export const $ = (s) => document.querySelector(s);
countBy(total); // 근거의 수에 붙일 분모와 기간
export const places = [...gyms, ...closed]; // 이름을 읽을 때 쓰는 지점들
// 자료가 얼마나 묵었는지는 여는 날에 따라 다르므로 볼 때마다 다시 센다
const age = dataAge(measured);
for (const e of document.querySelectorAll("[data-late]")) { e.hidden = !age.late; e.textContent = age.late ? lateText(age) : ""; }
const off = $("#off"), net = () => { if (off) off.hidden = navigator.onLine; }; addEventListener("offline", net); addEventListener("online", net); net();
export const graph = buildGraph(subway);
export const graded = Object.entries(grades.brands).filter(([, b]) => b.colors.length);
const KEY = "saebyeok:"; // localhost와 github.io는 다른 앱과 저장 공간을 같이 쓴다
const mem = new Map(); // 저장을 막은 브라우저에서는 이 화면을 여는 동안만 여기에 둔다
export const store = {
  get(k, d = null) { try { return JSON.parse(mem.get(k) ?? localStorage.getItem(KEY + k)) ?? d; } catch { return d; } },
  set(k, v) { const s = v == null ? null : JSON.stringify(v); try { s === null ? localStorage.removeItem(KEY + k) : localStorage.setItem(KEY + k, s); mem.delete(k); } catch { mem.set(k, s ?? "null"); } },
  get ok() { try { localStorage.setItem(KEY + "ok", "1"); localStorage.removeItem(KEY + "ok"); return true; } catch { return false; } }, // 저장을 막은 브라우저인지
};
export const keeps = () => (store.ok ? "이 기기에만 저장돼요." : "이 브라우저가 저장을 막고 있어서 다른 화면으로 가면 사라져요.");
keepBy(keeps()); for (const e of document.querySelectorAll("[data-keeps]")) e.textContent = keeps();
// 접두어가 없던 때의 기록을 한 번만 옮겨 적는다. 옛 기록은 지우지 않는다.
if (!store.get("moved")) try {
  for (const k of ["me", "from", "sort", "find-sort", "felt", "visits", "said", "here"]) { const v = localStorage.getItem(k); if (v !== null && localStorage.getItem(KEY + k) === null) localStorage.setItem(KEY + k, v); }
  store.set("sets", { ...Object.fromEntries(gyms.map((g) => [g.id, localStorage.getItem(`set:${g.id}`)]).filter(([, d]) => d)), ...store.get("sets", {}) });
  store.set("moved", 1);
} catch {}
export const hasColor = (b, c) => !!grades.brands[b] && !!colorSpot(grades.brands[b], c);
// 사람이 적은 이름은 모두 names.js로 읽는다
export const find = (s) => seek(s, graph.stations, places);
// 줄여 쓰거나 잘못 친 역 이름을 노선도의 이름으로. 암장 이름을 적었으면("더클 강남") 그 암장의 역으로 읽는다.
export function station(s) {
  const st = stationOf(graph.stations, s); if (graph.stations.has(st) || !st) return st;
  const q = find(s), l = q.brand ? gyms.filter(q.exact) : []; return l.length === 1 ? l[0].station : q.at ?? st;
}

// 내 정보: 평소 푸는 색과 출발역. 모든 화면이 이 값을 같이 쓴다.
const DEFAULT = { brand: "theclimb", color: "파랑", known: false, first: false }, saved = store.get("me"), known = Array.isArray(saved) && hasColor(saved[0], saved[1]);
export const me = { ...(known ? { brand: saved[0], color: saved[1], known, first: saved[2] === true } : DEFAULT), station: graph.stations.has(store.get("from")) ? store.get("from") : "" };
const listeners = [];
export function setMe(change) {
  Object.assign(me, change);
  if (change.color) { me.known = true; me.first = !!change.first; store.set("me", [me.brand, me.color, me.first]); }
  if (change.color === null) { Object.assign(me, DEFAULT); store.set("me", null); } // 고른 색을 지우면 처음 온 사람과 같아진다
  if ("station" in change) store.set("from", me.station || null);
  drawBar(); listeners.forEach((f) => f());
}
export function onMe(f) { listeners.push(f); drawBar(); f(); }
function drawBar() {
  const bar = $("#me"); if (!bar) return;
  bar.innerHTML = meBar({ ...me, name: grades.brands[me.brand].name });
  bar.querySelector("button").onclick = () => openMe();
}

// 한 번에 비교표 두 칸씩 옮긴다
export const feltOf = (key) => Number(store.get("felt", {})?.[key]) || 0;
export const shift = (to, from = me.brand) => (feltOf(to) - feltOf(from)) * 2;
export const toBrand = (key, from = me) => (key === from.brand ? { match: from.color, also: [] } : convert(grades, from.brand, from.color, key, shift(key, from.brand)));
// 이 암장에서 처음 풀 색. 색 자료가 없으면 null
export const splitOf = (key) => (grades.brands[key].colors.length ? toBrand(key).split : undefined);
export const startColor = (key) => { const l = grades.brands[key].colors; if (!l.length) return null; const r = toBrand(key); return r.match ?? r.start ?? l[0][0]; };

export const lastSet = (id) => (store.get("sets", {}) ?? {})[id] || ""; // 날짜 글자 그대로
export const saveSet = (id, d) => { const all = store.get("sets", {}) ?? {}; if (d) all[id] = d; else delete all[id]; store.set("sets", all); };
// 직접 가 보니 AI가 말한 요일이 맞았는지(1) 달랐는지(-1), 답이 없으면 0. day("2026-12-24")를 주면 그 날의 답, 없으면 지금 요일을 쓸지 정하는 답.
const saids = () => readSaid(store.get("said"));
export const checked = (g, day) => saidOf(saids(), g, day)?.v ?? 0;
// v가 0이면 되돌린다. day가 없으면 이미 남긴 답의 날, 그것도 없으면 오늘까지 가장 가까운 세팅 날.
export const check = (g, v, day) => { const l = saids(); store.set("said", answerSaid(l, g, day ?? saidOf(l, g)?.d ?? turnDay(g.days, new Date()), v)); };
// { n: 확인한 횟수, ok: 맞은 횟수, next: { g, day } | null }
export const score = (now = new Date()) => { const min = minutes(); return scoreSaid(saids(), gyms, now, { been: (g) => visits(g.id).length > 0, far: (g) => min(g) ?? 999 }); };
const daysOf = (g) => (checked(g) < 0 ? null : g.days);
export const wallOf = (g, when = new Date()) => wallOn(when, daysOf(g), lastSet(g.id), g.every?.v);

// 다녀온 기록: [{ g: 암장, d: "2026-12-20", c: 가장 어려웠던 푼 색 }], 최근 것부터
export const visits = (id) => { const l = store.get("visits", []); return (Array.isArray(l) ? l : []).filter((v) => /^\d{4}-\d\d-\d\d$/.test(v?.d) && gyms.some((g) => g.id === v.g) && (!id || v.g === id)).map((v) => ({ g: v.g, d: v.d, c: hasColor(byId(v.g).key, v.c) ? v.c : null })).sort((a, b) => b.d.localeCompare(a.d)); };
export const saveVisit = (v) => store.set("visits", [v, ...visits().filter((x) => x.g !== v.g || x.d !== v.d)]);
export const dropVisit = (v) => store.set("visits", visits().filter((x) => x.g !== v.g || x.d !== v.d));
export const sinceOf = (g, now = new Date()) => { const v = visits(g.id)[0]; return v ? setsSince(v.d, now, daysOf(g), lastSet(g.id), g.every?.v) : null; };
export const sinceText = (s) => (!s?.gone ? "" : !s.n && s.about ? "그 뒤 새 문제는 아직 모름" : s.n ? `그 뒤로 새 문제 ${s.about ? "약 " : ""}${s.n}번` : "그 뒤로 새 문제 없음");
export const minutes = () => { const t = me.station ? minutesFrom(graph, me.station) : null; return (g) => t?.get(g.station) ?? null; };

// 암장 고르고 색 고르기. 내 정보와 크루가 같이 쓴다.
export function picker(host, value, change, first = false) {
  let { brand, color } = value;
  const draw = (focus) => {
    host.innerHTML = `<div class="field"><b>자주 가는 암장</b>${chips([...graded.map(([k, b]) => [k, b.name]), ...(first ? [["first", "클라이밍이 처음이에요"]] : [])], brand, "자주 가는 암장")}</div>${brand === "first" ? `<p class="note">가장 쉬운 색부터 보여 드려요.</p>` : `<div class="field"><b>거기서 평소 푸는 색</b>${tapes(colorNames(grades.brands[brand]), color, "평소 푸는 색")}</div>`}`;
    if (focus) host.querySelector(focus)?.focus();
  };
  host.onclick = (e) => {
    const b = e.target.closest("[data-v]"); if (!b) return;
    const v = b.dataset.v, isBrand = !!b.closest(".chips");
    if (isBrand) { brand = v; color = v === "first" ? "흰색" : hasColor(v, color) && v === value.brand ? color : null; } else color = v;
    draw(`${isBrand ? ".chips" : ".tapes"} [aria-pressed=true]`); change({ brand, color });
  };
  draw();
}

// 이 기기에 남긴 것: 내 정보, 다녀온 날, 새 문제가 나온 날, 확인한 기록, 고른 순서
const WIPE = "이 기기에 남긴 기록 모두 지우기", mineKeys = () => { try { return Object.keys(localStorage).filter((k) => k.startsWith(KEY) && k !== `${KEY}moved`); } catch { return []; } };
const kept = () => mineKeys().length > 0, forget = () => mineKeys().forEach((k) => localStorage.removeItem(k)); // moved는 남긴다. 지우면 접두어 없던 때의 옛 기록이 되살아난다
// ask: 출발역이 있어야 하는 일을 눌러서 열렸을 때 그 까닭. 이때는 색을 고르지 않아도 역만 저장한다.
let sheet;
export function openMe(ask = "") {
  if (!sheet) {
    sheet = document.createElement("dialog"); sheet.className = "sheet"; sheet.setAttribute("aria-labelledby", "me-title");
    sheet.innerHTML = `<form method="dialog"><div class="head"><h2 id="me-title" tabindex="-1" autofocus>내 정보</h2><button type="button" class="btn sub" data-close>닫기</button></div><p class="why"></p><div class="pick"></div><label class="field from"><b>출발역 <small></small></b><input list="me-st" autocomplete="off" placeholder="예: 강남"></label><p class="err" role="alert"></p><button class="btn wide" value="save">저장하기</button><p class="note">${keeps()}</p><button type="button" class="btn sub wide" data-clear>고른 색 지우기</button><button type="button" class="btn sub wide" data-wipe hidden></button></form>`;
    sheet.append(stationList("me-st")); document.body.append(sheet);
    sheet.addEventListener("click", (e) => { if (e.target === sheet || e.target.closest("[data-close]")) sheet.close(); }); // 바깥을 눌러도 닫힌다
  }
  const clear = sheet.querySelector("[data-clear]"); clear.hidden = !me.known; clear.onclick = () => { setMe({ color: null }); sheet.close(); tell("고른 색을 지웠어요"); };
  let armed = false; const wipe = sheet.querySelector("[data-wipe]");
  wipe.onclick = () => { // 되돌릴 수 없으니 한 번 더 묻는다
    if (!armed) { armed = true; wipe.textContent = "정말 지울까요? 되돌릴 수 없어요"; return; }
    forget(); location.reload();
  };
  let pick = { brand: me.first ? "first" : me.brand, color: me.known ? me.color : null };
  const input = sheet.querySelector("input"), err = sheet.querySelector(".err"), why = sheet.querySelector(".why");
  why.textContent = ask; why.hidden = !ask;
  const from = sheet.querySelector(".from"), colors = sheet.querySelector(".pick"); // 역이 필요해서 열렸으면 역을 먼저 묻는다
  ask ? colors.before(from) : colors.after(from); from.querySelector("small").textContent = ask ? "" : "비워도 돼요";
  input.value = me.station; err.textContent = "";
  picker(sheet.querySelector(".pick"), pick, (v) => { pick = v; err.textContent = ""; }, true);
  sheet.querySelector("form").onsubmit = (e) => {
    const s = station(input.value);
    err.textContent = ask && !s ? "출발역을 넣어 주세요." : !pick.color && (!s || pick.brand !== me.brand) ? "평소 푸는 색을 골라 주세요." : s && !graph.stations.has(s) ? "수도권 노선도에 없는 역이에요. 목록에서 골라 주세요." : "";
    if (err.textContent) return e.preventDefault();
    if (!pick.color) return setMe({ station: s }); // 역만 넣었으면 색은 기본값 그대로 둔다
    const first = pick.brand === "first";
    setMe({ brand: first ? "theclimb" : pick.brand, color: pick.color, first, station: s });
  };
  wipe.hidden = !kept(); wipe.textContent = WIPE; armed = false;
  sheet.showModal(); if (ask) input.focus();
}
export function stationList(id) {
  const l = document.createElement("datalist"); l.id = id;
  l.append(...[...graph.stations.keys()].sort().map((s) => Object.assign(document.createElement("option"), { value: s })));
  return l;
}

export const week = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i); return d; }); // 오늘부터 7일
// 주소에 적힌 가는 날(#2026-12-30, 세팅판에서 암장까지 골랐으면 #2026-12-30,peakers-jongno). 없거나 지난 날이면 null
export const goDay = () => { const s = location.hash.slice(1).split(",")[0], d = /^\d{4}-\d\d-\d\d$/.test(s) ? new Date(`${s}T12:00`) : null; return d && d >= week[0] ? d : null; };
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function addCalendar(g, day, color) {
  const next = new Date(`${day}T12:00`), f = (s) => s.replaceAll("-", ""); next.setDate(next.getDate() + 1);
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//saebyeok//KO", "BEGIN:VEVENT", `UID:${f(day)}-${g.id}@saebyeok`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;VALUE=DATE:${f(day)}`, `DTEND;VALUE=DATE:${f(iso(next))}`, `SUMMARY:${g.name}${color ? ` 난이도 ${color}부터` : " 클라이밍"}`, `LOCATION:${(g.addr || g.name).replace(/,/g, "\\,")}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" })); a.download = "climbing.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
// 휴대폰의 공유 창을 열고, 없으면 복사한다. 창을 그냥 닫은 것은 실패가 아니다.
export async function share(b, text, url) {
  if (navigator.share) try { return await navigator.share({ text, url }); } catch (e) { if (e.name === "AbortError") return; }
  return copy(b, `${text}\n${url}`);
}
export async function copy(b, text) { const was = b.textContent; try { await navigator.clipboard.writeText(text); b.textContent = "복사했어요"; setTimeout(() => (b.textContent = was), 2000); } catch { prompt("길게 눌러 복사하세요", text); } }

// 다녀온 느낌으로 색을 옮긴다. host 안의 [data-felt] 단추를 쓴다.
export function feltBox(host, key, done) {
  const n = feltOf(key), name = grades.brands[key].name;
  host.innerHTML = `<div class="field"><b>${name} 색, 생각보다 어땠나요?</b>${chips([["1", "어려웠어요"], ["0", "맞았어요"], ["-1", "쉬웠어요"]], n ? String(Math.sign(n)) : "", "난이도 느낌")}</div><p class="note" aria-live="polite">${n ? `비교표보다 ${Math.abs(n)}단계 ${n > 0 ? "쉬운" : "어려운"} 색을 권하고 있어요. 되돌리려면 “맞았어요”를 누르세요.` : "누르면 이 기기에서 권하는 색을 한 단계씩 옮겨요."}</p>`;
  host.onclick = (e) => {
    const b = e.target.closest("[data-v]"); if (!b) return;
    const s = Number(b.dataset.v), f = store.get("felt", {}) ?? {};
    f[key] = s ? Math.max(-3, Math.min(3, feltOf(key) + s)) : 0; store.set("felt", f);
    feltBox(host, key, done); host.querySelector(`[data-v="${s}"]`).focus(); done();
  };
}
// 화면이 바뀐 것을 낭독기에 짧게 알린다. 목록을 통째로 읽게 두지 않으려고 제목 한 줄만 말한다. 화면을 처음 그릴 때(첫 부름)와 같은 말은 알리지 않는다.
let voice, told = null;
export function tell(text) {
  const t = String(text ?? "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim(), first = told === null;
  if (!voice) { voice = document.createElement("p"); voice.setAttribute("role", "status"); voice.style.cssText = "position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap"; document.body.append(voice); }
  if (!first && t !== told) voice.textContent = t;
  told = t;
}
export const byId = (id) => gyms.find((g) => g.id === id);
// 화면을 다시 그리면 누른 단추가 사라져 키보드의 자리가 화면 맨 처음으로 돌아간다. 다시 그리는 곳마다 따로 챙기지 않고 여기서 한 번에 되돌린다.
// 초점이 있던 것이 없어지거나 숨으면 새로 그려진 같은 단추로, 그것도 없으면 있던 자리의 바로 다음 단추로 옮긴다. 부른 쪽이 스스로 초점을 옮겼으면 건드리지 않는다.
const STOP = "a[href],button:not([disabled]),input,textarea,summary,[tabindex='0']", shown = (e) => e.isConnected && e.getClientRects().length > 0 && getComputedStyle(e).visibility === "visible";
const trail = []; // 초점이 있던 곳. 창 안이면 그 뒤에 창을 연 단추도 둔다
function sameAs(e) { // 다시 그린 뒤에도 같은 것을 찾을 수 있는 이름
  if (e.id) return `#${CSS.escape(e.id)}`;
  const at = [...e.attributes].filter((a) => a.name.startsWith("data-") || a.name === "href" || a.name === "name").map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join("");
  return at && e.tagName.toLowerCase() + at;
}
document.addEventListener("focusin", ({ target: e }) => {
  if (e === document.body || !e.matches(STOP)) return;
  const homes = []; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (p.id) homes.push(p);
  const modal = !!e.closest("dialog"), out = trail.find((x) => !x.modal);
  trail.splice(0, 12, { e, same: sameAs(e), homes, modal }, ...(modal && out ? [out] : []));
});
document.addEventListener("pointerdown", (e) => { if (!e.target.closest(STOP + ",label")) trail.length = 0; }); // 빈 곳을 눌러 스스로 초점을 뺀 것은 되돌리지 않는다
new MutationObserver(() => {
  const now = document.activeElement; if (!trail.length || (now && now !== document.body && shown(now)) || shown(trail[0].e)) return;
  for (const { e, same, homes, modal } of trail.splice(0)) {
    if (modal && !shown(e)) continue; // 닫힌 창 안의 것
    const home = homes.find((h) => h.isConnected), like = same ? [...(home ?? document).querySelectorAll(same)].find(shown) : null, all = [...document.querySelectorAll(STOP)].filter(shown);
    const to = shown(e) ? e : like ?? (home && (all.find((x) => home.contains(x)) ?? all.find((x) => home.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING))) ?? all[0];
    to?.focus({ preventScroll: true });
    return to?.scrollIntoView({ block: "nearest" }); // 다 보이면 움직이지 않고, 아래 메뉴에 가렸을 때만 조금 올린다
  }
}).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "open", "class", "disabled"] });
