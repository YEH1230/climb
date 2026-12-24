import { convert, nearestColors } from "./core.js";
import { el, tape, store, shiftOf, pickMine } from "./ui.js";
const { grades } = JSON.parse(document.getElementById("data").textContent), $ = (s) => document.getElementById(s);
const here = $("here"), mine = $("mine"), cv = $("cv"), dot = $("dot"), out = $("verdict"), pal = $("palette");
const cx = cv.getContext("2d", { willReadFrequently: true });
let seen = null, real = false;
const PAINT = { 흰색: "#f2f2ee", 노랑: "#f2ce28", 주황: "#ec7e22", 초록: "#288c48", 파랑: "#2c6ed4", 남색: "#1c3070", 빨강: "#ce2a2a", 핑크: "#e25496", 보라: "#7640b2", 회색: "#8c8f8f", 갈색: "#744a2a", 검정: "#1a1a1c" };
// 사진을 찍기 전에 눌러 볼 연습용 벽: 고른 암장이 쓰는 색으로 홀드를 그린다
function practice() {
  cv.width = 1000; cv.height = 620;
  cx.fillStyle = "#cfc6b8"; cx.fillRect(0, 0, 1000, 620);
  cx.fillStyle = "#c2b8a8"; cx.beginPath(); cx.moveTo(0, 620); cx.lineTo(0, 330); cx.lineTo(430, 250); cx.lineTo(1000, 400); cx.lineTo(1000, 620); cx.fill();
  cx.fillStyle = "#8f8778"; for (let y = 40; y < 620; y += 90) for (let x = 45; x < 1000; x += 91) { cx.beginPath(); cx.arc(x, y, 5, 0, 7); cx.fill(); }
  const list = [...colors()].reverse();
  list.forEach(([c], i) => { for (const k of [0, 1]) {
    const x = 90 + ((i * 2 + k) * 263) % 830, y = 545 - (i * 470) / (list.length - 1) + (k ? -38 : 22), r = 40 + ((i + k) % 3) * 7;
    cx.save(); cx.translate(x, y); cx.rotate((i * 1.7 + k) % 3);
    cx.fillStyle = "#0003"; cx.beginPath(); cx.ellipse(5, 9, r, r * 0.68, 0, 0, 7); cx.fill();
    cx.fillStyle = PAINT[c]; cx.beginPath(); cx.moveTo(-r, 0); cx.bezierCurveTo(-r, -r * 0.9, r * 0.4, -r, r, -r * 0.25); cx.bezierCurveTo(r * 1.15, r * 0.5, -r * 0.3, r * 1.05, -r, 0); cx.fill();
    cx.restore();
  } });
}
pickMine(mine);
if (store.get("here") && grades.brands[store.get("here")]?.colors.length) here.value = store.get("here");
const colors = () => grades.brands[here.value].colors;
function verdict(color) {
  seen = color;
  const [b, c] = mine.value.split(":"), list = colors(), name = grades.brands[here.value].name;
  const r = here.value === b ? { match: c } : convert(grades, b, c, here.value, shiftOf(here.value) - shiftOf(b));
  const at = list.findIndex((x) => x[0] === color);
  const mineAt = r.match ? list.findIndex((x) => x[0] === r.match) : r.beyond === "hard" ? -1 : list.length;
  const gap = mineAt - at; // 양수면 이 색이 내 색보다 어렵다
  const say = gap === 0 ? "딱 내 수준입니다. 붙어 보세요." : gap === 1 ? "한 단계 위입니다. 도전할 만합니다." : gap > 1 ? `${gap}단계 위입니다. 오늘은 구경만 하세요.` : gap === -1 ? "한 단계 아래입니다. 몸풀기로 좋습니다." : `${-gap}단계 아래입니다. 가볍게 지나가세요.`;
  const back = here.value === b ? null : convert(grades, here.value, color, b, shiftOf(b) - shiftOf(here.value));
  const next = el("p", "", "여기서 풀 색: ", ...(r.match ? [tape(r.match)] : [r.beyond === "hard" ? "가장 어려운 색도 쉬울 수 있습니다" : tape(r.start)]));
  out.replaceChildren(el("h2", "", tape(color), ` ${say}`), ...(back?.match ? [el("p", "", `${grades.brands[b].name}이라면 `, tape(back.match), " 근처입니다.")] : []), next);
  palette();
}
function palette() {
  pal.replaceChildren(...[...colors()].reverse().map(([c]) => { const b = el("button", c === seen ? "on" : "", tape(c)); b.type = "button"; b.setAttribute("aria-pressed", c === seen); b.onclick = () => { dot.hidden = true; verdict(c); }; return b; }));
}
$("file").addEventListener("change", async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const img = await createImageBitmap(f, { imageOrientation: "from-image" }), k = Math.min(1, 1000 / Math.max(img.width, img.height));
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cx.drawImage(img, 0, 0, cv.width, cv.height); img.close();
    real = true; dot.hidden = true; seen = null; palette();
    out.replaceChildren(el("p", "", "문제의 시작 테이프나 홀드를 누르세요."));
  } catch { out.replaceChildren(el("p", "", "이 사진은 열 수 없습니다. 다른 사진을 고르거나 아래에서 색을 골라 주세요.")); }
  e.target.value = "";
});
cv.addEventListener("click", (e) => {
  const r = cv.getBoundingClientRect(), k = cv.width / r.width, x = Math.round((e.clientX - r.left) * k), y = Math.round((e.clientY - r.top) * k), s = 4;
  const x0 = Math.max(0, x - s), y0 = Math.max(0, y - s), d = cx.getImageData(x0, y0, Math.min(2 * s + 1, cv.width - x0), Math.min(2 * s + 1, cv.height - y0)).data;
  const mid = (o) => { const v = []; for (let i = o; i < d.length; i += 4) v.push(d[i]); return v.sort((a, b) => a - b)[v.length >> 1]; };
  const rgb = [mid(0), mid(1), mid(2)], [first, second] = nearestColors(rgb, colors().map((c) => c[0]));
  dot.hidden = false; dot.style.left = `${e.clientX - r.left}px`; dot.style.top = `${e.clientY - r.top}px`; dot.style.background = `rgb(${rgb})`;
  verdict(first);
  if (real) out.append(el("p", "note", `조명에 따라 ${second}일 수도 있습니다. 다르면 아래에서 고쳐 주세요.`));
});
here.addEventListener("change", () => { store.set("here", here.value); seen = null; dot.hidden = true; palette(); if (!real) practice(); out.replaceChildren(el("p", "", "홀드를 누르거나 아래에서 색을 골라 주세요.")); });
mine.addEventListener("change", () => seen && verdict(seen));
palette();
practice();
