// 리드 시설까지 가는 시간을 내 출발역으로 채운다
import { me, onMe, openMe, graph } from "./ui.js";
import { minutesFrom } from "./core.js";
import { stop } from "./parts.js";
onMe(() => {
  const t = me.station ? minutesFrom(graph, me.station) : null;
  for (const el of document.querySelectorAll("[data-from]")) { const min = t?.get(el.dataset.from); if (t) el.textContent = min == null ? "지도에서 확인하세요" : min ? `${stop(me.station)}에서 ${stop(el.dataset.from)}까지 지하철 ${min}분쯤` : `${stop(me.station)} 근처`; }
});
for (const b of document.querySelectorAll("[data-from] button")) b.onclick = () => openMe("출발역을 넣으면 가는 시간을 알려 드려요. 색은 나중에 골라도 돼요.");
