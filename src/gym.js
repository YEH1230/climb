import { $, me, onMe, tell, byId, minutes, startColor, splitOf, wallOf, lastSet, saveSet, addCalendar, feltBox, checked, check, visits, saveVisit, dropVisit, sinceOf, sinceText, setMe, iso, week as dates, goDay } from "./ui.js";
import { colorNames, turnDay, wallOn } from "./core.js";
import { grades } from "./data.js";
import { DAY, ago, askRow, canAsk, chips, dayText, gymFacts, hold, stop, tape, tapes, trip, wallArt } from "./parts.js";
const g = byId($("#sum").dataset.id), set = $("#set"), felt = $("#felt");
const go = goDay(), kor = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일`; // go: 앞 화면에서 고른 날
function draw() {
  const color = startColor(g.key), wall = wallOf(g, go ?? undefined), min = minutes()(g), last = visits(g.id)[0], since = sinceText(sinceOf(g, go ?? undefined));
  const news = !wall ? "" : go ? `${kor(go)} ${DAY[go.getDay()]}요일에 가면 ${wall.n ? ago(wall.n) : "그날"} 나온 문제` : ago(wall.n);
  $("#facts").innerHTML = gymFacts(g, { color, news, split: splitOf(g.key), src: grades.brands[g.key].alt?.url, last: last && `${kor(new Date(`${last.d}T12:00`))}${last.c ? `, ${tape(last.c)}까지` : ""}${since && `<br><small>${since}</small>`}`, by: wall?.mine ? "내가 적은 날짜로 셌어요." : undefined, way: min === null ? "" : min ? `${stop(me.station)}에서 ${trip(min)}쯤` : `${stop(me.station)} 바로 근처` });
  if (color) $("#art").innerHTML = wallArt(color, colorNames(grades.brands[g.key]), wall?.n ?? null);
  for (const a of document.querySelectorAll("#order a")) a.toggleAttribute("aria-current", a.textContent === color);
  $("#week").innerHTML = dates.map((d, i) => { const w = wallOf(g, d); return `<li class="${w?.n === 0 ? "hot" : ""}"><small>${i ? DAY[d.getDay()] : "오늘"}</small>${hold(color, w?.n ?? 0)}</li>`; }).join("");
  if (color) tell(`처음 풀 색 ${color}${news ? `, ${news}` : ""}`);
  $("#week").hidden = !wall; $("#this-week").hidden = !wall && checked(g) >= 0;
  if (checked(g) < 0 && !wall) $("#week-note").textContent = "이 기기에서는 AI가 말한 요일을 쓰지 않아요. 새 문제가 나온 날을 아래에 적으면 그 날짜로 계산해요.";
  if (wall) $("#week-note").textContent = wall.days ? `${wall.mine ? "내가 적은 날짜" : g.plan.answers ? "AI 답변" : "지점 안내"}대로라면 ${dayText(wall.days)}에 새 문제가 나와요. 홀드에 흰 초크가 많을수록 오래된 문제예요.` : "홀드에 흰 초크가 많을수록 오래된 문제예요.";
}
// AI가 말한 요일이 맞았는지. 다르다고 하면 그 요일을 쓰지 않으니, 되돌릴 수 있게 물어본 날을 들고 있는다.
let asked = "";
function drawAsk() {
  const wall = checked(g) < 0 ? wallOn(dates[0], g.days) : wallOf(g); // 달랐다고 한 요일도 되돌릴 수 있게 AI의 말로 다시 센다
  if (canAsk(g, wall, !go)) asked = turnDay(g.days, dates[0]);
  $("#ask").innerHTML = asked ? askRow(checked(g, asked)) : "";
}
$("#ask").onclick = (e) => { const b = e.target.closest("[data-check]"); if (!b) return; check(g, Number(b.dataset.check), asked); draw(); drawAsk(); $("#ask button").focus(); };
set.value = lastSet(g.id); set.max = iso(new Date());
set.onchange = () => { saveSet(g.id, set.value); draw(); drawAsk(); };
$("#facts").onclick = (e) => { if (!e.target.closest('[href="#set"]')) return; e.preventDefault(); set.scrollIntoView({ block: "center" }); set.focus({ preventScroll: true }); };
$("#cal").onclick = (e) => { // 앞에서 고른 날, 없으면 새 문제가 나오는 날, 그것도 모르면 오늘
  const d = go ?? dates[Math.max(dates.findIndex((x) => wallOf(g, x)?.n === 0), 0)];
  addCalendar(g, iso(d), startColor(g.key)); e.target.textContent = `${kor(d)}로 넣었어요`;
};
if (felt) feltBox(felt, g.key, draw);

// 다녀온 기록. 날짜를 남기면 푼 색과, AI가 말한 요일이 맞았는지를 묻는다.
const box = $("#visit"), order = colorNames(grades.brands[g.key]), today = iso(new Date());
let adding = !visits(g.id).length;
function drawVisit(focus) {
  const list = visits(g.id), v = list[0], now = startColor(g.key), up = v?.c && order.indexOf(v.c) < order.indexOf(now);
  box.innerHTML = `${list.length ? `<ul class="people">${list.slice(0, 5).map((x, i) => `<li><b>${kor(new Date(`${x.d}T12:00`))}</b>${x.c ? `<span>${tape(x.c)}까지</span>` : ""}<button type="button" class="btn sub" data-drop="${i}" aria-label="${kor(new Date(`${x.d}T12:00`))} 기록 지우기">지우기</button></li>`).join("")}</ul>` : ""}
${adding ? `<label class="field"><b>다녀온 날</b><input type="date" id="went" max="${today}" value="${today}"></label><button type="button" class="btn sub wide" data-act="save">다녀왔어요</button>${list.length ? "" : `<p class="note">남겨 두면 그 뒤로 새 문제가 몇 번 나왔는지 “오늘” 화면에서 알려 드려요. 이 기기에만 저장돼요.</p>`}`
    : `${order.length ? `<div class="field" data-ask="color"><b>푼 문제 가운데 가장 어려운 색</b>${tapes(order, v.c, "푼 색")}</div>` : ""}${up ? `<button type="button" class="btn sub wide" data-act="up">내 정보도 ${grades.brands[g.key].name} ${v.c}${/[가-힣]$/.test(v.c) && (v.c.charCodeAt(v.c.length - 1) - 0xac00) % 28 ? "으로" : "로"} 바꾸기</button>` : ""}
<button type="button" class="btn sub wide" data-act="more">또 다녀왔어요</button>`}`;
  if (focus) box.querySelector(focus)?.focus();
}
box.onclick = (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const list = visits(g.id), ask = b.closest("[data-ask]")?.dataset.ask, act = b.dataset.act; let focus = "";
  if (b.dataset.drop) { dropVisit(list[b.dataset.drop]); adding = !visits(g.id).length; focus = "button"; }
  if (act === "save") { const d = $("#went").value; if (!d || d > today) return $("#went").focus(); saveVisit({ g: g.id, d, c: list.find((v) => v.d === d)?.c ?? null }); adding = false; focus = "[data-ask] button"; }
  if (act === "more") { adding = true; focus = "#went"; }
  if (act === "up") { setMe({ brand: g.key, color: list[0].c, first: false }); focus = "[data-ask] [aria-pressed=true]"; }
  if (ask === "color") { saveVisit({ ...list[0], c: list[0].c === b.dataset.v ? null : b.dataset.v }); focus = `[data-ask=color] [data-v="${b.dataset.v}"]`; }
  draw(); drawVisit(focus);
};
drawVisit(); drawAsk();
onMe(draw);

// 온 곳으로 돌아간다. 고른 조건과 날짜가 그대로 남는다.
const from = document.referrer && new URL(document.referrer), back = $(".back a");
if (from?.origin === location.origin && history.length > 1) {
  const root = new URL("../../", location.href).pathname, at = decodeURI(from.pathname).slice(root.length);
  const name = { "": "오늘", find: "암장 찾기", ai: "AI 추천 확인하기", crew: "같이 가기", gyms: "암장 전체", vs: "비교하기", day: "요일별 암장" }[at.split("/")[0]];
  if (name) { back.textContent = name; back.onclick = (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); history.back(); }; }
}
