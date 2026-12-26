import { nearestColors } from "./core.js";
import { $, onMe, store, toBrand } from "./ui.js";
import { grades } from "./data.js";
import { josa, tape, tapes } from "./parts.js";
const cv = $("#cv"), dot = $("#dot"), out = $("#verdict"), pal = $("#palette"), hereBox = $("#here"), cx = cv.getContext("2d", { willReadFrequently: true });
let here = grades.brands[store.get("here")]?.colors.length ? store.get("here") : "seoulforest", seen = null, second = null, real = false;
const PAINT = { 흰색: "#f2f2ee", 노랑: "#f2ce28", 주황: "#ec7e22", 초록: "#288c48", 파랑: "#2c6ed4", 남색: "#1c3070", 빨강: "#ce2a2a", 핑크: "#e25496", 보라: "#7640b2", 회색: "#8c8f8f", 갈색: "#744a2a", 검정: "#1a1a1c" };
const colors = () => grades.brands[here].colors;
// 사진을 올리기 전에 눌러 볼 연습용 벽: 고른 암장이 쓰는 색으로 홀드를 그린다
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
const hint = (t) => { seen = second = null; dot.hidden = true; out.innerHTML = `<h2>${t}</h2>`; palette(); };
const ready = () => hint(real ? "풀고 싶은 문제의 홀드를 누르세요" : "연습용 벽이에요. 홀드를 눌러 보세요");
const palette = () => { pal.innerHTML = tapes(colors(), seen, "벽의 색"); };
function verdict() {
  const list = colors(), r = toBrand(here), at = list.findIndex((x) => x[0] === seen);
  const mineAt = r.match ? list.findIndex((x) => x[0] === r.match) : r.beyond === "hard" ? -1 : list.length;
  const gap = mineAt - at; // 양수면 이 색이 내 색보다 어렵다
  const [say, tip] = gap === 0 ? ["딱 내 수준이에요", "바로 풀어 보세요."] : gap === 1 ? ["한 단계 위예요", "도전할 만해요."] : gap > 1 ? [`${gap}단계 위예요`, "오늘은 구경만 하세요."] : gap === -1 ? ["한 단계 아래예요", "몸풀기로 좋아요."] : [`${-gap}단계 아래예요`, "가볍게 풀 수 있어요."];
  const easy = r.beyond === "hard" ? null : r.match ?? r.start;
  out.innerHTML = `<h2>${tape(seen)} ${say}</h2><p>${tip} ${easy && easy !== seen ? `내가 처음 풀 색은 ${tape(easy)}${josa(easy, "이에요", "예요")}.` : ""}</p>${second ? `<p class="note">조명 때문에 ${second}일 수도 있어요. 다르면 아래에서 고쳐 주세요.</p>` : ""}`;
  palette();
}
pal.onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; seen = b.dataset.v; second = null; dot.hidden = true; verdict(); pal.querySelector("[aria-pressed=true]").focus(); };
$("#file").onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const img = await createImageBitmap(f, { imageOrientation: "from-image" }), k = Math.min(1, 1000 / Math.max(img.width, img.height));
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cx.drawImage(img, 0, 0, cv.width, cv.height); img.close(); real = true; ready(); cv.scrollIntoView({ block: "center" });
  } catch { hint("이 사진은 열 수 없어요. 다른 사진을 올리거나 아래에서 색을 고르세요"); }
  e.target.value = "";
};
cv.onclick = (e) => {
  const r = cv.getBoundingClientRect(), k = cv.width / r.width, x = Math.round((e.clientX - r.left) * k), y = Math.round((e.clientY - r.top) * k), s = 4;
  const x0 = Math.max(0, x - s), y0 = Math.max(0, y - s), d = cx.getImageData(x0, y0, Math.min(2 * s + 1, cv.width - x0), Math.min(2 * s + 1, cv.height - y0)).data;
  const mid = (o) => { const v = []; for (let i = o; i < d.length; i += 4) v.push(d[i]); return v.sort((a, b) => a - b)[v.length >> 1]; };
  const rgb = [mid(0), mid(1), mid(2)], near = nearestColors(rgb, colors().map((c) => c[0]));
  dot.hidden = false; dot.style.left = `${e.clientX - r.left}px`; dot.style.top = `${e.clientY - r.top}px`; dot.style.background = `rgb(${rgb})`;
  seen = near[0]; second = real ? near[1] : null; verdict();
};
const mark = () => { for (const b of hereBox.querySelectorAll("[data-v]")) b.setAttribute("aria-pressed", b.dataset.v === here); };
hereBox.onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; here = b.dataset.v; store.set("here", here); mark(); if (!real) practice(); ready(); };
mark(); practice(); ready(); onMe(() => seen && verdict());
