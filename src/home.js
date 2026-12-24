import { convert, wallAge, buildGraph, minutesFrom } from "./core.js";
import { el, tape, josa, store, shiftOf, pickMine } from "./ui.js";
const { grades, plan, subway } = JSON.parse(document.getElementById("data").textContent), $ = (s) => document.getElementById(s);
const DAY = "일월화수목금토", graph = buildGraph(subway);
const mine = $("mine"), from = $("from"), board = $("board"), pick = $("pick");
const today = new Date(); today.setHours(12, 0, 0, 0);
const dates = [...Array(7)].map((_, i) => { const d = new Date(today); d.setDate(d.getDate() + i); return d; });
let at = 0, open = null, all = false;
$("st").append(...[...graph.stations.keys()].sort().map((s) => Object.assign(el("option"), { value: s })));
pickMine(mine); from.value = store.get("from", "") || "";

const daysOf = (g) => { const d = store.get("days", {})?.[g.id]; return d === undefined ? g.days : [d]; };
const checked = (g) => store.get("days", {})?.[g.id] !== undefined;
function start(g) {
  const [b, c] = mine.value.split(":");
  if (!grades.brands[g.key].colors.length) return null;
  const r = b === g.key ? { match: c } : convert(grades, b, c, g.key, shiftOf(g.key) - shiftOf(b));
  return r.match ?? r.start ?? grades.brands[g.key].colors[0][0];
}
const when = (n, future) => n === 0 ? (future ? "이날 새 문제가 나옵니다" : "오늘 새 문제가 나옵니다") : `${n === 1 ? "하루" : `${n}일`} 전에 나온 문제입니다`;
const name = (i) => (i === 0 ? "오늘" : i === 1 ? "내일" : `${DAY[dates[i].getDay()]}요일`);
const link = (href, text) => Object.assign(el("a", "", text), { href, target: "_blank", rel: "noopener" });

function rows() {
  const t = graph.stations.has(from.value) ? minutesFrom(graph, from.value) : null, wd = dates[at].getDay();
  return plan.filter((g) => daysOf(g)).map((g) => ({ g, age: wallAge(wd, daysOf(g)), min: t?.get(g.station) ?? null, color: start(g) }))
    .sort((a, b) => a.age - b.age || (a.min ?? 0) - (b.min ?? 0) || b.g.answers - a.g.answers);
}
function draw() {
  const list = rows();
  if (!list.some((r) => r.g.id === open)) open = list[0]?.g.id;
  const head = el("div", "days");
  dates.forEach((d, i) => { const b = el("button", i === at ? "on" : "", el("span", "", i ? DAY[d.getDay()] : "오늘"), el("small", "", String(d.getDate()))); b.type = "button"; b.setAttribute("aria-pressed", i === at); b.setAttribute("aria-label", `${d.getMonth() + 1}월 ${d.getDate()}일 ${DAY[d.getDay()]}요일`); b.onclick = () => { at = i; open = null; draw(); }; head.append(b); });
  board.style.setProperty("--at", at);
  board.replaceChildren(head, ...(all ? list : list.slice(0, 7)).map((r) => {
    const b = el("button", `lane${r.g.id === open ? " on" : ""}`); b.type = "button"; b.setAttribute("aria-pressed", r.g.id === open);
    b.append(el("span", "who", el("b", "", r.g.name), el("small", "", `${r.min === null ? "" : `${r.min}분 · `}${r.age === 0 ? "새 벽" : r.age === 1 ? "하루 전" : `${r.age}일 전`}`)));
    const h = el("span", "holds"); h.setAttribute("aria-hidden", "true");
    dates.forEach((d) => { const n = wallAge(d.getDay(), daysOf(r.g)), i = el("i", n === 0 ? "new" : ""); if (r.color) i.dataset.c = r.color; i.style.setProperty("--age", n); h.append(i); });
    b.append(h); b.onclick = () => { open = r.g.id; draw(); pick.scrollIntoView({ block: "nearest", behavior: "smooth" }); };
    return b;
  }));
  if (list.length > 7) { const m = el("button", "link", all ? "접기" : `${list.length - 7}곳 더 보기`); m.type = "button"; m.onclick = () => { all = !all; draw(); }; board.append(m); }
  show(list.find((r) => r.g.id === open));
}
function show(r) {
  $("now").replaceChildren(...(r ? [`${name(at)}${josa(name(at), "은", "는")} `, el("b", "", r.g.name), r.age ? `, ${r.age === 1 ? "하루" : `${r.age}일`} 전 벽. ` : ", 새 벽. ", ...(r.color ? [tape(r.color), "부터"] : [])] : []));
  if (!r) return pick.replaceChildren(el("p", "", "세팅 요일을 아는 암장이 아직 없습니다. 아래에서 암장을 골라 직접 적을 수 있습니다."));
  const { g } = r, out = [el("h2", "", `${name(at)}${josa(name(at), "은", "는")} ${g.name}`), el("p", "big", `${when(r.age, at > 0)}. `, ...(r.color ? [tape(r.color), "부터 붙어 보세요."] : ["색 자료는 아직 부족합니다."]))];
  if (g.feel) out.push(el("p", "", g.feel.v < 0 ? `AI 답 ${g.feel.n}편이 이 지점은 비교적 쉽다고 했습니다. 한 단계 위도 노려 볼 만합니다. ` : `AI 답 ${g.feel.n}편이 이 지점은 맵다고 했습니다. 한 단계 아래로 몸을 풀고 시작하세요. `, link(g.feel.href, "GenRank.com에서 보기")));
  if (checked(g)) out.push(el("p", "note", `내가 확인한 ${DAY[daysOf(g)[0]]}요일로 셌습니다.`));
  else out.push(el("blockquote", "", el("p", "", `“${g.quote}”`), el("footer", "", `${g.ai}, `, ...(g.q ? [link(g.href, `“${g.q}”`), ` ${g.week}`] : [link(g.href, "안내 보기")]))),
    el("p", "note", `${g.answers ? `같은 요일을 말한 답 ${g.answers}편. ` : ""}${g.whole ? "지점이 아니라 브랜드 전체를 두고 한 말입니다. " : ""}${g.older ? `${g.older} ` : ""}`));
  const cal = el("button", "link", "달력에 넣기"); cal.type = "button"; cal.onclick = () => ics(g, dates[at], r.color);
  out.push(el("p", "acts", link(g.notice[1], g.notice[0]), link(`https://map.naver.com/p/search/${encodeURIComponent(g.name)}`, "지도"), cal, Object.assign(el("a", "", "크루와 가기"), { href: "./crew/" })));
  const sel = el("select", ""); sel.setAttribute("aria-label", "가 보니 세팅 요일은");
  sel.append(el("option", "", "AI 말대로 두기"), ...[1, 2, 3, 4, 5, 6, 0].map((d) => Object.assign(el("option", "", `${DAY[d]}요일이었다`), { value: d })));
  sel.options[0].value = ""; sel.value = checked(g) ? daysOf(g)[0] : "";
  sel.onchange = () => { const d = store.get("days", {}) ?? {}; if (sel.value === "") delete d[g.id]; else d[g.id] = Number(sel.value); store.set("days", d); draw(); };
  out.push(el("label", "fix", "가 보니 세팅 요일은", sel));
  pick.replaceChildren(...out);
}
function ics(g, d, color) {
  const f = (x) => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, "0")}${String(x.getDate()).padStart(2, "0")}`, n = new Date(d); n.setDate(n.getDate() + 1);
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//saebyeok//KO", "BEGIN:VEVENT", `UID:${f(d)}-${g.id}@saebyeok`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;VALUE=DATE:${f(d)}`, `DTEND;VALUE=DATE:${f(n)}`, `SUMMARY:${g.name}${color ? ` ${color}부터` : ""}`, `LOCATION:${g.name}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = el("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" })); a.download = "climbing.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
mine.addEventListener("change", draw);
from.addEventListener("change", () => { from.value = from.value.trim().replace(/(?<!서울)역$/, ""); $("from-err").textContent = from.value && !graph.stations.has(from.value) ? "노선도에 없는 역입니다. 목록에서 골라 주세요." : ""; store.set("from", from.value); draw(); });
draw();
