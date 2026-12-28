// 색 통역 카드: "더클라임 파랑은 서울숲클라이밍에서 남색". 색마다 있는 주소에 상대 암장을 #으로 붙여 보낸다. 고른 암장은 지금 주소의 #에도 남아, 새로고침하거나 돌아와도 그대로다.
import { convert, foil } from "./core.js";
import { graded, share, tell } from "./ui.js";
import { grades } from "./data.js";
import { chips, matchBy, splitText, swapCard, swapText } from "./parts.js";
export function swapBox(host, from, root, to = "", moved = null) { // moved: 주소에 적는 일을 부른 쪽이 할 때
  const others = graded.filter(([k]) => k !== from.brand), pick = others.find(([k]) => k === to)?.[0] ?? foil(grades, from.brand, from.color), a = grades.brands[from.brand].name, b = grades.brands[pick].name, r = convert(grades, from.brand, from.color, pick);
  host.innerHTML = `<div class="field"><b>어느 암장 색으로 바꿔 볼까요?</b>${chips(others.map(([k, x]) => [k, x.name]), pick, "바꿔 볼 암장")}</div>${swapCard(a, from.color, b, r)}<p class="note">${r.split ? `${splitText(r.split, (grades.brands[pick].alt ?? grades.brands[from.brand].alt)?.url)}` : matchBy(r)} 암장이 정한 환산이 아니에요.</p><button type="button" class="btn wide" data-send>친구에게 보내기</button>`;
  host.onclick = (e) => {
    const x = e.target.closest("button"); if (!x) return;
    if (x.dataset.v) { moved ? moved(x.dataset.v) : history.replaceState(history.state, "", `#${x.dataset.v}`); swapBox(host, from, root, x.dataset.v, moved); tell(swapText(a, from.color, grades.brands[x.dataset.v].name, convert(grades, from.brand, from.color, x.dataset.v))); host.querySelector("[aria-pressed=true]").focus(); }
    else share(x, `${swapText(a, from.color, b, r)}. ${matchBy(r)}`, new URL(`color/${from.brand}-${encodeURIComponent(from.color)}/#${pick}`, root).href);
  };
  return pick;
}
