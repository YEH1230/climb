import { $, me, onMe, tell, setMe, graded, toBrand, feltOf, feltBox } from "./ui.js";
import { colorSpot } from "./core.js";
import { grades } from "./data.js";
import { swapBox } from "./swap.js";
import { convTable, josa, rungs, splitText, tape } from "./parts.js";
const wall = $(".wall"), band = $(".band"), man = $(".climber"), out = $("#result");
let felt = grades.brands[history.state?.felt]?.colors.length ? history.state.felt : "seoulforest";
const Y = rungs(graded.map(([, b]) => b)); // 줄마다의 높이
function draw() {
  const from = grades.brands[me.brand], c = colorSpot(from, me.color), res = Object.fromEntries(graded.map(([k]) => [k, toBrand(k)]));
  wall.classList.add("on"); band.hidden = false;
  band.style.setProperty("--a", Y[c[1]]); band.style.setProperty("--n", Y[c[2] + 1] - Y[c[1]]);
  for (const h of wall.querySelectorAll(".block")) {
    const r = res[h.dataset.b];
    h.classList.toggle("hit", r?.match === h.dataset.c || !!r?.also?.includes(h.dataset.c));
    h.classList.toggle("me-here", h.dataset.b === me.brand && h.dataset.c === me.color);
  }
  const w = wall.getBoundingClientRect(), r = wall.querySelector(".me-here")?.getBoundingClientRect(); // 후기에만 있는 색은 표에 칸이 없다
  man.style.display = r ? "" : "none";
  if (r) man.style.transform = `translate(${r.right - w.left - 30}px, ${r.top - w.top + r.height / 2 - 24}px)`;
  man.dataset.c = me.color;
  $("#split").innerHTML = graded.filter(([k]) => k !== me.brand && res[k].split).map(([k, b]) => `${b.name}: ${splitText(res[k].split, (b.alt ?? from.alt)?.url)}${b.colors.some((c) => c[0] === res[k].match) ? "" : ` 비교표에 ${res[k].match} 칸이 없어 그림에는 켜지 않았어요.`}`).join("<br>");
  const box = $("#swap"), before = box.querySelector("[aria-pressed=true]")?.dataset.v ?? location.hash.slice(1); // 고른 암장은 색을 바꿔도 그대로
  swapBox(box, { brand: me.brand, color: me.color }, new URL("../", location.href), before);
  out.innerHTML = `<h2>${from.name} ${tape(me.color)}${josa(me.color, "을", "를")} 푼다면</h2>${convTable(graded.filter(([k]) => k !== me.brand).map(([k, b]) => [b.name, res[k], feltOf(k) || feltOf(me.brand)]))}`;
  tell(`${from.name} ${me.color} 기준으로 바꿨어요`);
}
wall.onclick = (e) => { const h = e.target.closest(".block"); if (!h || e.metaKey || e.ctrlKey) return; e.preventDefault(); setMe({ brand: h.dataset.b, color: h.dataset.c }); };
const drawFelt = () => { for (const x of $("#felt-gym").querySelectorAll("[data-v]")) x.setAttribute("aria-pressed", x.dataset.v === felt); feltBox($("#felt"), felt, draw); };
$("#felt-gym").onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; felt = b.dataset.v; history.replaceState({ felt }, ""); drawFelt(); };
drawFelt(); onMe(draw); addEventListener("resize", draw);
