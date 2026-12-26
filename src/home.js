import { $, me, onMe, openMe, minutes, startColor, wallOf, store, week as dates, goDay, iso } from "./ui.js";
import { gyms } from "./data.js";
import { DAY, sorts, gymRow } from "./parts.js";
const board = $("#board"), daysBox = $("#days"), FEW = 6;
let at = Math.max(0, dates.findIndex((d) => iso(d) === iso(goDay() ?? dates[0]))), all = false, sort = store.get("sort") === "near" ? "near" : "new", wantNear = false;
const name = (i) => (i === 0 ? "오늘" : i === 1 ? "내일" : `${DAY[dates[i].getDay()]}요일`);

function draw() {
  daysBox.innerHTML = dates.map((d, i) => `<button type="button" data-v="${i}" aria-pressed="${i === at}" aria-label="${d.getMonth() + 1}월 ${d.getDate()}일 ${DAY[d.getDay()]}요일"><span>${i ? DAY[d.getDay()] : "오늘"}</span><small>${d.getDate()}</small></button>`).join("");
  if (!me.station) sort = "new";
  const min = minutes(), far = (r) => r.min ?? 999;
  const list = gyms.map((g) => ({ g, wall: wallOf(g, dates[at]), min: min(g) })).filter((r) => r.wall)
    .sort((a, b) => (sort === "near" ? far(a) - far(b) || a.wall.n - b.wall.n : a.wall.n - b.wall.n || far(a) - far(b)) || (b.g.plan?.answers ?? 0) - (a.g.plan?.answers ?? 0));
  board.innerHTML = `<div class="head"><h2>${name(at)} 가기 좋은 암장</h2>${sorts([["new", "새 문제 순"], ["near", "가까운 순"]], sort)}</div>
<ul class="list">${(all ? list : list.slice(0, FEW)).map((r) => gymRow(r.g, { color: startColor(r.g.key), wall: r.wall, min: r.min, day: at ? "그날" : "오늘", on: at ? iso(dates[at]) : "", tags: r.g.feel ? [`${r.g.feel.v < 0 ? "쉬운" : "어려운"} 편이라는 AI 답변 ${r.g.feel.n}개`] : [] })).join("")}</ul>
${list.length > FEW ? `<button type="button" class="btn sub wide" id="all">${all ? "접기" : `${list.length - FEW}곳 더 보기`}</button>` : ""}
<p class="note">새 문제가 나오는 요일은 대부분 AI 답변이 한 말이에요. 암장을 눌러 근거와 공지를 확인하세요.</p>`;
}
daysBox.onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; at = Number(b.dataset.v); history.replaceState(null, "", at ? `#${iso(dates[at])}` : location.pathname); draw(); daysBox.querySelector("[aria-pressed=true]").focus(); };
board.onclick = (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.id === "all") { all = !all; draw(); return $("#all").focus(); }
  if (b.dataset.v === "near" && !me.station) { wantNear = true; return openMe(); } // 출발역을 먼저 묻는다
  sort = b.dataset.v; store.set("sort", sort); draw(); board.querySelector(".sorts [aria-pressed=true]").focus();
};
onMe(() => { if (wantNear && me.station) store.set("sort", (sort = "near")); wantNear = false; draw(); });
