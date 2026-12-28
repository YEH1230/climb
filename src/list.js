// 미리 만들어 둔 목록(암장 전체, 요일별)을 내 색과 출발역으로 고쳐 보여 준다
import { onMe, byId, minutes, startColor, wallOf } from "./ui.js";
import { gymRow } from "./parts.js";
const rows = [...document.querySelectorAll(".gym[data-id]")].map((li) => ({ li, id: li.dataset.id, up: li.querySelector("a").getAttribute("href").split("gym/")[0], tags: [...li.querySelectorAll(".tags i")].map((x) => x.textContent) }));
onMe(() => {
  const min = minutes(), box = document.createElement("ul");
  for (const r of rows) { const g = byId(r.id); box.innerHTML = gymRow(g, { up: r.up, color: startColor(g.key), wall: wallOf(g), min: min(g), tags: r.tags }); r.li.querySelector(".gym-link").replaceWith(box.querySelector(".gym-link")); }
});
