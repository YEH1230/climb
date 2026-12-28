import { $, me, onMe, tell, byId, minutes, startColor, splitOf, wallOf, lastSet, saveSet, addCalendar, feltBox, checked, check, visits, saveVisit, dropVisit, sinceOf, sinceText, setMe, keeps, iso, week as dates, goDay } from "./ui.js";
import { colorNames, dateSlip, turnDay, wallOn } from "./core.js";
import { grades } from "./data.js";
import { DAY, ago, askRow, canAsk, chips, cycle, dayText, gymFacts, hold, stop, tape, tapes, trip } from "./parts.js";
const g = byId($("#sum").dataset.id), set = $("#set"), felt = $("#felt");
const go = goDay(), kor = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일`; // go: 앞 화면에서 고른 날
function draw() {
  const color = startColor(g.key), wall = wallOf(g, go ?? undefined), min = minutes()(g), last = visits(g.id)[0], since = sinceText(sinceOf(g, go ?? undefined));
  const news = !wall ? "" : go ? `${kor(go)} ${DAY[go.getDay()]}요일에 가면 ${wall.n ? `${ago(wall.n)} 나온 문제` : "세팅하는 날"}` : wall.n ? ago(wall.n) : "오늘 세팅";
  $("#facts").innerHTML = gymFacts(g, { color, news, split: splitOf(g.key), src: grades.brands[g.key].alt?.url, last: last && `${kor(new Date(`${last.d}T12:00`))}${last.c ? `, ${tape(last.c)}까지` : ""}${since && `<br><small>${since}</small>`}`, by: wall?.mine ? "내가 적은 날짜로 셌어요." : undefined, way: min === null ? "" : min ? `${stop(me.station)}에서 ${trip(min)}쯤` : `${stop(me.station)} 바로 근처` });
  for (const a of document.querySelectorAll("#order a")) a.toggleAttribute("aria-current", a.textContent === color);
  $("#week").innerHTML = dates.map((d, i) => { const w = wallOf(g, d); return `<li class="${w?.n === 0 ? "hot" : ""}"><small>${i ? DAY[d.getDay()] : "오늘"}</small>${hold(color, w?.n ?? 0)}</li>`; }).join("");
  if (color) tell(`처음 풀 색 ${color}${news ? `, ${news}` : ""}`);
  $("#week").hidden = !wall; $("#this-week").hidden = !wall && checked(g) >= 0;
  if (checked(g) < 0 && !wall) $("#week-note").textContent = "달랐다고 해서 AI가 말한 요일을 쓰지 않아요. 새 문제가 나온 날을 적어 주세요.";
  if (wall) $("#week-note").textContent = `${wall.mine ? (g.days && wall.days ? `내가 적은 날짜에, 매주 바뀐다는 ${g.plan.answers ? "AI의 말" : "지점 안내"}을 더해 셌어요.` : g.every ? `내가 적은 날짜에, ${cycle(g.every.v)} 바뀐다는 AI의 말을 더해 셌어요.` : "내가 적은 날짜부터 센 날수예요. 다음에 언제 바뀌는지는 몰라요.") : `${g.plan.answers ? "AI 답변" : "지점 안내"}대로라면 ${dayText(wall.days)}에 새 문제가 나와요.`} 흰 가루(초크)가 많을수록 오래된 문제예요.`;
}
// AI가 말한 요일이 맞았는지. 다르다고 하면 그 요일을 쓰지 않으니, 되돌릴 수 있게 물어본 날을 들고 있는다.
let asked = "";
function drawAsk() {
  const wall = checked(g) < 0 ? wallOn(dates[0], g.days) : wallOf(g); // 달랐다고 한 요일도 되돌릴 수 있게 AI의 말로 다시 센다
  const day = !go && g.days && turnDay(g.days, dates[0]); // 이미 답했으면 되돌릴 수 있게 남기고, 내 날짜를 적었으면 묻지 않는다
  asked = day && (checked(g, day) || canAsk(g, wall)) ? day : "";
  $("#ask").innerHTML = asked ? askRow(checked(g, asked)) : "";
}
$("#ask").onclick = (e) => { const b = e.target.closest("[data-check]"); if (!b) return; check(g, Number(b.dataset.check), asked); draw(); drawAsk(); $("#ask button").focus(); };
// 날짜 칸 하나. 틀린 날짜는 저장하지 않고 까닭을 칸 아래에 적는다.
const today = iso(dates[0]), years = (n) => { const d = new Date(); d.setFullYear(d.getFullYear() + n); return iso(d); };
function slip(input, words) { // words: { none, early, late }
  const why = words[dateSlip(input.value, input.min, input.max)] ?? "", box = input.closest(".field"), p = box.parentNode.querySelector(".err") ?? box.insertAdjacentElement("afterend", Object.assign(document.createElement("p"), { className: "err" }));
  p.setAttribute("role", "alert"); p.textContent = why; input.toggleAttribute("aria-invalid", !!why); return !!why;
}
set.value = lastSet(g.id); set.min = years(-1); set.max = today;
set.onchange = () => { // 비우면 적은 날짜를 지운다
  if (set.value ? slip(set, { early: "1년 안의 날짜를 적어 주세요.", late: "아직 오지 않은 날이에요. 이미 나온 날을 적어 주세요." }) : (slip(set, {}), set.validity.badInput)) return;
  saveSet(g.id, set.value); draw(); drawAsk();
};
$("#facts").onclick = (e) => { if (!e.target.closest('[href="#set"]')) return; e.preventDefault(); set.scrollIntoView({ block: "center" }); set.focus({ preventScroll: true }); };
// 달력: 갈 날을 묻고 파일로 준다. 처음 채워 두는 날은 앞에서 고른 날, 없으면 새 문제가 나온 바로 다음 날. 세팅하는 날은 권하지 않는다.
$("#cal").onclick = (e) => {
  const open = $("#cal-day"); e.currentTarget.setAttribute("aria-expanded", !open); if (open) return open.remove();
  const next = dates.find((d) => wallOf(g, d)?.n === 1), form = document.createElement("form"); form.id = "cal-day"; form.noValidate = true;
  form.innerHTML = `<label class="field"><b>언제 갈까요?</b><input type="date" min="${today}" max="${years(1)}" value="${iso(go && wallOf(g, go)?.n !== 0 ? go : next ?? go ?? dates[0])}"></label><p class="note"></p><button class="btn sub wide">달력 파일 받기</button>`;
  const day = form.querySelector("input"), note = form.querySelector(".note"), look = () => { const d = new Date(`${day.value}T12:00`), w = !dateSlip(day.value, day.min, day.max) && wallOf(g, d); note.textContent = !w ? "" : w.n ? `${kor(d)} ${DAY[d.getDay()]}요일에 가면 ${ago(w.n)}에 나온 문제일 거예요.` : `${kor(d)} ${DAY[d.getDay()]}요일은 세팅하는 날이래요. 못 쓰는 벽이 있을 수 있어요.`; };
  day.onchange = () => { slip(day, {}); look(); };
  form.onsubmit = (x) => { x.preventDefault(); if (slip(day, { none: "갈 날을 골라 주세요.", early: "이미 지난 날이에요.", late: "1년 안의 날짜로 골라 주세요." })) return day.focus(); addCalendar(g, day.value, startColor(g.key)); note.textContent = "달력 파일을 내려받았어요. 파일을 열면 달력에 들어가요."; tell("달력 파일을 내려받았어요"); };
  look(); e.currentTarget.closest(".pair").after(form); day.focus();
};
if (felt) feltBox(felt, g.key, draw); // 색 느낌은 다녀온 기록이 있을 때만 묻는다

// 다녀온 기록. 날짜를 남기면 푼 색과, AI가 말한 요일이 맞았는지를 묻는다.
const box = $("#visit"), order = colorNames(grades.brands[g.key]);
let adding = !visits(g.id).length, gone = null; // gone: 방금 지운 기록. 되돌릴 수 있게 들고 있는다
function drawVisit(focus) {
  const list = visits(g.id), v = list[0], now = startColor(g.key), up = v?.c && order.indexOf(v.c) < order.indexOf(now);
  box.innerHTML = `${gone ? `<div class="ask-row"><p>${kor(new Date(`${gone.d}T12:00`))} 기록을 지웠어요.</p><button type="button" class="btn sub" data-act="undo">되돌리기</button></div>` : ""}${list.length ? `<ul class="people">${list.slice(0, 5).map((x, i) => `<li><b>${kor(new Date(`${x.d}T12:00`))}</b>${x.c ? `<span>${tape(x.c)}까지</span>` : ""}<button type="button" class="btn sub" data-drop="${i}" aria-label="${kor(new Date(`${x.d}T12:00`))} 기록 지우기">지우기</button></li>`).join("")}</ul>` : ""}
${adding ? `<label class="field"><b>다녀온 날</b><input type="date" id="went" min="${years(-3)}" max="${today}" value="${today}"></label><button type="button" class="btn sub wide" data-act="save">다녀왔어요</button>${list.length ? "" : `<p class="note">그 뒤로 새 문제가 몇 번 나왔는지 알려 드려요. ${keeps()}</p>`}`
    : `${order.length ? `<div class="field" data-ask="color"><b>푼 문제 가운데 가장 어려운 색</b>${tapes(order, v.c, "푼 색")}</div>` : ""}${up ? `<button type="button" class="btn sub wide" data-act="up">내 정보도 ${grades.brands[g.key].name} ${v.c}${/[가-힣]$/.test(v.c) && (v.c.charCodeAt(v.c.length - 1) - 0xac00) % 28 ? "으로" : "로"} 바꾸기</button>` : ""}
<button type="button" class="btn sub wide" data-act="more">또 다녀왔어요</button>`}`;
  if (felt) felt.hidden = !list.length;
  if (focus) box.querySelector(focus)?.focus();
}
box.onclick = (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const list = visits(g.id), ask = b.closest("[data-ask]")?.dataset.ask, act = b.dataset.act; let focus = "";
  if (b.dataset.drop) { gone = list[b.dataset.drop]; dropVisit(gone); adding = !visits(g.id).length; focus = "[data-act=undo]"; tell(`${kor(new Date(`${gone.d}T12:00`))} 기록을 지웠어요`); } else if (act !== "undo") gone = null;
  if (act === "undo") { saveVisit(gone); gone = null; adding = false; focus = "[data-drop]"; tell("기록을 되돌렸어요"); }
  if (act === "save") { const d = $("#went").value; if (slip($("#went"), { none: "다녀온 날을 골라 주세요.", early: "3년 안의 날짜를 적어 주세요.", late: "아직 오지 않은 날이에요." })) return $("#went").focus(); saveVisit({ g: g.id, d, c: list.find((v) => v.d === d)?.c ?? null }); adding = false; focus = "[data-ask] button"; }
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
