import { $, me, onMe, tell, setMe, hasColor, graded, toBrand, feltOf } from "./ui.js";
import { colorSpot } from "./core.js";
import { grades } from "./data.js";
import { swapBox } from "./swap.js";
import { convTable, josa, rungs, splitText, tape } from "./parts.js";
const wall = $(".wall"), band = $(".band"), man = $(".climber"), out = $("#result");
const bar = document.createElement("div"); bar.className = "look"; $("#split").before(bar);
// 주소의 #에는 눌러 본 색과 바꿔 볼 암장을 적는다: #theclimb-빨강,park. 둘 다 없어도 된다.
let look = null, mate = ""; // look: 눌러서 견주어 보는 색. 없으면 내 색. mate: 바꿔 볼 암장
function read() {
  let l = []; try { l = decodeURIComponent(location.hash.slice(1)).split(","); } catch {}
  const seen = l.map((x) => ({ brand: x.slice(0, x.lastIndexOf("-")), color: x.slice(x.lastIndexOf("-") + 1) })).find((x) => hasColor(x.brand, x.color));
  look = seen ?? null; mate = l.find((x) => graded.some(([k]) => k === x)) ?? "";
}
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
  const name = wall.querySelector(".me-here"); man.style.display = ""; // 색 이름을 덮을 만큼 칸이 좁거나 글자가 크면 그림을 뺀다
  if (!r || r.width < parseFloat(getComputedStyle(name).fontSize) * 2 + 8 + man.getBoundingClientRect().width) man.style.display = "none";
  if (r) man.style.transform = `translate(${r.right - w.left - 30}px, ${r.top - w.top + r.height / 2 - 24}px)`;
  man.dataset.c = at.color;
  $("#split").innerHTML = graded.filter(([k]) => k !== at.brand && res[k].split).map(([k, b]) => `${b.name}: ${splitText(res[k].split, (b.alt ?? from.alt)?.url)}${b.colors.some((c) => c[0] === res[k].match) ? "" : ` 비교표에 ${res[k].match} 칸이 없어 그림에는 켜지 않았어요.`}`).join("<br>");
    swapBox($("#swap"), { brand: at.brand, color: at.color }, new URL("../", location.href), mate, (k) => { mate = k; keep(); });
  out.innerHTML = `<h2>${from.name} ${tape(at.color)}${josa(at.color, "을", "를")} 푼다면</h2>${convTable(graded.filter(([k]) => k !== at.brand).map(([k, b]) => [b.name, res[k], feltOf(k) || feltOf(at.brand)]))}`;
  bar.hidden = !look; bar.innerHTML = look ? `<p>${from.name} ${tape(at.color)}${josa(at.color, "으로", "로")} 보고 있어요.</p><div class="acts"><button type="button" class="btn sub" data-keep="1">내 색으로 저장하기</button><button type="button" class="btn sub" data-keep="">${me.known ? `내 색 ${me.color}${josa(me.color, "으로", "로")} 돌아가기` : "처음 색으로 돌아가기"}</button></div>` : "";
  tell(`${from.name} ${at.color} 기준으로 바꿨어요`);
}
const keep = () => { const l = [look && `${look.brand}-${look.color}`, mate].filter(Boolean); history.replaceState(null, "", l.length ? `#${l.map(encodeURIComponent)}` : location.pathname); };
addEventListener("hashchange", () => { read(); draw(); });
// 표의 칸을 누르면 그 색으로 견주어 보기만 한다. 저장된 내 색은 "내 색으로 저장하기"를 눌러야 바뀐다.
wall.onclick = (e) => { const h = e.target.closest(".block"); if (!h || e.metaKey || e.ctrlKey) return; e.preventDefault(); look = { brand: h.dataset.b, color: h.dataset.c }; draw(); keep(); };
bar.onclick = (e) => { const b = e.target.closest("[data-keep]"); if (!b) return; if (b.dataset.keep) setMe({ ...look, first: false }); else { look = null; draw(); } keep(); out.querySelector("h2").tabIndex = -1; out.querySelector("h2").focus({ preventScroll: true }); };
read(); onMe(draw); addEventListener("resize", draw);
