import { convert, wallAge, buildGraph, minutesFrom } from "./core.js";
import { el, tape, store, link, button, mapUrl, pickMine, pickStation, startColor } from "./ui.js";
const { grades, plan, subway } = JSON.parse(document.getElementById("data").textContent), $ = (s) => document.getElementById(s);
const DAY = "일월화수목금토", graph = buildGraph(subway), wide = matchMedia("(min-width:980px)");
const mine = $("mine"), from = $("from"), board = $("board"), side = $("pick");
const today = new Date(); today.setHours(12, 0, 0, 0);
const dates = [...Array(7)].map((_, i) => { const d = new Date(today); d.setDate(d.getDate() + i); return d; });
let at = 0, open = null, all = false;

const daysOf = (g) => { const d = store.get("days", {})?.[g.id]; return d === undefined ? g.days : [d]; };
const checked = (g) => store.get("days", {})?.[g.id] !== undefined;
const ago = (n) => (n === 0 ? "새 벽" : n === 1 ? "하루 된 벽" : `${n}일 된 벽`);
const name = (i) => (i === 0 ? "오늘" : i === 1 ? "내일" : `${DAY[dates[i].getDay()]}요일`);
const hold = (color, n, cls = "") => { const i = el("i", `h ${cls}`); if (color) i.dataset.c = color; i.style.setProperty("--age", n); i.setAttribute("aria-hidden", "true"); return i; };

function rows() {
  const t = graph.stations.has(from.value) ? minutesFrom(graph, from.value) : null, wd = dates[at].getDay();
  return plan.map((g) => ({ g, age: wallAge(wd, daysOf(g)), min: t?.get(g.station) ?? null, color: startColor(convert, grades, mine.value, g.key) }))
    .sort((a, b) => a.age - b.age || (a.min ?? 0) - (b.min ?? 0) || b.g.answers - a.g.answers);
}
function draw() {
  const list = rows(), shown = all ? list : list.slice(0, 7);
  if (wide.matches && !list.some((r) => r.g.id === open)) open = list[0]?.g.id;
  const days = el("div", "days");
  dates.forEach((d, i) => {
    const b = button(i === at ? "on" : "", "", () => { at = i; open = null; draw(); board.querySelector(".days .on").focus({ preventScroll: true }); });
    b.append(el("span", "", i ? DAY[d.getDay()] : "오늘"), el("small", "", String(d.getDate())));
    b.setAttribute("aria-pressed", i === at); b.setAttribute("aria-label", `${d.getMonth() + 1}월 ${d.getDate()}일 ${DAY[d.getDay()]}요일`); days.append(b);
  });
  const ul = el("ul", "rows", ...shown.map((r) => {
    const on = r.g.id === open, b = button("row", "", () => {
      open = on && !wide.matches ? null : r.g.id; draw();
      const n = board.querySelector(`[data-id="${r.g.id}"]`); n.focus({ preventScroll: true }); if (open && !wide.matches) n.scrollIntoView({ block: "start", behavior: "smooth" });
    });
    b.dataset.id = r.g.id; b.setAttribute("aria-expanded", on);
    b.append(hold(r.color, r.age), el("span", "what", el("b", "", r.g.name), el("span", "", `${r.g.station}역${r.min === null ? "" : (r.min ? ` · 지하철 ${r.min}분` : " · 출발역 근처")}`), el("span", "", ...(r.color ? [tape(r.color), "부터"] : ["색 자료 부족"]))),
      el("span", `fresh${r.age === 0 ? " new" : ""}`, ago(r.age)), el("span", "more", on && !wide.matches ? "접기" : "자세히"));
    return el("li", on ? "on" : "", b, ...(on && !wide.matches ? [el("div", "detail", ...detail(r))] : []));
  }));
  const more = list.length > 7 ? [button("btn line full", all ? "7곳만 보기" : `${list.length - 7}곳 더 보기`, () => { all = !all; draw(); })] : [];
  board.replaceChildren(days, el("h2", "", `${name(at)} 벽이 새것인 순서`), ...(list.length ? [ul] : [el("p", "", "세팅 요일을 아는 암장이 아직 없습니다. 암장 목록에서 골라 직접 적을 수 있습니다.")]), ...more);
  const r = list.find((x) => x.g.id === open);
  side.replaceChildren(...(wide.matches && r ? [el("h2", "", r.g.name), ...detail(r)] : []));
}
function detail({ g, age, color }) {
  const days = daysOf(g), out = [el("p", "big", age ? `${age === 1 ? "하루" : `${age}일`} 전에 나온 문제입니다. ` : `${name(at)}${at > 1 ? "에" : ""} 새 문제가 나옵니다. `, ...(color ? [tape(color), "부터 붙어 보세요."] : ["색 자료는 아직 부족합니다."]))];
  const week = el("div", "week"); week.setAttribute("aria-label", `매주 ${days.map((d) => DAY[d]).join(", ")}요일에 새 문제`); week.setAttribute("role", "img");
  dates.forEach((d, i) => { const n = wallAge(d.getDay(), days); week.append(el("span", i === at ? "on" : "", el("small", "", i ? DAY[d.getDay()] : "오늘"), hold(color, n, n ? "" : "new"))); });
  out.push(week, el("p", "note", "테두리 있는 날이 새 문제 나오는 날입니다. 하얀 초크가 많을수록 오래된 벽입니다."));
  if (g.feel) out.push(el("p", "", g.feel.v < 0 ? `AI 답 ${g.feel.n}편이 이 지점은 비교적 쉽다고 했습니다. 한 단계 위도 노려 볼 만합니다. ` : `AI 답 ${g.feel.n}편이 이 지점은 맵다고 했습니다. 한 단계 아래로 몸을 풀고 시작하세요. `, link(g.feel.href, "GenRank.com에서 보기")));
  if (checked(g)) out.push(el("p", "note", `내가 확인한 ${DAY[days[0]]}요일로 셌습니다.`));
  else out.push(el("blockquote", "", el("p", "", `“${g.quote}”`), el("footer", "", `${g.ai}, `, ...(g.q ? [link(g.href, `“${g.q}”`), ` ${g.week}`] : [link(g.href, "안내 보기")]))),
    el("p", "note", `${g.answers ? `같은 요일을 말한 답 ${g.answers}편. ` : ""}${g.whole ? "지점이 아니라 브랜드 전체를 두고 한 말입니다. " : ""}${g.older ? `${g.older} ` : ""}`));
  out.push(el("div", "acts", link(mapUrl(g.name), "길 찾기", "btn"), link(g.notice[1], g.notice[0], "btn line"), button("btn line", "달력에 넣기", () => ics(g, dates[at], color)), link(`./gym/${g.id}/`, "암장 정보", "btn line")));
  const sel = el("select", "", el("option", "", "AI 말대로 두기"), ...[1, 2, 3, 4, 5, 6, 0].map((d) => Object.assign(el("option", "", `${DAY[d]}요일이었다`), { value: d })));
  sel.options[0].value = ""; sel.value = checked(g) ? days[0] : "";
  sel.onchange = () => { const d = store.get("days", {}) ?? {}; if (sel.value === "") delete d[g.id]; else d[g.id] = Number(sel.value); store.set("days", d); draw(); };
  out.push(el("label", "fix", "가 보니 요일이 다른가요?", sel));
  return out;
}
function ics(g, d, color) {
  const f = (x) => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, "0")}${String(x.getDate()).padStart(2, "0")}`, n = new Date(d); n.setDate(n.getDate() + 1);
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//saebyeok//KO", "BEGIN:VEVENT", `UID:${f(d)}-${g.id}@saebyeok`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;VALUE=DATE:${f(d)}`, `DTEND;VALUE=DATE:${f(n)}`, `SUMMARY:${g.name}${color ? ` ${color}부터` : ""}`, `LOCATION:${g.name}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = el("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" })); a.download = "climbing.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
pickMine(mine);
mine.addEventListener("change", draw);
pickStation(from, $("st"), $("from-err"), graph, draw);
wide.addEventListener("change", draw);
draw();
