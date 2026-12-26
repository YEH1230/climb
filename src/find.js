import { convert, wallAge, buildGraph, minutesFrom } from "./core.js";
import { el, tape, store, link, button, mapUrl, pickMine, pickStation, startColor } from "./ui.js";
const { grades, gyms, wants, picked, subway } = JSON.parse(document.getElementById("data").textContent), $ = (s) => document.getElementById(s);
const graph = buildGraph(subway), mine = $("mine"), from = $("from"), out = $("found"), DAY = "일월화수목금토", up = picked.length ? "../../" : "../";
const hash = location.hash.slice(1).split(",").filter((k) => wants.some((w) => w.key === k));
const on = new Set(hash.length ? hash : picked);
let all = false;
const today = new Date().getDay();
const daysOf = (g) => { const d = store.get("days", {})?.[g.id]; return d === undefined ? g.days : [d]; };

function draw() {
  for (const b of $("wants").children) { const yes = on.has(b.dataset.k); b.classList.toggle("on", yes); b.setAttribute("aria-pressed", yes); }
  const t = graph.stations.has(from.value) ? minutesFrom(graph, from.value) : null;
  const list = gyms.map((g) => {
    const age = wallAge(today, daysOf(g)), hit = [...on].filter((k) => (k === "fresh" ? age !== null && age <= 2 : g.why[k]));
    return { g, age, hit, min: t?.get(g.station) ?? null, n: hit.reduce((s, k) => s + (g.why[k]?.n ?? 0), 0) };
  }).filter((r) => !on.size || r.hit.length).sort((a, b) => b.hit.length - a.hit.length || (t ? (a.min ?? 999) - (b.min ?? 999) : b.n - a.n));
  const full = list.filter((r) => r.hit.length === on.size), use = full.length ? full : list, names = [...on].map((k) => wants.find((w) => w.key === k).label);
  const head = !on.size ? `서울 암장 ${use.length}곳` : full.length ? `${names.join(" + ")} ${full.length}곳` : "모두 맞는 곳은 없습니다";
  const kids = [el("h2", "", head), el("p", "note", `${on.size && !full.length ? "가장 많이 맞는 곳부터 보여 드립니다. " : ""}${t ? "가까운 순서입니다." : on.size ? "그렇게 말한 AI 답이 많은 순서이고, 시설의 등급은 아닙니다. 출발역을 적으면 가까운 순서로 바뀝니다." : "출발역을 적으면 가까운 순서로 바뀝니다."}`)];
  if (!use.length) kids.push(el("p", "", "맞는 암장이 없습니다. 조건을 하나 빼 보세요."));
  kids.push(el("ul", "rows", ...(all ? use : use.slice(0, 6)).map((r) => row(r))));
  if (use.length > 6) kids.push(button("btn line full", all ? "6곳만 보기" : `${use.length - 6}곳 더 보기`, () => { all = !all; draw(); }));
  out.replaceChildren(...kids);
}
function row({ g, age, hit, min }) {
  const color = startColor(convert, grades, mine.value, g.key);
  const why = hit.map((k) => {
    const w = wants.find((x) => x.key === k), f = g.why[k];
    if (k === "fresh") return el("li", "", el("b", "", w.label), ` ${daysOf(g).map((d) => DAY[d]).join("·")}요일 세팅이라 ${age ? `${age === 1 ? "하루" : `${age}일`} 된 벽입니다.` : "오늘 새 문제가 나옵니다."} `, ...(g.src && daysOf(g) === g.days ? [link(g.src.href, g.src.by), el("small", "", ` ${g.src.week}`)] : []));
    return el("li", "", el("b", "", `${w.label}, 답 ${f.n}편`), el("q", "", f.quote), el("small", "", `${f.ai}, `, link(f.href, `“${f.q}”`), ` ${f.week}`));
  });
  return el("li", "place", el("h3", "", link(`${up}gym/${g.id}/`, g.name)), el("p", "meta", `${g.station}역${min === null ? "" : (min ? ` · 지하철 ${min}분` : " · 출발역 근처")}${g.pass ? ` · 일일권 ${g.pass}` : ""}`), el("p", "", ...(color ? [tape(color), "부터 풀기"] : ["색 자료 부족"])),
    ...(why.length ? [el("ul", "why", ...why)] : []), el("div", "acts", link(`${up}gym/${g.id}/`, "암장 정보", "btn"), link(mapUrl(g.name), "길 찾기", "btn line")));
}
$("wants").addEventListener("click", (e) => {
  const b = e.target.closest("[data-k]"); if (!b) return;
  e.preventDefault(); const k = b.dataset.k; on.has(k) ? on.delete(k) : on.add(k); all = false;
  history.replaceState(null, "", `${location.pathname}#${[...on]}`); draw();
});
pickMine(mine);
mine.addEventListener("change", draw);
pickStation(from, $("st"), $("from-err"), graph, draw);
draw();
