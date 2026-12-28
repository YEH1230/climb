// 암장 두세 곳을 나란히 놓고, 차이가 나는 점을 먼저 말한다
import { $, find, onMe, tell, byId, graph, minutes, startColor, wallOf, visits, sinceOf, sinceText, copy } from "./ui.js";
import { gyms, total, wants } from "./data.js";
import { minutesFrom, nearby, settingDay } from "./core.js";
import { ago, chips, cited, cycle, hold, josa, link, stop, tape, trip } from "./parts.js";
const SAID = { learn: "추천한대요", room: "넓대요", endure: "있대요", wash: "있대요" }; // 조건마다 AI의 말을 옮기는 말끝
const MAX = 3, form = $("#put"), input = $("#gym"), err = form.querySelector(".err"), out = $("#out"), picked = $("#picked"), near = $("#near");
const read = () => [...new Set(location.hash.slice(1).split(","))].map(byId).filter(Boolean).slice(0, MAX);
let on = read();

// 아직 고르지 않았을 때 보여 줄 두 곳: AI 답변에 가장 자주 나온 암장과, 브랜드가 다른 곳 가운데 가장 자주 나온 암장
const seen = [...gyms].sort((a, b) => b.seen - a.seen), DEMO = [seen[0], seen.find((g) => g.brand !== seen[0].brand)];
const best = (list, get, gap) => { // 하나만 뚜렷하게 앞설 때 그 암장과 차이
  const l = list.filter((x) => get(x) != null).sort((a, b) => get(a) - get(b));
  return l.length === list.length && l.length > 1 && get(l[1]) - get(l[0]) >= gap ? [l[0], get(l[1]) - get(l[0])] : null;
};
function points(rows) {
  const close = best(rows, (r) => r.min, 4), today = rows.filter((r) => settingDay(r.wall)), fresh = today.length ? null : best(rows, (r) => r.wall?.n, 1), cheap = best(rows, (r) => (r.g.paid?.v.length === 1 ? r.g.paid.v[0] : null), 500), easy = rows.filter((r) => r.g.feel?.v < 0), hard = rows.filter((r) => r.g.feel?.v > 0);
  return [
    close && `<b>${close[0].g.name}</b>이 지하철로 ${close[1]}분 더 가까워요.`,
    ...today.map((r) => `<b>${r.g.name}</b>${josa(r.g.name, "은", "는")} 오늘 세팅하는 날이래요. 못 쓰는 벽이 있을 수 있어요.`),
    fresh && `<b>${fresh[0].g.name}</b>의 문제가 ${fresh[1]}일 더 새로워요.`,
    cheap && `<b>${cheap[0].g.name}</b> 일일권이 ${cheap[1].toLocaleString("ko")}원 싸대요.`,
    ...easy.map((r) => `<b>${r.g.name}</b>은 난이도가 쉬운 편이래요.`), ...hard.map((r) => `<b>${r.g.name}</b>은 난이도가 어려운 편이래요.`),
    ...wants.filter((w) => w.key !== "fresh").flatMap((w) => { const has = rows.filter((r) => r.g.why[w.key]); return has.length === 1 && has[0].g.why[w.key].n > 1 ? [`${w.label} 이야기는 <b>${has[0].g.name}</b>에만 있어요.`] : []; }),
  ].filter(Boolean);
}
// 갈리는 점을 찾지 못했을 때. 값을 모르는 것과 값이 비슷한 것은 다르므로, 무엇을 몰라서 견주지 못했는지 말한다.
function even(rows) {
  const miss = [["새 문제가 나온 날", (r) => r.wall], ["가는 시간", (r) => r.min != null], ["일일권", (r) => r.g.paid?.v.length === 1]].filter(([, f]) => !rows.every(f)).map(([n]) => n);
  return miss.length ? `${miss.join(", ")}${josa(miss.at(-1), "은", "는")} 한쪽이라도 몰라서 견주지 못했어요. 아래 표에서 아는 것만 보세요.` : "가는 시간과 새 문제, 일일권이 비슷해요. 가까운 곳으로 가도 좋아요.";
}
// 바로 넣을 암장: 고른 곳이나 출발역에서 가까운 곳
function suggest() {
  const min = minutes(), t = on.length ? minutesFrom(graph, on[0].station) : null;
  const next = gyms.filter((g) => !on.includes(g)).map((g) => [g, t ? t.get(g.station) ?? 999 : min(g) ?? 999 - g.seen]).sort((a, b) => a[1] - b[1] || b[0].seen - a[0].seen).slice(0, 4);
  near.hidden = on.length >= MAX;
  near.innerHTML = `<b>${on.length ? `${on[0].name}에서 가까운 암장` : min(gyms[0]) != null ? "출발역에서 가까운 암장" : "AI 답변에 자주 나온 암장"}</b>${chips(next.map(([g]) => [g.id, g.name]), null, "바로 넣기")}`;
}
function draw() {
  picked.hidden = !on.length; form.hidden = on.length >= MAX;
  picked.innerHTML = on.map((g) => `<li><b>${g.name}</b><button type="button" class="btn sub" data-drop="${g.id}" aria-label="${g.name} 빼기">빼기</button></li>`).join("");
  suggest(); const min = minutes();
  if (on.length === 1) { out.innerHTML = `<div class="card"><h2>한 곳만 더 골라 주세요</h2><p>새 문제, 가는 시간, 일일권, 처음 풀 색을 나란히 보여 드려요.</p></div>`; return tell(`${on[0].name} 넣음. 한 곳만 더 골라 주세요`); }
  const demo = !on.length, rows = (demo ? DEMO : on).map((g) => ({ g, wall: wallOf(g), min: min(g), v: visits(g.id)[0], since: sinceOf(g) })), diff = points(rows);
  const line = (name, f) => { const cells = rows.map(f); return cells.some(Boolean) ? `<tr><th scope="row">${name}</th>${cells.map((c) => `<td>${c || `<small>모름</small>`}</td>`).join("")}</tr>` : ""; };
  out.innerHTML = `<h2>${demo ? "예시: AI 답변에 자주 나온 두 곳" : "이런 점이 달라요"}</h2>${demo ? `<p class="note">암장을 하나라도 고르면 예시는 사라져요.</p>` : ""}<div class="card">${diff.length ? `<ul class="group">${diff.map((d) => `<li>${d}</li>`).join("")}</ul>` : `<p>${even(rows)}</p>`}</div>
<table class="vs"><thead><tr><td></td>${rows.map(({ g, wall }) => `<th scope="col">${hold(startColor(g.key), wall?.n ?? null)}<a href="../gym/${g.id}/">${g.name}</a></th>`).join("")}</tr></thead><tbody>${[
    line("처음 풀 색", ({ g }) => { const c = startColor(g.key); return c && tape(c); }),
    line("새 문제", ({ g, wall }) => (wall ? `<b>${wall.n ? ago(wall.n) : "오늘 세팅"}</b>${wall.mine ? "<br><small>내가 적은 날짜</small>" : g.plan.answers ? cited({ ...g.plan.said, ...g.plan.heard }, `${g.name} 새 문제`) : `<br><small>${link(g.plan.said.href, "지점 안내")}</small>`}` : g.every ? `${cycle(g.every.v)} 바뀐대요${cited(g.every, `${g.name} 새 문제`)}` : "")),
    line("가는 시간", (r) => trip(r.min)),
    line("일일권", ({ g }) => g.pass && `${g.pass}이래요${cited(g.paid, `${g.name} 일일권`)}`),
    line("난이도", ({ g }) => g.feel && `${g.feel.v < 0 ? "쉬운" : "어려운"} 편이래요${cited(g.feel, `${g.name} 난이도`)}`),
    ...wants.filter((w) => w.key !== "fresh").map((w) => line(w.label, ({ g }) => g.why[w.key] && `${SAID[w.key]}${cited(g.why[w.key], `${g.name} ${w.label}`)}`)),
    line("다녀온 날", ({ v, since }) => rows.some((r) => r.v) && (!v ? "<small>없음</small>" : `${Number(v.d.slice(5, 7))}월 ${Number(v.d.slice(8))}일${sinceText(since) && `<br><small>${sinceText(since)}</small>`}`))].join("")}</tbody></table>
${demo ? "" : `<button type="button" class="btn wide" id="share">비교 링크 복사하기</button>`}<p class="note">답변은 최근 ${total.weeks}주에 그 지점이나 브랜드를 말한 AI 답변이에요. 누르면 GenRank.com 질문이 열려요.</p>`;
  tell(demo ? "예시로 돌아왔어요" : `${on.map((g) => g.name).join(", ")} 비교. ${diff.join(" ")}`);
}
const save = () => { history.replaceState(null, "", on.length ? `#${on.map((g) => g.id)}` : location.pathname); draw(); };
const put = (g) => { on = [...on, g].slice(0, MAX); input.value = ""; err.textContent = ""; save(); };
form.onsubmit = (e) => {
  e.preventDefault();
  const q = find(input.value), by = (f) => (q.empty ? [] : gyms.filter(f)), exact = by(q.exact), hit = exact.length ? exact : by(q.hit), g = hit.length === 1 ? hit[0] : null, left = hit.filter((x) => !on.includes(x));
  err.textContent = q.empty ? "암장 이름을 넣어 주세요." : !hit.length ? `“${input.value.trim()}”${josa(input.value.trim(), "은", "는")} 서울 밖이거나 새벽이 모르는 곳이에요. 아래에서 고르거나 역 이름으로 적어 보세요.` : g && on.includes(g) ? "이미 넣은 암장이에요." : !g ? `${hit.length}곳이 있어요. 어디인지 골라 주세요.` : "";
  if (!err.textContent) return put(g);
  const hub = !hit.length && q.at ? [...nearby(graph, gyms.filter((x) => q.mine(x) && !on.includes(x)), q.at)].map(([id]) => byId(id)) : []; // 이름에는 없지만 역이면 그 역에서 가까운 암장
  if (hub.length) err.textContent = `${stop(q.at)}에서 가까운 암장이에요. 어디인지 골라 주세요.`;
  const show = hub.length ? hub.slice(0, 5) : g ? [] : left.slice(0, 10);
  if (show.length) near.innerHTML = `<b>${hub.length ? "가까운 암장" : "찾은 암장"}</b>${chips(show.map((x) => [x.id, x.name]), null, "찾은 암장")}`; else suggest();
};
input.onchange = () => { if (gyms.some((g) => g.name === input.value)) form.requestSubmit(); }; // 목록에서 고르면 바로 넣는다
near.onclick = (e) => { const b = e.target.closest("[data-v]"); if (b) put(byId(b.dataset.v)); };
picked.onclick = (e) => { const b = e.target.closest("[data-drop]"); if (!b) return; const name = byId(b.dataset.drop).name; on = on.filter((g) => g.id !== b.dataset.drop); save(); err.textContent = ""; input.focus({ preventScroll: true }); if (on.length) tell(`${name} 뺌`); };
out.onclick = (e) => { if (e.target.id === "share") copy(e.target, location.href); };
addEventListener("hashchange", () => { on = read(); draw(); });
onMe(draw);
