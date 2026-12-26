import { $, me, onMe, byId, minutes, startColor, wallOf, lastSet, addCalendar, feltBox, iso } from "./ui.js";
import { DAY, ago, dayText, facts, hold, stop, tape, trip } from "./parts.js";
const g = byId($("#sum").dataset.id), set = $("#set"), felt = $("#felt");
const dates = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i); return d; });
function draw() {
  const color = startColor(g.key), wall = wallOf(g), min = minutes()(g);
  const by = !wall ? "" : wall.mine ? "내가 적은 날짜로 셌어요." : g.plan.answers ? `AI 답변 ${g.plan.answers}개가 ${g.plan.whole ? "브랜드 전체를 두고 " : ""}매주 ${dayText(wall.days)}이라고 했어요.` : `지점 안내에 매주 ${dayText(wall.days)}이라고 나와요.`;
  $("#facts").innerHTML = facts([
    ["처음 풀 색", color ? `${tape(color)}부터` : "색 자료가 부족해요"],
    ["새 문제", wall ? `<b>${ago(wall.n)}</b><br><small>${by}</small>` : "나오는 요일을 아직 몰라요"],
    ["난이도", g.feel ? `${g.feel.v < 0 ? "쉬운 편" : "어려운 편"}<br><small>AI 답변 ${g.feel.n}개의 말. ${g.feel.v < 0 ? "한 단계 위도 노려 보세요." : "한 단계 아래로 몸을 풀고 시작하세요."}</small>` : ""],
    ["가는 시간", min === null ? "" : min ? `${stop(me.station)}에서 ${trip(min)}쯤` : `${stop(me.station)} 바로 근처`],
    ["일일권", g.pass ? `${g.pass}<br><small>AI 답변 ${g.paid.n}개의 말. 바뀌었을 수 있어요.</small>` : ""],
  ].filter(([, v]) => v));
  for (const a of document.querySelectorAll("#order a")) a.toggleAttribute("aria-current", a.textContent === color);
  $("#week").innerHTML = dates.map((d, i) => { const w = wallOf(g, d); return `<li class="${w?.n === 0 ? "hot" : ""}"><small>${i ? DAY[d.getDay()] : "오늘"}</small>${hold(color, w?.n ?? 0)}</li>`; }).join("");
  $("#week").closest(".card").hidden = !wall;
  if (wall) $("#week-note").textContent = wall.days ? `${wall.mine ? "내가 적은 날짜" : g.plan.answers ? "AI 답변" : "지점 안내"}대로라면 ${dayText(wall.days)}에 새 문제가 나와요. 홀드에 흰 초크가 많을수록 오래된 문제예요.` : "홀드에 흰 초크가 많을수록 오래된 문제예요.";
}
set.value = lastSet(g.id); set.max = iso(new Date());
set.onchange = () => { try { set.value ? localStorage.setItem(`set:${g.id}`, set.value) : localStorage.removeItem(`set:${g.id}`); } catch {} draw(); };
$("#cal").onclick = (e) => { // 새 문제가 나오는 날로 넣고, 모르면 오늘로 넣는다
  const d = dates[Math.max(dates.findIndex((x) => wallOf(g, x)?.n === 0), 0)];
  addCalendar(g, iso(d), startColor(g.key)); e.target.textContent = `${d.getMonth() + 1}월 ${d.getDate()}일로 넣었어요`;
};
if (felt) feltBox(felt, g.key, draw);
onMe(draw);
