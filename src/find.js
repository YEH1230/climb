import { $, graph, find, tell, me, onMe, openMe, minutes, startColor, wallOf, store } from "./ui.js";
import { gyms, wants, closed, dayAsk } from "./data.js";
import { nearby, byNews } from "./core.js";
import { esc, josa, dayBy, sorts, cite, linked, stop, fold, gymRow, dayText, dateText } from "./parts.js";
const box = $("#wants"), word = $("#word"), out = $("#found"), FEW = 8, up = location.pathname.replace(/\/$/, "").endsWith("/find") ? "../" : "../../";
const preset = [...box.querySelectorAll("[aria-pressed=true]")].map((b) => b.dataset.v), on = new Set();
const label = (k) => wants.find((w) => w.key === k).label;
const h1 = $("h1"), lead = $(".lead"), named = [h1.textContent, lead.textContent, document.title]; // 이 화면의 제목. 조건 화면(초보에게 추천한 암장)에서 그 조건을 빼면 제목도 바꾼다
let all = !!history.state?.all, sort = me.station && store.get("find-sort") !== "new" ? "near" : "many", wantNear = false;

function draw() {
  for (const b of box.children) b.setAttribute("aria-pressed", on.has(b.dataset.v));
  if (!me.station) sort = "many";
  [h1.textContent, lead.textContent, document.title] = preset.every((k) => on.has(k)) ? named : ["어떤 암장을 찾으세요?", "조건을 고르면 맞는 암장을 보여 드려요.", "서울 암장 찾기 | 새벽"];
  const min = minutes(), q = find(word.value), far = (r) => r.min ?? 999;
  const at = q.at, hub = at ? nearby(graph, gyms.filter(q.mine), at) : null; // 역 이름을 적으면 그 역에서 가까운 곳
  const shut = !q.empty && word.value.trim().length > 1 ? closed.filter(q.exact) : [];
  const list = gyms.filter((g) => q.empty || hub?.has(g.id) || q.hit(g)).map((g) => {
    const wall = wallOf(g), hit = [...on].filter((k) => (k === "fresh" ? wall && wall.n > 0 && wall.n <= 2 : g.why[k]));
    return { g, wall, hit, min: hub ? hub.get(g.id) ?? null : min(g), n: hit.reduce((s, k) => s + (g.why[k]?.n ?? 0), 0) };
  }).filter((r) => !on.size || r.hit.length).sort((a, b) => b.hit.length - a.hit.length || (sort === "near" || hub ? far(a) - far(b) : b.n - a.n || byNews(a.wall, b.wall)));
  const full = list.filter((r) => r.hit.length === on.size), use = full.length ? full : list;
  out.innerHTML = `<div class="head"><h2>${!use.length ? "맞는 암장이 없어요" : full.length ? (hub ? `${stop(at)}에서 가까운 암장` : `암장 ${use.length}곳`) : "조건에 모두 맞는 곳은 없어요"}</h2>${use.length && !hub ? sorts([["many", on.size ? "많이 말한 순" : "새 문제 순"], ["near", "가까운 순"]], sort) : ""}</div>${shut.map((c) => `<p><b>${c.name}</b>은 ${dateText(c.date)}에 문을 닫았다고 AI가 옮긴 안내에 나와요.</p>`).join("")}
${use.length ? `<p class="note">${dayBy(on.size || hub || sort === "near" ? "새 문제 날짜는" : "새 문제 날짜와 순서는", dayAsk)} </p>` : ""}${use.length && !full.length ? `<p>가장 많이 맞는 곳부터 보여 드려요.</p>` : ""}${use.length ? `<ul class="list">${(all ? use : use.slice(0, FEW)).map(row).join("")}</ul>` : `<p>${shut.length ? "가까운 역 이름을 적으면 다른 암장을 찾아 드려요." : word.value ? `“${esc(word.value.trim())}”${josa(word.value.trim(), "은", "는")} 서울 밖이거나 새벽이 모르는 곳이에요. 철자를 확인하거나 역 이름으로 찾아보세요.` : "조건을 하나 빼 보세요."}</p><button type="button" class="btn sub wide" id="reset">모두 지우고 다시 찾기</button>`}
${use.length > FEW ? `<button type="button" class="btn sub wide" id="all">${all ? "접기" : `${use.length - FEW}곳 더 보기`}</button>` : ""}
${on.size && use.length ? `<p class="note">AI 답변의 말이고, 시설을 직접 확인한 것은 아니에요.</p>` : ""}`;
  tell(out.querySelector("h2").textContent);
}
function row({ g, wall, hit, min }) {
  const said = hit.filter((k) => k !== "fresh");
  return gymRow(g, { up, wall, min, color: startColor(g.key), tags: hit.map((k) => (k === "fresh" ? `${wall.days ? `${dayText(wall.days)} ` : ""}새 문제` : label(k))),
    more: said.length ? said.map((k) => `<p class="tags">${said.length > 1 ? `<i>${label(k)}: </i>` : ""}${linked(g.why[k])}</p>`).join("") + fold("AI가 한 말 보기", said.map((k) => cite(g.why[k], label(k))).join("")) : "" });
}
box.onclick = (e) => {
  const b = e.target.closest("[data-v]"); if (!b) return;
  e.preventDefault(); const k = b.dataset.v; on.has(k) ? on.delete(k) : on.add(k); all = false; note(); draw();
};
// 고른 조건과 적은 말은 주소의 #에 둔다: #learn,wash&q=강남. 이 화면의 처음 조건과 같으면 적지 않고, 조건을 모두 뺐으면 any라고 적는다. 펼친 목록은 이 탭에만 기억한다.
function note() {
  const same = [...on].join() === preset.join(), q = word.value.trim(), h = (same ? "" : on.size ? [...on].join() : "any") + (q ? `&q=${encodeURIComponent(q)}` : "");
  history.replaceState({ all }, "", `${location.pathname}${h && `#${h}`}`);
}
function read() {
  const [keys, ...rest] = location.hash.slice(1).split("&"), q = rest.find((x) => x.startsWith("q=")); on.clear();
  for (const k of keys ? keys.split(",") : preset) if (wants.some((w) => w.key === k)) on.add(k);
  try { word.value = q ? decodeURIComponent(q.slice(2)) : ""; } catch { word.value = ""; }
}
addEventListener("hashchange", () => { read(); all = false; draw(); });
box.onkeydown = (e) => { if (e.key === " ") { e.preventDefault(); e.target.click(); } };
word.oninput = () => { all = false; note(); draw(); };
out.onclick = (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.id === "all") { all = !all; note(); draw(); return $("#all").focus(); }
  if (b.id === "reset") { on.clear(); word.value = ""; note(); draw(); return word.focus(); }
  if (b.dataset.v === "near" && !me.station) { wantNear = true; return openMe("출발역을 넣으면 가까운 곳부터 보여 드려요. 색은 나중에 골라도 돼요."); }
  sort = b.dataset.v; store.set("find-sort", sort === "near" ? "near" : "new"); draw(); out.querySelector(".sorts [aria-pressed=true]").focus();
};
addEventListener("pageshow", () => setTimeout(() => { const was = word.value; read(); if (word.value !== was) draw(); })); // 사파리는 뒤로 돌아오면 스크립트가 넣은 말을 나중에 지운다
read(); onMe(() => { if (wantNear && me.station) store.set("find-sort", (sort = "near")); wantNear = false; draw(); });
