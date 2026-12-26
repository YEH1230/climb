import { $, me, onMe, byId, minutes, startColor, wallOf, lastSet, addCalendar, feltBox, iso, week as dates, goDay } from "./ui.js";
import { DAY, ago, dayText, gymFacts, hold, stop, trip } from "./parts.js";
const g = byId($("#sum").dataset.id), set = $("#set"), felt = $("#felt");
const go = goDay(), kor = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일`; // go: 앞 화면에서 고른 날
function draw() {
  const color = startColor(g.key), wall = wallOf(g, go ?? undefined), min = minutes()(g);
  const news = !wall ? "" : go ? `${kor(go)} ${DAY[go.getDay()]}요일에 가면 ${wall.n ? ago(wall.n) : "그날"} 나온 문제` : ago(wall.n);
  $("#facts").innerHTML = gymFacts(g, { color, news, by: wall?.mine ? "내가 적은 날짜로 셌어요." : undefined, way: min === null ? "" : min ? `${stop(me.station)}에서 ${trip(min)}쯤` : `${stop(me.station)} 바로 근처` });
  for (const a of document.querySelectorAll("#order a")) a.toggleAttribute("aria-current", a.textContent === color);
  $("#week").innerHTML = dates.map((d, i) => { const w = wallOf(g, d); return `<li class="${w?.n === 0 ? "hot" : ""}"><small>${i ? DAY[d.getDay()] : "오늘"}</small>${hold(color, w?.n ?? 0)}</li>`; }).join("");
  $("#week").closest(".card").hidden = !wall;
  if (wall) $("#week-note").textContent = wall.days ? `${wall.mine ? "내가 적은 날짜" : g.plan.answers ? "AI 답변" : "지점 안내"}대로라면 ${dayText(wall.days)}에 새 문제가 나와요. 홀드에 흰 초크가 많을수록 오래된 문제예요.` : "홀드에 흰 초크가 많을수록 오래된 문제예요.";
}
set.value = lastSet(g.id); set.max = iso(new Date());
set.onchange = () => { try { set.value ? localStorage.setItem(`set:${g.id}`, set.value) : localStorage.removeItem(`set:${g.id}`); } catch {} draw(); };
$("#cal").onclick = (e) => { // 앞에서 고른 날, 없으면 새 문제가 나오는 날, 그것도 모르면 오늘
  const d = go ?? dates[Math.max(dates.findIndex((x) => wallOf(g, x)?.n === 0), 0)];
  addCalendar(g, iso(d), startColor(g.key)); e.target.textContent = `${kor(d)}로 넣었어요`;
};
if (felt) feltBox(felt, g.key, draw);
onMe(draw);

// 온 곳으로 돌아간다. 고른 조건과 날짜가 그대로 남는다.
const from = document.referrer && new URL(document.referrer), back = $(".back a");
if (from?.origin === location.origin && history.length > 1) {
  const root = new URL("../../", location.href).pathname, at = decodeURI(from.pathname).slice(root.length);
  const name = { "": "오늘", find: "암장 찾기", ai: "AI 추천 확인하기", crew: "같이 가기", gyms: "암장 전체", day: "요일별 암장" }[at.split("/")[0]];
  if (name) { back.textContent = name; back.onclick = (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); history.back(); }; }
}
