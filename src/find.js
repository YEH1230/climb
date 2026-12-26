import { $, me, onMe, openMe, minutes, startColor, wallOf, store } from "./ui.js";
import { gyms, wants } from "./data.js";
import { norm } from "./core.js";
import { sorts, cite, fold, gymRow, dayText } from "./parts.js";
const box = $("#wants"), word = $("#word"), out = $("#found"), FEW = 8, up = location.pathname.replace(/\/$/, "").endsWith("/find") ? "../" : "../../";
const hash = location.hash.slice(1).split(",").filter((k) => wants.some((w) => w.key === k));
const on = new Set(hash.length ? hash : [...box.querySelectorAll("[aria-pressed=true]")].map((b) => b.dataset.v));
const label = (k) => wants.find((w) => w.key === k).label;
let all = false, sort = me.station && store.get("sort") !== "new" ? "near" : "many", wantNear = false;

function draw() {
  for (const b of box.children) b.setAttribute("aria-pressed", on.has(b.dataset.v));
  if (!me.station) sort = "many";
  const min = minutes(), typed = word.value.trim().replace(/역$/, ""), q = norm(typed) || typed, far = (r) => r.min ?? 999;
  const list = gyms.filter((g) => !q || norm(`${g.name}${g.aka ?? ""}`).includes(q) || norm(g.station).includes(q) || norm(g.addr).includes(q)).map((g) => {
    const wall = wallOf(g), hit = [...on].filter((k) => (k === "fresh" ? wall && wall.n <= 2 : g.why[k]));
    return { g, wall, hit, min: min(g), n: hit.reduce((s, k) => s + (g.why[k]?.n ?? 0), 0) };
  }).filter((r) => !on.size || r.hit.length).sort((a, b) => b.hit.length - a.hit.length || (sort === "near" ? far(a) - far(b) : b.n - a.n || (a.wall?.n ?? 99) - (b.wall?.n ?? 99)));
  const full = list.filter((r) => r.hit.length === on.size), use = full.length ? full : list;
  out.innerHTML = `<div class="head"><h2>${!use.length ? "맞는 암장이 없어요" : full.length ? `암장 ${use.length}곳` : "조건에 모두 맞는 곳은 없어요"}</h2>${use.length ? sorts([["many", on.size ? "많이 말한 순" : "새 문제 순"], ["near", "가까운 순"]], sort) : ""}</div>
${use.length && !full.length ? `<p>가장 많이 맞는 곳부터 보여 드려요.</p>` : ""}${use.length ? `<ul class="list">${(all ? use : use.slice(0, FEW)).map(row).join("")}</ul>` : `<p>${word.value ? "철자를 확인하거나 역 이름으로 찾아보세요." : "조건을 하나 빼 보세요."}</p><button type="button" class="btn sub wide" id="reset">모두 지우고 다시 찾기</button>`}
${use.length > FEW ? `<button type="button" class="btn sub wide" id="all">${all ? "접기" : `${use.length - FEW}곳 더 보기`}</button>` : ""}
${on.size && use.length ? `<p class="note">AI 답변이 그렇게 말했다는 뜻이고, 시설을 직접 확인한 것은 아니에요.</p>` : ""}`;
}
function row({ g, wall, hit, min }) {
  const said = hit.filter((k) => k !== "fresh");
  return gymRow(g, { up, wall, min, color: startColor(g.key), tags: hit.map((k) => (k === "fresh" ? `${wall.days ? `${dayText(wall.days)} ` : ""}새 문제` : `${label(k)}, AI 답변 ${g.why[k].n}개`)),
    more: said.length ? fold("AI가 한 말 보기", said.map((k) => cite(g.why[k], label(k))).join("")) : "" });
}
box.onclick = (e) => {
  const b = e.target.closest("[data-v]"); if (!b) return;
  e.preventDefault(); const k = b.dataset.v; on.has(k) ? on.delete(k) : on.add(k); all = false; note(); draw();
};
const note = () => history.replaceState(null, "", `${location.pathname}${on.size ? `#${[...on]}` : ""}`);
box.onkeydown = (e) => { if (e.key === " ") { e.preventDefault(); e.target.click(); } };
word.oninput = () => { all = false; draw(); };
out.onclick = (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.id === "all") { all = !all; draw(); return $("#all").focus(); }
  if (b.id === "reset") { on.clear(); word.value = ""; note(); draw(); return word.focus(); }
  if (b.dataset.v === "near" && !me.station) { wantNear = true; return openMe(); }
  sort = b.dataset.v; store.set("sort", sort === "near" ? "near" : "new"); draw(); out.querySelector(".sorts [aria-pressed=true]").focus();
};
onMe(() => { if (wantNear && me.station) store.set("sort", (sort = "near")); wantNear = false; draw(); });
