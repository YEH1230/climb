import { $, me, onMe, openMe, minutes, startColor, splitOf, wallOf, visits, sinceOf, sinceText, checked, store, week as dates, goDay, iso } from "./ui.js";
import { gyms, grades } from "./data.js";
import { colorNames, pickScore, daysBetween, settingDay, newsAge } from "./core.js";
import { DAY, sorts, gymRow, cycle, basis, scene } from "./parts.js";
const board = $("#board"), daysBox = $("#days"), FEW = 6;
let at = Math.max(0, dates.findIndex((d) => iso(d) === iso(goDay() ?? dates[0]))), all = false, sort = ["near", "new"].includes(store.get("sort")) ? store.get("sort") : "pick", want = "";
const name = (i) => (i === 0 ? "오늘" : i === 1 ? "내일" : `${DAY[dates[i].getDay()]}요일`);

function draw() {
  daysBox.innerHTML = dates.map((d, i) => `<button type="button" data-v="${i}" aria-pressed="${i === at}" aria-label="${d.getMonth() + 1}월 ${d.getDate()}일 ${DAY[d.getDay()]}요일"><span>${i ? DAY[d.getDay()] : "오늘"}</span><small>${d.getDate()}</small></button>`).join("");
  const min = minutes(), far = (r) => r.min ?? 999, by = me.station ? sort : "new", old = (r) => newsAge(r.wall);
  const list = gyms.map((g) => { const r = { g, wall: wallOf(g, dates[at]), min: min(g), every: g.every?.v, since: sinceOf(g, dates[at]) }; return { ...r, score: pickScore(r) }; }).filter((r) => r.wall || by !== "new")
    .sort((a, b) => (by === "pick" ? a.score - b.score : by === "near" ? far(a) - far(b) || old(a) - old(b) : old(a) - old(b) || far(a) - far(b)) || (b.g.plan?.answers ?? 0) - (a.g.plan?.answers ?? 0));
  const top = list[0];
  $("#scene").innerHTML = scene(top.g, { color: startColor(top.g.key), split: splitOf(top.g.key), colors: colorNames(grades.brands[top.g.key]), wall: top.wall, when: name(at), on: at ? iso(dates[at]) : "" });
  const why = by === "pick" && reason(list);
  board.innerHTML = `<div class="head"><h2>${name(at)} 가기 좋은 암장</h2>${sorts([["pick", "추천 순"], ["new", "새 문제 순"], ["near", "가까운 순"]], by)}</div>
<p class="note">${why ? `${why} ` : ""}${by === "near" ? "날짜는" : "날짜와 순서는"} 새벽이 AI 답변 속 요일로 셈했어요. 줄마다 그렇게 말한 답변 수를 적었어요.</p><ul class="list">${(all ? list : list.slice(0, FEW)).map((r) => gymRow(r.g, { color: startColor(r.g.key), wall: r.wall, min: r.min, day: at ? "그날" : "오늘", on: at ? iso(dates[at]) : "", tags: tags(r) })).join("")}</ul>
${list.length > FEW ? `<button type="button" class="btn sub wide" id="all">${all ? "접기" : `${list.length - FEW}곳 더 보기`}</button>` : ""}
<p class="note">확인된 일정이 아니니 암장을 눌러 근거와 공지를 보세요.${list.some((r) => !r.wall) ? " 속이 빈 홀드는 새 문제가 나온 날을 모르는 곳이에요." : ""}</p>`;
}
const tags = ({ g, wall, since }) => [
  ...(settingDay(wall) ? ["세팅하는 날이래요"] : []), ...(wall ? [`요일 근거: ${basis(g, wall.mine)}`] : [g.every ? `요일 모름, AI 답변 ${g.every.n}개가 ${cycle(g.every.v)} 바뀐대요` : "새 문제 나오는 날 모름"]),
  ...(since ? [["다녀온 곳", sinceText(since)].filter(Boolean).join(", ")] : []),
  ...(g.feel ? [`${g.feel.v < 0 ? "쉬운" : "어려운"} 편이라는 AI 답변 ${g.feel.n}개`] : [])];
// 맨 위에 둔 까닭을 가장 새 문제인 곳, 가장 가까운 곳과 견주어 말한다
function reason([top, ...rest]) {
  const all = [top, ...rest], busy = all.some((r) => settingDay(r.wall)), fresh = all.filter((r) => r.wall && !settingDay(r.wall)).sort((a, b) => a.wall.n - b.wall.n || a.min - b.min)[0], near = [...all].sort((a, b) => a.min - b.min)[0];
  if (fresh && top.g !== fresh.g && fresh.min - top.min >= 5) return `${top.g.name}은 ${busy ? "세팅하는 날인 곳을 빼고 " : ""}문제가 가장 새로운 ${fresh.g.name}보다 ${fresh.min - top.min}분 가까워요.`;
  if (top.wall && !settingDay(top.wall) && near.wall && top.g !== near.g && near.wall.n > top.wall.n) return `${top.g.name}은 가장 가까운 ${near.g.name}보다 ${top.min - near.min}분 멀지만 문제가 ${near.wall.n - top.wall.n}일 더 새로워요.`;
  return "";
}
// 다녀온 암장: 그 뒤로 새 문제가 많이 나온 곳부터
function drawLog() {
  const seen = new Set(), last = visits().filter((v) => !seen.has(v.g) && seen.add(v.g)).map((v) => { const g = gyms.find((x) => x.id === v.g); return { v, g, since: sinceOf(g), gone: daysBetween(v.d, new Date()) }; }).sort((a, b) => (b.since?.n ?? -1) - (a.since?.n ?? -1) || b.gone - a.gone);
  const box = $("#log"), min = minutes(), sure = gyms.map(checked).filter(Boolean); box.hidden = !last.length;
  box.innerHTML = `<h2>다녀온 암장</h2><ul class="list">${last.slice(0, 5).map(({ v, g, since, gone }) => gymRow(g, { color: startColor(g.key), wall: wallOf(g), min: min(g), tags: [`${gone ? `${gone}일 전` : "오늘"} 다녀옴${v.c ? `, ${v.c}까지` : ""}`, sinceText(since)].filter(Boolean) })).join("")}</ul>${sure.length ? `<p class="note">AI가 말한 요일을 직접 확인한 ${sure.length}곳 가운데 ${sure.filter((x) => x > 0).length}곳이 맞았어요.</p>` : ""}`;
}
daysBox.onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; at = Number(b.dataset.v); history.replaceState(null, "", at ? `#${iso(dates[at])}` : location.pathname); draw(); daysBox.querySelector("[aria-pressed=true]").focus(); };
board.onclick = (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.id === "all") { all = !all; draw(); return $("#all").focus(); }
  if (b.dataset.v !== "new" && !me.station) { want = b.dataset.v; return openMe("출발역을 넣으면 가는 시간까지 따져 드려요. 색은 나중에 골라도 돼요."); } // 출발역을 먼저 묻는다
  sort = b.dataset.v; store.set("sort", sort); draw(); board.querySelector(".sorts [aria-pressed=true]").focus();
};
onMe(() => { if (want && me.station) store.set("sort", (sort = want)); want = ""; draw(); drawLog(); });
