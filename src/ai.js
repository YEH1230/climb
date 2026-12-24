import { convert, gradeKey, wallAge } from "./core.js";
import { readAnswer } from "./answers.js";
import { el, tape, store, shiftOf, pickMine } from "./ui.js";
const { grades, gyms, closed, days } = JSON.parse(document.getElementById("data").textContent), $ = (s) => document.getElementById(s);
const paste = $("paste"), mine = $("mine"), out = $("found");
pickMine(mine);
const start = (key) => {
  const [b, c] = mine.value.split(":");
  if (!grades.brands[key].colors.length) return ["색 자료가 아직 부족합니다"];
  const r = b === key ? { match: c } : convert(grades, b, c, key, shiftOf(key) - shiftOf(b));
  return r.match ? [tape(r.match), "부터"] : r.beyond === "hard" ? ["가장 어려운 색보다 위입니다"] : [tape(r.start), "부터"];
};
// 오늘 가면 벽이 얼마나 새것인지
function wallNote(g) {
  const mine = store.get("days", {})?.[g.id], d = days[g.id], list = mine === undefined ? d?.days : [mine];
  if (!list) return el("small", "", " 세팅 요일은 아직 모릅니다.");
  const n = wallAge(new Date().getDay(), list), t = `${list.map((x) => "일월화수목금토"[x]).join("·")}요일 세팅이라 ${n ? `지금 문제는 ${n}일 전 것입니다` : "오늘 새 문제가 나옵니다"}. `;
  return el("small", "", el("br"), t, ...(mine === undefined && d.by ? [Object.assign(el("a", "", d.by), { href: d.href, target: "_blank", rel: "noopener" }), `, GenRank.com ${d.week}`] : []));
}
function check() {
  const r = readAnswer(paste.value.trim() || paste.placeholder.replace("예: ", ""), { gyms, closed });
  const items = r.closed.map((x) => { const c = closed.find((y) => y.id === x.id); return el("li", "shut", el("b", "", c.name), ` ${c.date.replaceAll("-", ".")}에 문을 닫았습니다. 가지 마세요.`); });
  for (const b of r.brands) {
    const list = b.gyms.map((id) => gyms.find((g) => g.id === id));
    if (!list.length && r.closed.some((x) => closed.find((c) => c.id === x.id).brand === b.id)) continue;
    if (!list.length) items.push(el("li", "", el("b", "", grades.brands[b.id].name), " 어느 지점인지 답에 없습니다. ", ...start(b.id)));
    for (const g of list) items.push(el("li", "", Object.assign(el("a", "", g.name), { href: `../gym/${g.id}/` }), ` ${g.station}역. `, ...start(gradeKey(g)), wallNote(g)));
  }
  if (!items.length) return out.replaceChildren(el("p", "", "아는 암장 이름을 찾지 못했습니다. 지금은 더클라임, 서울숲클라이밍, 피커스, 클라이밍파크, 손상원, 신촌담장의 서울 지점만 봅니다."));
  const crew = Object.assign(el("a", "btn line", "크루와 갈 곳 고르기"), { href: "../crew/" });
  out.replaceChildren(el("h2", "", paste.value.trim() ? "검문 결과" : "예시 답을 검문한 결과"), el("ul", "plain", ...items), el("p", "note", r.color ? "이 답에는 색 이름이 나옵니다." : "이 답도 무슨 색부터 풀지는 말하지 않았습니다."), crew);
}
$("chk").addEventListener("submit", (e) => { e.preventDefault(); check(); });
mine.addEventListener("change", () => out.childElementCount && check());
check();
