// 리드 시설까지 가는 시간을 내 출발역으로 채운다
import { me, onMe, graph } from "./ui.js";
import { minutesFrom } from "./core.js";
import { stop } from "./parts.js";
onMe(() => {
  const t = me.station ? minutesFrom(graph, me.station) : null;
  for (const el of document.querySelectorAll("[data-from]")) { const min = t?.get(el.dataset.from); el.textContent = !t ? "출발역을 넣으면 나와요" : min == null ? "지도에서 확인하세요" : min ? `${stop(me.station)}에서 ${stop(el.dataset.from)}까지 지하철 ${min}분쯤` : `${stop(me.station)} 근처`; }
});
