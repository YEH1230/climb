import { convert } from "./core.js";
import { el, tape, josa, store, shiftOf } from "./ui.js";
const { grades } = JSON.parse(document.getElementById("data").textContent);
const wall = document.querySelector(".wall"), band = wall.querySelector(".band"), man = wall.querySelector(".climber"), out = document.getElementById("result");
const graded = Object.entries(grades.brands).filter(([, b]) => b.colors.length);
let brand = "theclimb", color = "파랑";
const to = (k) => convert(grades, brand, color, k, shiftOf(k) - shiftOf(brand));
function draw() {
  const from = grades.brands[brand], c = from.colors.find((x) => x[0] === color);
  const res = Object.fromEntries(graded.map(([k]) => [k, k === brand ? { match: color, also: [] } : to(k)]));
  wall.classList.add("on");
  band.hidden = false;
  band.style.setProperty("--a", c[1]); band.style.setProperty("--n", c[2] - c[1] + 1);
  for (const h of wall.querySelectorAll(".hold")) {
    const r = res[h.dataset.b];
    h.classList.toggle("hit", r?.match === h.dataset.c || !!r?.also?.includes(h.dataset.c));
    h.classList.toggle("me", h.dataset.b === brand && h.dataset.c === color);
  }
  const me = wall.querySelector(".me"), w = wall.getBoundingClientRect(), r = me.getBoundingClientRect();
  man.style.transform = `translate(${r.right - w.left - 30}px, ${r.top - w.top + r.height / 2 - 24}px)`;
  man.dataset.c = color;
  const h2 = el("h2", "", tape(color), ` ${from.name} ${color}${josa(color, "을", "를")} 푼다면`);
  const table = el("table", "conv");
  table.innerHTML = "<thead><tr><th></th><th>첫 시도</th><th>몸풀기</th><th>도전</th></tr></thead>";
  const tb = table.createTBody();
  for (const [k, b] of graded) {
    if (k === brand) continue;
    const r = res[k], tr = tb.insertRow(), th = el("th", "", b.name); th.scope = "row";
    if (shiftOf(k) || shiftOf(brand)) th.append(el("small", "", "내 체감"));
    tr.append(th);
    const a = tr.insertCell();
    if (r.match) { a.append(tape(r.match)); r.also.forEach((x) => a.append(el("small", "", "또는"), tape(x))); }
    else if (r.beyond === "hard") a.textContent = "가장 어려운 색보다 위입니다";
    else a.append("가장 쉬운 ", tape(r.start), "부터");
    for (const x of [r.warmup, r.project]) { const td = tr.insertCell(); x ? td.append(tape(x)) : (td.textContent = "–"); }
  }
  out.replaceChildren(h2, table);
  felt();
}
wall.addEventListener("click", (e) => { const h = e.target.closest(".hold"); if (!h || e.metaKey || e.ctrlKey) return; e.preventDefault(); brand = h.dataset.b; color = h.dataset.c; store.set("me", [brand, color]); draw(); });

const sel = document.getElementById("felt-gym"), note = document.getElementById("felt-now");
sel.append(...graded.map(([k, b]) => Object.assign(el("option", "", b.name), { value: k })));
sel.value = "seoulforest";
function felt() {
  const n = shiftOf(sel.value) / 2, r = sel.value === brand ? null : to(sel.value), name = grades.brands[sel.value].name;
  const p = n ? `비교표보다 ${Math.abs(n)}단계 ${n > 0 ? "어렵게" : "쉽게"} 맞춰 두었습니다. ` : "";
  note.replaceChildren(p, ...(r?.match ? [`지금은 ${name}에서 `, tape(r.match), "부터 권합니다."] : []));
}
sel.addEventListener("change", felt);
document.getElementById("felt").addEventListener("click", (e) => {
  const b = e.target.closest("[data-s]"); if (!b) return;
  const s = Number(b.dataset.s), f = store.get("felt", {}) ?? {};
  f[sel.value] = s ? Math.max(-3, Math.min(3, (Number(f[sel.value]) || 0) + s)) : 0;
  store.set("felt", f); draw();
});
const me = store.get("me");
if (Array.isArray(me) && grades.brands[me[0]]?.colors.some((c) => c[0] === me[1])) [brand, color] = me;
draw();
addEventListener("resize", draw);
