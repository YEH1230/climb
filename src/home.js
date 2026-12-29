import { $, tell, me, onMe, openMe, minutes, startColor, wallOf, visits, sinceOf, sinceText, checked, check, score, store, week as dates, goDay, iso } from "./ui.js";
import { gyms, grades } from "./data.js";
import { colorNames, byNews, byPick, daysBetween, settingDay, turnDay } from "./core.js";
import { DAY, ago, basis, canAsk, dayButton, josa, link, sorts, gymRow, scene, tape, weekBoard } from "./parts.js";
import { wall as turnOn } from "./wall.js";
const board = $("#board"), daysBox = $("#days"), FEW = 6;
let at = Math.max(0, dates.findIndex((d) => iso(d) === iso(goDay() ?? dates[0]))), on = location.hash.split(",")[1] ?? "", rows = [], all = !!history.state?.all, sort = store.get("sort") === "near" ? "near" : "pick", want = "", cut = null; // on: 세팅판에서 고른 암장, cut: 방금 "달랐어요"를 눌러 뺀 암장
const name = (i) => (i === 0 ? "오늘" : i === 1 ? "내일" : `${DAY[dates[i].getDay()]}요일`), by = () => (me.station ? sort : "new");

// 고른 날에 맞춰 줄을 세운다. 칸을 누를 때는 부르지 않는다. 누른 줄이 다른 데로 가면 안 된다.
const order = () => { rows = rank(at); };
function rank(at) {
  const min = minutes(), far = (r) => r.min ?? 999;
  return gyms.map((g) => ({ g, wall: wallOf(g, dates[at]), min: min(g), every: g.every?.v, since: sinceOf(g, dates[at]) }))
    .sort((a, b) => (by() === "pick" ? byPick(a, b) : by() === "near" ? far(a) - far(b) : byNews(a.wall, b.wall) || far(a) - far(b)) || (b.g.plan?.answers ?? 0) - (a.g.plan?.answers ?? 0));
}
function draw() {
  daysBox.innerHTML = dates.map((d, i) => dayButton(d, i, at)).join("");
  const list = rows.filter((r, i) => r.wall || (by() !== "new" && i < 3)).map((r) => ({ ...r, color: startColor(r.g.key), week: dates.map((d) => wallOf(r.g, d)) })), rest = rows.filter((r) => !list.some((x) => x.g === r.g)); // 요일을 모르는 곳은 세 손가락에 들 때만 판에 올린다
  const top = list.find((r) => r.g.id === on) ?? list[0], wall = top.week[at];
  $("#scene").innerHTML = scene(top.g, { art: false, color: top.color, wall, when: name(at), on: at ? iso(dates[at]) : "", instead: top.g.id === on && settingDay(wall) && rows.map((r) => ({ ...r, wall: r.g === top.g ? null : wallOf(r.g, dates[at]) })).find((r) => r.wall && !settingDay(r.wall)), ask: canAsk(top.g, wall, !at) ? checked(top.g, turnDay(top.g.days, dates[0])) : null });
  shown = { ...top, wall }; drawSaid(); tell(`${name(at)} ${top.g.name}${wall ? (settingDay(wall) ? ", 세팅하는 날" : `, ${wall.n}일 된 문제`) : ""}`);
  const why = by() === "pick" && top === list[0] && reason(rows);
  $("#sorts").innerHTML = sorts([["pick", "추천 순"], ["near", "가까운 순"]], sort === "near" && me.station ? "near" : "pick");
  $("#why").innerHTML = why || ""; $("#why").hidden = !why;
  const grid = $("#week"); grid.innerHTML = weekBoard(list, { days: dates, at, on: top.g.id, to: at ? `#${iso(dates[at])}` : "" }); grid.classList.toggle("all", all);
  $("#all").hidden = list.length <= FEW; $("#all").textContent = all ? "접기" : `${list.length - FEW}곳 더 보기`;
  const near = rest.filter((r) => r.min != null).sort((a, b) => a.min - b.min).slice(0, 3);
  $("#rest").innerHTML = rest.length ? `나머지 ${rest.length}곳은 세팅 요일을 몰라요. ${near.length ? `가까운 곳은 ${near.map((r) => link(`./gym/${r.g.id}/`, r.g.name)).join(", ")}이에요.` : link("./gyms/", "모두 보기")}` : "";
}
let shown;
const dayName = (s) => { const d = new Date(`${s}T12:00`); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${DAY[d.getDay()]}요일`; };
// 벽 위의 한 줄: 방금 뺀 암장을 되돌리는 단추, 아니면 내가 확인한 기록과 다음에 확인할 날. 기록이 없으면 보이지 않는다.
function drawSaid() {
  const box = $("#said"), { n, ok, next } = score(), to = next && link(`./gym/${next.g.id}/#${next.day}`, `${dayName(next.day)}, ${next.g.name}`);
  box.hidden = !cut && !n;
  box.innerHTML = cut ? `<p><b>${cut.g.name}</b>의 요일을 빼고 다시 계산했어요.</p><button type="button" class="btn sub" data-check="0">되돌리기</button>`
    : n ? `<p><b>내가 확인한 AI의 말 ${n}번 중 ${ok}번 맞음</b> (이 기기의 기록)${to ? `<br>다음에 확인할 날: ${to}` : ""}</p>` : "";
}
function answer(e) {
  const b = e.target.closest("[data-check]"); if (!b) return;
  const v = Number(b.dataset.check), undo = !v && cut, x = undo || { g: shown.g, day: turnDay(shown.g.days, dates[0]) }; // AI의 말대로라면 새 문제가 나온 날
  check(x.g, v, x.day); cut = v < 0 ? x : null; if (v < 0) on = ""; order(); draw(); drawLog(); hero();
  (cut ? $("#said") : $("#scene")).querySelector("[data-check]")?.focus({ preventScroll: true });
}
$("#said").onclick = $("#scene").onclick = answer;
// 맨 위에 둔 까닭을 가장 가까운 곳, 가장 새 문제인 곳과 견주어 말한다. 맨 위가 세팅하는 곳이거나 요일을 모르는 곳이면(아는 곳이 없을 때뿐이다) 말하지 않는다.
function reason([top, ...rest]) {
  if (!top.wall || settingDay(top.wall) || top.min == null) return "";
  const there = rest.filter((r) => r.min != null), near = there.sort((a, b) => a.min - b.min)[0], fresh = there.filter((r) => r.wall && !settingDay(r.wall)).sort((a, b) => a.wall.n - b.wall.n || a.min - b.min)[0], un = (g) => `${g.name}${josa(g.name, "은", "는")}`;
  if (near && near.min < top.min) return settingDay(near.wall) ? `가장 가까운 ${un(near.g)} ${name(at)} 세팅하는 날이라 뒤로 뒀어요.` : !near.wall ? `가장 가까운 ${un(near.g)} 새 문제 나오는 날을 몰라 뒤로 뒀어요.` : near.wall.n > top.wall.n ? `${un(top.g)} 가장 가까운 ${near.g.name}보다 ${top.min - near.min}분 멀지만 문제가 ${near.wall.n - top.wall.n}일 더 새로워요.` : "";
  if (fresh && fresh.wall.n < top.wall.n && fresh.min - top.min >= 5) return `${un(top.g)} 문제가 가장 새로운 ${fresh.g.name}보다 ${fresh.min - top.min}분 가까워요.`;
  return "";
}
// 맨 위의 벽. 언제나 오늘 갈 암장에서 내가 켤 색과, 그 암장의 가까운 색 셋을 표시로 붙인다. 색 자료가 없는 암장은 건너뛴다.
let names = [], mine = "", lit = -1, today = null;
const tagAt = (n) => [mine, ...[1, -1, -2, 2, -3, 3].map((d) => names[names.indexOf(mine) + d]).filter(Boolean).slice(0, 3)][n]; // names는 어려운 색부터다
const harder = (n) => names.indexOf(mine) - names.indexOf(tagAt(n));
const turn = turnOn($("#turn"), { say: tell, note: (n) => { const d = harder(n); return `${tagAt(n)} 표시, ${!d ? "오늘 처음 풀 문제예요" : `${mine}보다 ${d < 0 ? "쉬워요" : d > 1 ? "많이 어려워요" : "어려워요"}`}`; }, changed: (n) => { lit = n; aim(); } });
const aim = () => { if (today) $("#try").href = `./photo/#${today.g.id},${tagAt(Math.max(0, lit))}`; };
function hero() {
  today = rank(0).find((r) => startColor(r.g.key)); mine = startColor(today.g.key); names = colorNames(grades.brands[today.g.key]);
  const { g, wall, min } = today, n = wall?.n;
  $("#pick").innerHTML = `오늘은 <b>${g.name}</b>, ${tape(mine)}표시부터`;
  $("#when").innerHTML = `<span>${n == null ? "새 문제가 나온 날은 몰라요." : n ? `${ago(n)}에 새 문제가 나왔을 거예요.` : "오늘 세팅하는 날이래요."}</span> <span>${me.first ? "처음인 사람" : `${grades.brands[me.brand].name} ${me.color}`} ${min == null ? "기준이에요." : min ? `기준, 지하철로 ${min}분이에요.` : "기준, 출발역 근처예요."}</span>`;
  const src = !wall?.mine && n != null && g.plan?.said?.href, by = n != null && basis(g, wall.mine).replace(/, 최근.*/, ""), next = rank(1).find((r) => startColor(r.g.key));
  $("#when").insertAdjacentHTML("beforeend", `${by ? `<br><span>근거: ${src ? link(src, by) : by}</span>` : ""}<br><span>내일${next.g === g ? "도" : "은"} <a href="#${iso(dates[1])}" data-next>${next.g.name}, ${startColor(next.g.key)} 표시부터</a></span>`);
  turn.set([0, 1, 2, 3].map(tagAt)); aim();
}
$("#when").onclick = (e) => { if (!e.target.closest("[data-next]")) return; e.preventDefault(); goTo(1); $("#answer").scrollIntoView({ block: "start" }); $("#scene h2").tabIndex = -1; $("#scene h2").focus({ preventScroll: true }); };
// 81개 중 15개를 누르면 그 답변대로 오르다 떨어지는 장면을 받아 와 벽 자리에 보여 준다. 받지 못하면 링크 그대로 근거 화면으로 간다.
const slip = $("#slip");
if (slip?.dataset.slip) slip.onclick = async (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (!$("#fall").hidden) return;
  try { const { fall } = await import("./fall.js"); $(".hero").scrollIntoView({ block: "nearest" }); await fall($("#fall"), JSON.parse(slip.dataset.slip)); } catch { return void (location.href = slip.href); }
  $("#try").focus({ preventScroll: true }); turn.climb();
};
// 다녀온 암장: 그 뒤로 새 문제가 많이 나온 곳부터
function drawLog() {
  const seen = new Set(), last = visits().filter((v) => !seen.has(v.g) && seen.add(v.g)).map((v) => { const g = gyms.find((x) => x.id === v.g); return { v, g, since: sinceOf(g), gone: daysBetween(v.d, new Date()) }; }).sort((a, b) => (b.since?.n ?? -1) - (a.since?.n ?? -1) || b.gone - a.gone);
  const box = $("#log"), min = minutes(); box.hidden = !last.length;
  box.innerHTML = `<h2>다녀온 암장</h2><ul class="list">${last.slice(0, 5).map(({ v, g, since, gone }) => gymRow(g, { color: startColor(g.key), wall: wallOf(g), min: min(g), tags: [`${gone ? `${gone}일 전` : "오늘"} 다녀옴${v.c ? `, ${v.c}까지` : ""}`, sinceText(since)].filter(Boolean) })).join("")}</ul>`;
}
const keep = () => history.replaceState({ all }, "", at || on ? `#${iso(dates[at])}${on ? `,${on}` : ""}` : location.pathname);
function goTo(day, gym = "") { at = day; on = gym; cut = null; if (!gym) order(); keep(); draw(); }
daysBox.onclick = (e) => { const b = e.target.closest("[data-day]"); if (!b) return; goTo(Number(b.dataset.day)); daysBox.querySelector("[aria-pressed=true]").focus(); };
const wide = () => !$("#days").offsetParent; // 답과 세팅판이 나란히 있는지. 폭이 아니라 그려진 모양으로 안다
$("#week").onclick = (e) => {
  const day = e.target.closest("[data-day]"), cell = e.target.closest("[data-gym]");
  if (day) { goTo(Number(day.dataset.day)); $("#week [aria-pressed=true]").focus({ preventScroll: true }); }
  if (cell) { goTo(Number(cell.dataset.at), cell.dataset.gym); $("#week [aria-selected] button").focus({ preventScroll: true }); if (!wide()) $("#answer").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }
};
// 판에는 탭으로 한 번 들어가고, 안에서는 화살표로 다닌다
$("#week").onkeydown = (e) => {
  const c = e.target.closest(".cell"), d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0], Home: [0, -7], End: [0, 7] }[e.key]; if (!c || !d) return;
  e.preventDefault(); const lines = [...$("#week").querySelectorAll(".board-row")].filter((r) => r.offsetParent), y = lines.indexOf(c.closest(".board-row")) + d[0], x = Math.min(6, Math.max(0, Number(c.dataset.at) + d[1])), to = lines[y]?.querySelectorAll(".cell")[x]; if (!to) return;
  c.tabIndex = -1; to.tabIndex = 0; to.focus();
};
$("#all").onclick = () => { all = !all; keep(); draw(); };
$("#sorts").onclick = (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.v === "near" && !me.station) { want = b.dataset.v; return openMe("출발역을 넣으면 가는 시간까지 따져 드려요. 색은 나중에 골라도 돼요."); } // 출발역을 먼저 묻는다
  sort = b.dataset.v; store.set("sort", sort); goTo(at); $("#sorts [aria-pressed=true]").focus();
};
$("#scene").addEventListener("click", (e) => { const b = e.target.closest("[data-instead]"); if (b) { goTo(at, b.dataset.instead); $("#scene h2").tabIndex = -1; $("#scene h2").focus({ preventScroll: true }); } });
$("#hello button").onclick = () => openMe();
onMe(() => { if (want && me.station) store.set("sort", (sort = want)); want = ""; document.documentElement.classList.toggle("known", me.known); order(); draw(); drawLog(); hero(); });
