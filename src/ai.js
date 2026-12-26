import { readAnswer, spell } from "./answers.js";
import { $, onMe, minutes, startColor, wallOf } from "./ui.js";
import { gyms, closed, grades } from "./data.js";
import { gymRow, tape } from "./parts.js";
const paste = $("#paste"), out = $("#found");
function check() {
  const text = paste.value.trim(), r = readAnswer(spell(text) || paste.placeholder.replace("예: ", ""), { gyms, closed }), min = minutes();
  const items = r.closed.map((x) => { const c = closed.find((y) => y.id === x.id); return `<li class="gym plain shut"><p><b>${c.name}</b> 가지 마세요. ${c.date.replaceAll("-", ".")}에 문을 닫았어요.</p></li>`; });
  let open = 0;
  for (const b of r.brands) {
    const list = gyms.filter((g) => b.gyms.includes(g.id)), name = grades.brands[b.id].name, color = startColor(b.id);
    if (!list.length && r.closed.some((x) => closed.find((c) => c.id === x.id).brand === b.id)) continue;
    if (!list.length) items.push(`<li class="gym plain"><p><b>${name}</b> 어느 지점인지 답변에 없어요.${color ? ` ${tape(color)}부터 풀면 돼요.` : ""}</p></li>`);
    open += list.length;
    items.push(...list.map((g) => gymRow(g, { up: "../", color: startColor(g.key), wall: wallOf(g), min: min(g) })));
  }
  const head = !items.length ? "아는 암장 이름을 찾지 못했어요" : r.closed.length ? `문 닫은 곳 ${r.closed.length}곳, 갈 수 있는 곳 ${open}곳` : `문 닫은 곳은 없어요`;
  out.innerHTML = `${text ? "" : `<p class="note">예시 답변을 확인한 결과예요. 받은 답변을 붙여 넣어 보세요.</p>`}<h2>${head}</h2>${items.length ? `<ul class="list">${items.join("")}</ul>` : `<p>지금은 더클라임, 서울숲클라이밍, 피커스, 클라이밍파크, 손상원, 신촌담장의 서울 지점만 알아요.</p>`}`;
}
$("#chk").onsubmit = (e) => { e.preventDefault(); check(); out.scrollIntoView({ block: "nearest" }); };
onMe(check);
