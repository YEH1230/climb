import { $, me, onMe, tell, setMe, graded, toBrand, feltOf, feltBox } from "./ui.js";
import { colorSpot } from "./core.js";
import { grades } from "./data.js";
import { swapBox } from "./swap.js";
import { convTable, josa, rungs, splitText, tape } from "./parts.js";
const wall = $(".wall"), band = $(".band"), man = $(".climber"), out = $("#result");
let felt = grades.brands[history.state?.felt]?.colors.length ? history.state.felt : "seoulforest";
const bar = document.createElement("div"); bar.className = "look"; $("#split").before(bar);
let look = Object.hasOwn(grades.brands, history.state?.look?.brand) && colorSpot(grades.brands[history.state.look.brand], history.state.look.color) ? history.state.look : null; // 눌러서 견주어 보는 색. 없으면 내 색
const Y = rungs(graded.map(([, b]) => b)); // 줄마다의 높이
function draw() {
  if (look && look.brand === me.brand && look.color === me.color) look = null;
  const at = look ?? me;
  const from = grades.brands[at.brand], c = colorSpot(from, at.color), res = Object.fromEntries(graded.map(([k]) => [k, toBrand(k, at)]));
  wall.classList.add("on"); band.hidden = false;
  band.style.setProperty("--a", Y[c[1]]); band.style.setProperty("--n", Y[c[2] + 1] - Y[c[1]]);
  for (const h of wall.querySelectorAll(".block")) {
    const r = res[h.dataset.b];
    h.classList.toggle("hit", r?.match === h.dataset.c || !!r?.also?.includes(h.dataset.c));
    h.classList.toggle("me-here", h.dataset.b === at.brand && h.dataset.c === at.color);
  }
  const w = wall.getBoundingClientRect(), r = wall.querySelector(".me-here")?.getBoundingClientRect(); // 후기에만 있는 색은 표에 칸이 없다
  man.style.display = r ? "" : "none";
  if (r) man.style.transform = `translate(${r.right - w.left - 30}px, ${r.top - w.top + r.height / 2 - 24}px)`;
  man.dataset.c = at.color;
  $("#split").innerHTML = graded.filter(([k]) => k !== at.brand && res[k].split).map(([k, b]) => `${b.name}: ${splitText(res[k].split, (b.alt ?? from.alt)?.url)}${b.colors.some((c) => c[0] === res[k].match) ? "" : ` 비교표에 ${res[k].match} 칸이 없어 그림에는 켜지 않았어요.`}`).join("<br>");
  const box = $("#swap"), before = box.querySelector("[aria-pressed=true]")?.dataset.v ?? location.hash.slice(1); // 고른 암장은 색을 바꿔도 그대로
  swapBox(box, { brand: at.brand, color: at.color }, new URL("../", location.href), before);
  out.innerHTML = `<h2>${from.name} ${tape(at.color)}${josa(at.color, "을", "를")} 푼다면</h2>${convTable(graded.filter(([k]) => k !== at.brand).map(([k, b]) => [b.name, res[k], feltOf(k) || feltOf(at.brand)]))}`;
  bar.hidden = !look; bar.innerHTML = look ? `<p>${from.name} ${tape(at.color)}${josa(at.color, "으로", "로")} 보고 있어요.</p><div class="acts"><button type="button" class="btn sub" data-keep="1">내 색으로 저장하기</button><button type="button" class="btn sub" data-keep="">${me.known ? `내 색 ${me.color}${josa(me.color, "으로", "로")} 돌아가기` : "처음 색으로 돌아가기"}</button></div>` : "";
  tell(`${from.name} ${at.color} 기준으로 바꿨어요`);
}
const keepState = () => history.replaceState({ felt, look }, "");
// 표의 칸을 누르면 그 색으로 견주어 보기만 한다. 저장된 내 색은 "내 색으로 저장하기"를 눌러야 바뀐다.
wall.onclick = (e) => { const h = e.target.closest(".block"); if (!h || e.metaKey || e.ctrlKey) return; e.preventDefault(); look = { brand: h.dataset.b, color: h.dataset.c }; draw(); keepState(); };
bar.onclick = (e) => { const b = e.target.closest("[data-keep]"); if (!b) return; if (b.dataset.keep) setMe({ ...look, first: false }); else { look = null; draw(); } keepState(); out.querySelector("h2").tabIndex = -1; out.querySelector("h2").focus({ preventScroll: true }); };
const drawFelt = () => { for (const x of $("#felt-gym").querySelectorAll("[data-v]")) x.setAttribute("aria-pressed", x.dataset.v === felt); feltBox($("#felt"), felt, draw); };
$("#felt-gym").onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; felt = b.dataset.v; keepState(); drawFelt(); };
drawFelt(); onMe(draw); addEventListener("resize", draw);
