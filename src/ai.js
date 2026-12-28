import { readAnswer, spell, unsureShut } from "./answers.js";
import { $, onMe, tell, minutes, startColor, wallOf } from "./ui.js";
import { gyms, closed, grades, wants } from "./data.js";
import { gymRow, tape, dayText, cycle } from "./parts.js";
const paste = $("#paste"), out = $("#found");
// 붙여 넣은 답변이 한 말을 GenRank.com 8주치 답변과 견준다: [같은지, 문장]
function compare(g, facts) {
  const mine = facts.filter((f) => f.gym === g.id), of = (k) => mine.filter((f) => f.kind === k), out = [], days = of("day").map((f) => f.v).sort();
  if (days.length) out.push(!g.days ? [0, `${dayText(days)} 새 문제는 다른 답변에 없던 말이에요.`] : days.every((d) => g.days.includes(d)) ? [1, `${dayText(days)} 새 문제는 ${g.plan.answers ? `AI 답변 ${g.plan.answers}개` : "지점 안내"}와 같아요.`] : [-1, `이 답변은 ${dayText(days)}, ${g.plan.answers ? `다른 AI 답변 ${g.plan.answers}개는` : "지점 안내는"} ${dayText(g.days)}이라고 해요.`]);
  else for (const f of of("every").slice(0, 1)) if (g.every) out.push(f.v === g.every.v ? [1, `${cycle(f.v)} 바뀐다는 말은 다른 AI 답변 ${g.every.n}개와 같아요.`] : [-1, `이 답변은 ${cycle(f.v)}, 다른 AI 답변 ${g.every.n}개는 ${cycle(g.every.v)} 바뀐다고 해요.`]);
  for (const f of of("pass").slice(0, 1)) if (g.paid) out.push(g.paid.v.includes(f.v) ? [1, `일일권 ${f.v.toLocaleString("ko")}원은 다른 답변과 같아요.`] : [-1, `이 답변은 일일권 ${f.v.toLocaleString("ko")}원, 다른 답변은 ${g.pass}이라고 해요.`]);
  for (const w of wants) if (of(w.key).length) out.push(g.why[w.key] ? [1, `${w.label} 이야기는 다른 AI 답변 ${g.why[w.key].n}개에도 있어요.`] : [0, `${w.label} 이야기는 다른 답변에 없던 말이에요.`]);
  return out.length ? `<ul class="said">${out.map(([v, t]) => `<li${v < 0 ? ' class="bad"' : ""}>${v < 0 ? "<b>말이 달라요.</b> " : ""}${t}</li>`).join("")}</ul>` : "";
}
function check() {
  const text = paste.value.trim(), r = readAnswer(spell(text) || paste.placeholder.replace("예: ", ""), { gyms, closed }), min = minutes();
  const spot = (x) => closed.find((c) => c.id === x.id), sure = r.closed.filter((x) => !unsureShut(x, r, spot(x))).length, vague = r.closed.length - sure;
  const items = r.closed.map((x) => { const c = spot(x), day = c.date.replaceAll("-", "."), near = c.mix && gyms.find((g) => g.id === c.mix.gym); return `<li class="gym plain shut"><p>${unsureShut(x, r, c) ? `<b>${c.name}</b>은 ${day}에 문을 닫았어요. ${near.name}을 말한 것일 수도 있으니 어느 지점인지 확인하세요.` : `<b>${c.name}</b> 가지 마세요. ${day}에 문을 닫았어요.`}</p></li>`; });
  let open = 0;
  for (const b of r.brands) {
    const list = gyms.filter((g) => b.gyms.includes(g.id)), name = grades.brands[b.id].name, color = startColor(b.id);
    if (!list.length && r.closed.some((x) => spot(x).brand === b.id)) continue;
    if (!list.length) items.push(`<li class="gym plain"><p><b>${name}</b> 어느 지점인지 답변에 없어요.${color ? ` 난이도 ${tape(color)}부터 풀면 돼요.` : ""}</p></li>`);
    open += list.length;
    items.push(...list.map((g) => gymRow(g, { up: "../", color: startColor(g.key), wall: wallOf(g), min: min(g), more: compare(g, r.facts) })));
  }
  const head = !items.length ? "아는 암장 이름을 찾지 못했어요" : sure ? `문 닫은 곳 ${sure}곳, 갈 수 있는 곳 ${open}곳` : vague ? "어느 지점인지 확인할 곳이 있어요" : "문 닫은 곳은 없어요";
  out.innerHTML = `${text ? "" : `<p class="note">예시 답변을 확인한 결과예요. 받은 답변을 붙여 넣어 보세요.</p>`}<h2>${head}</h2>${items.length ? `<ul class="list">${items.join("")}</ul>${r.facts.some((f) => f.gym) ? `<p class="note">GenRank.com이 8주 동안 모은 AI 답변과 견줬어요. 여러 답변이 같아도 확인된 사실은 아니니 암장 공지를 보세요.</p>` : ""}` : `<p>지금은 더클라임, 서울숲클라이밍, 피커스, 클라이밍파크, 손상원, 신촌담장의 서울 지점만 알아요.</p>`}`;
  tell(head);
}
$("#chk").onsubmit = (e) => { e.preventDefault(); history.replaceState({ paste: paste.value }, ""); check(); out.scrollIntoView({ block: "nearest" }); };
if (history.state?.paste) paste.value = history.state.paste; // 다른 화면에 다녀오거나 새로고침해도 이 탭에서는 그대로
onMe(check);
