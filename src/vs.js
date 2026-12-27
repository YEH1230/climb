// 암장 두세 곳을 나란히 놓고, 차이가 나는 점을 먼저 말한다
import { $, onMe, byId, graph, minutes, startColor, wallOf, visits, sinceOf, sinceText, copy } from "./ui.js";
import { gyms, wants } from "./data.js";
import { minutesFrom, norm } from "./core.js";
import { ago, chips, cycle, hold, tape, trip } from "./parts.js";
const MAX = 3, form = $("#put"), input = $("#gym"), err = form.querySelector(".err"), out = $("#out"), picked = $("#picked"), near = $("#near");
const read = () => [...new Set(location.hash.slice(1).split(","))].map(byId).filter(Boolean).slice(0, MAX);
let on = read();

const best = (list, get, gap) => { // 하나만 뚜렷하게 앞설 때 그 암장과 차이
  const l = list.filter((x) => get(x) != null).sort((a, b) => get(a) - get(b));
  return l.length === list.length && l.length > 1 && get(l[1]) - get(l[0]) >= gap ? [l[0], get(l[1]) - get(l[0])] : null;
};
function points(rows) {
  const close = best(rows, (r) => r.min, 4), fresh = best(rows, (r) => r.wall?.n, 1), cheap = best(rows, (r) => (r.g.paid?.v.length === 1 ? r.g.paid.v[0] : null), 500), easy = rows.filter((r) => r.g.feel?.v < 0), hard = rows.filter((r) => r.g.feel?.v > 0);
  return [
    close && `<b>${close[0].g.name}</b>이 지하철로 ${close[1]}분 더 가까워요.`,
    fresh && `<b>${fresh[0].g.name}</b>의 문제가 ${fresh[1]}일 더 새로워요.`,
    cheap && `<b>${cheap[0].g.name}</b> 일일권이 ${cheap[1].toLocaleString("ko")}원 싸대요.`,
    ...easy.map((r) => `<b>${r.g.name}</b>은 난이도가 쉬운 편이래요.`), ...hard.map((r) => `<b>${r.g.name}</b>은 난이도가 어려운 편이래요.`),
    ...wants.filter((w) => w.key !== "fresh").flatMap((w) => { const has = rows.filter((r) => r.g.why[w.key]); return has.length === 1 && has[0].g.why[w.key].n > 1 ? [`${w.label} 이야기는 <b>${has[0].g.name}</b>에만 있어요.`] : []; }),
  ].filter(Boolean);
}
function draw() {
  picked.hidden = !on.length; form.hidden = on.length >= MAX;
  picked.innerHTML = on.map((g) => `<li><b>${g.name}</b><button type="button" class="btn sub" data-drop="${g.id}" aria-label="${g.name} 빼기">빼기</button></li>`).join("");
  const min = minutes(), t = on.length ? minutesFrom(graph, on[0].station) : null;
  const next = gyms.filter((g) => !on.includes(g)).map((g) => [g, t ? t.get(g.station) ?? 999 : min(g) ?? 999 - g.seen]).sort((a, b) => a[1] - b[1] || b[0].seen - a[0].seen).slice(0, 4);
  near.hidden = on.length >= MAX;
  near.innerHTML = `<b>${on.length ? `${on[0].name}에서 가까운 암장` : min(gyms[0]) != null ? "출발역에서 가까운 암장" : "AI 답변에 자주 나온 암장"}</b>${chips(next.map(([g]) => [g.id, g.name]), null, "바로 넣기")}`;
  if (on.length < 2) { out.innerHTML = `<div class="card"><h2>${on.length ? "한 곳만 더 골라 주세요" : "두 곳을 골라 주세요"}</h2><p>새 문제, 가는 시간, 일일권, 처음 풀 색을 나란히 보여 드려요.</p></div>`; return; }
  const rows = on.map((g) => ({ g, wall: wallOf(g), min: min(g), v: visits(g.id)[0], since: sinceOf(g) })), diff = points(rows);
  const line = (name, f) => { const cells = rows.map(f); return cells.some(Boolean) ? `<tr><th scope="row">${name}</th>${cells.map((c) => `<td>${c || `<small>모름</small>`}</td>`).join("")}</tr>` : ""; };
  out.innerHTML = `<h2>이런 점이 달라요</h2><div class="card">${diff.length ? `<ul class="group">${diff.map((d) => `<li>${d}</li>`).join("")}</ul>` : `<p>알려진 정보로는 비슷해요. 가까운 곳으로 가도 좋아요.</p>`}</div>
<table class="vs"><thead><tr><td></td>${rows.map(({ g, wall }) => `<th scope="col">${hold(startColor(g.key), wall?.n ?? null)}<a href="../gym/${g.id}/">${g.name}</a></th>`).join("")}</tr></thead><tbody>${[
    line("처음 풀 색", ({ g }) => { const c = startColor(g.key); return c && tape(c); }),
    line("새 문제", ({ g, wall }) => (wall ? `<b>${ago(wall.n)}</b>` : g.every ? `${cycle(g.every.v)} 바뀐대요` : "")),
    line("가는 시간", (r) => trip(r.min)),
    line("일일권", ({ g }) => g.pass),
    line("난이도", ({ g }) => g.feel && (g.feel.v < 0 ? "쉬운 편" : "어려운 편")),
    ...wants.filter((w) => w.key !== "fresh").map((w) => line(w.label, ({ g }) => g.why[w.key] && `있대요<br><small>답변 ${g.why[w.key].n}개</small>`)),
    line("이름이 나온 답변", ({ g }) => `${g.seen}개`),
    line("다녀온 날", ({ v, since }) => rows.some((r) => r.v) && (!v ? "<small>없음</small>" : `${Number(v.d.slice(5, 7))}월 ${Number(v.d.slice(8))}일${sinceText(since) && `<br><small>${sinceText(since)}</small>`}`))].join("")}</tbody></table>
<button type="button" class="btn wide" id="share">비교 링크 복사하기</button><p class="note">“모름”은 AI 답변에 그런 말이 없었다는 뜻이에요. 새 문제, 일일권, 난이도와 답변 수는 AI 답변의 말이라 실제와 다를 수 있어요. 암장 이름을 누르면 근거를 볼 수 있어요.</p>`;
}
const save = () => { history.replaceState(null, "", on.length ? `#${on.map((g) => g.id)}` : location.pathname); draw(); };
const put = (g) => { on = [...on, g].slice(0, MAX); input.value = ""; err.textContent = ""; save(); };
form.onsubmit = (e) => {
  e.preventDefault();
  const q = norm(input.value), hit = q ? gyms.filter((g) => norm(g.name) === q || norm(`${g.name}${g.aka ?? ""}`).includes(q)) : [], g = hit.find((x) => norm(x.name) === q) ?? (hit.length === 1 ? hit[0] : null);
  err.textContent = !q ? "암장 이름을 넣어 주세요." : !hit.length ? "아는 암장이 아니에요. 목록에서 골라 주세요." : !g ? `${hit.length}곳이 있어요. 지점까지 적어 주세요.` : on.includes(g) ? "이미 넣은 암장이에요." : "";
  if (!err.textContent) put(g);
};
input.onchange = () => { if (gyms.some((g) => g.name === input.value)) form.requestSubmit(); }; // 목록에서 고르면 바로 넣는다
near.onclick = (e) => { const b = e.target.closest("[data-v]"); if (b) put(byId(b.dataset.v)); };
picked.onclick = (e) => { const b = e.target.closest("[data-drop]"); if (!b) return; on = on.filter((g) => g.id !== b.dataset.drop); save(); };
out.onclick = (e) => { if (e.target.id === "share") copy(e.target, location.href); };
addEventListener("hashchange", () => { on = read(); draw(); });
onMe(draw);
