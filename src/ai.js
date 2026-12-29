import { readAnswer, unsureShut } from "./answers.js";
import { ours, strangers } from "./strangers.js";
import { $, graph, places, onMe, tell, minutes, startColor, wallOf } from "./ui.js";
import { gyms, closed, grades, wants } from "./data.js";
import { esc, josa, gymRow, dateText, link, linked, tape, dayText, cycle } from "./parts.js";
const paste = $("#paste"), out = $("#found");
// 붙여 넣은 답변이 한 말을 GenRank.com 8주치 답변과 견준다: [같은지, 문장]
function compare(g, facts) {
  const mine = facts.filter((f) => f.gym === g.id), of = (k) => mine.filter((f) => f.kind === k), out = [], days = of("day").map((f) => f.v).sort();
  if (days.length) out.push(!g.days ? [0, `${dayText(days)} 새 문제는 다른 답변에 없던 말이에요.`] : days.every((d) => g.days.includes(d)) ? [1, `${dayText(days)} 새 문제는 ${g.plan.answers ? link(g.plan.said.href, `다른 AI 답변 ${g.plan.answers}개`) : link(g.plan.said.href, "지점 안내")}와 같아요.`] : [-1, `이 답변은 ${dayText(days)}, ${g.plan.answers ? `${link(g.plan.said.href, `다른 AI 답변 ${g.plan.answers}개`)}는` : `${link(g.plan.said.href, "지점 안내")}는`} ${dayText(g.days)}이라고 해요.`]);
  else for (const f of of("every").slice(0, 1)) if (g.every) out.push(f.v === g.every.v ? [1, `${cycle(f.v)} 바뀐다는 말은 ${link(g.every.href, `다른 AI 답변 ${g.every.n}개`)}와 같아요.`] : [-1, `이 답변은 ${cycle(f.v)}, ${link(g.every.href, `다른 AI 답변 ${g.every.n}개`)}는 ${cycle(g.every.v)} 바뀐다고 해요.`]);
  for (const f of of("pass").slice(0, 1)) if (g.paid) out.push(g.paid.v.includes(f.v) ? [1, `일일권 ${f.v.toLocaleString("ko")}원은 ${link(g.paid.href, "다른 답변")}과 같아요.`] : [-1, `이 답변은 일일권 ${f.v.toLocaleString("ko")}원, ${link(g.paid.href, "다른 답변")}은 ${g.pass}이라고 해요.`]);
  for (const w of wants) if (of(w.key).length) out.push(g.why[w.key] ? [1, `${w.label} 이야기는 다른 답변에도 있어요. ${linked(g.why[w.key])}`] : [0, `${w.label} 이야기는 다른 답변에 없던 말이에요.`]);
  return out.length ? `<ul class="said">${out.map(([v, t]) => `<li${v < 0 ? ' class="bad"' : ""}>${v < 0 ? "<b>말이 달라요.</b> " : ""}${t}</li>`).join("")}</ul>` : "";
}
function check() {
  const text = paste.value.trim(), strange = text ? strangers(text, places, graph.stations) : [], r = readAnswer(text ? ours(text, places, graph.stations) : paste.placeholder.replace("예: ", ""), { gyms, closed }), min = minutes();
  const spot = (x) => closed.find((c) => c.id === x.id), sure = r.closed.filter((x) => !unsureShut(x, r, spot(x))).length, vague = r.closed.length - sure;
  const items = r.closed.map((x) => { const c = spot(x), day = dateText(c.date), near = c.mix && gyms.find((g) => g.id === c.mix.gym); return `<li class="gym plain shut"><p>${unsureShut(x, r, c) ? `<b>${c.name}</b>은 문을 닫았어요. ${near.name}을 말한 것일 수도 있어요.` : `<b>${c.name}</b><br>문을 닫았어요. AI가 옮긴 날짜는 ${day}이에요.`}</p></li>`; });
  let open = 0;
  for (const b of r.brands) {
    const only = gyms.filter((g) => g.brand === b.id), list = only.length === 1 ? only : gyms.filter((g) => b.gyms.includes(g.id)), // 지점이 하나뿐이면 묻지 않는다
      name = grades.brands[b.id].name, color = startColor(b.id);
    if (!list.length && r.closed.some((x) => spot(x).brand === b.id)) continue;
    if (!list.length && strange.some((x) => x.startsWith(name))) continue;
    if (!list.length) items.push(`<li class="gym plain"><p><b>${name}</b> 어느 지점인지 답변에 없어요.${color ? ` 난이도 ${tape(color)}부터 풀면 돼요.` : ""}</p></li>`);
    open += list.length;
    items.push(...list.map((g) => gymRow(g, { up: "../", color: startColor(g.key), wall: wallOf(g), min: min(g), more: compare(g, r.facts) })));
  }
  if (strange.length) items.push(`<li class="gym plain"><p>${strange.map((x) => `<b>${esc(x)}</b>`).join(", ")}${josa(strange.at(-1), "은", "는")} 서울 밖이거나 새벽이 모르는 곳이에요.</p></li>`);
  const head = strange.length && items.length === 1 ? "새벽이 모르는 곳이에요" : !items.length ? "아는 암장 이름을 찾지 못했어요" : sure ? `문 닫은 곳 ${sure}곳, 갈 만한 곳 ${open}곳` : vague ? "어느 지점인지 확인할 곳이 있어요" : "새벽이 아는 문 닫은 곳은 없어요";
  out.innerHTML = `${text ? "" : `<p class="note">예시 답변을 확인한 결과예요. 받은 답변을 붙여 넣어 보세요.</p>`}<h2>${head}</h2>${items.length ? `<ul class="list">${items.join("")}</ul>${r.facts.some((f) => f.gym) ? `<p class="note">GenRank.com이 모은 최근 8주 답변과 견줬어요. 답변이 같아도 확인된 사실은 아니에요.</p>` : ""}` : `<p>지금은 더클라임, 서울숲클라이밍, 피커스, 클라이밍파크, 손상원, 신촌담장의 서울 지점만 알아요.</p>`}`;
  tell(head);
}
$("#chk").onsubmit = (e) => { e.preventDefault(); history.replaceState({ paste: paste.value }, ""); check(); out.scrollIntoView({ block: "nearest" }); };
if (history.state?.paste) paste.value = history.state.paste; // 다른 화면에 다녀오거나 새로고침해도 이 탭에서는 그대로
addEventListener("pageshow", () => setTimeout(() => { const p = history.state?.paste; if (p && paste.value !== p) { paste.value = p; check(); } })); // 웹킷은 pageshow가 끝난 뒤에 칸을 비운다
onMe(check);
