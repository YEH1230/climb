// 한 문제만 켜는 카메라. 카메라, 사진, 연습용 벽이 같은 길을 지난다: 그림 한 장 → 누른 홀드의 색 → 그 색만 남기기. 그림은 기기 밖으로 보내지 않는다.
import { picker, lightUp, wallColors, relight } from "./core.js";
import { $, onMe, store, toBrand } from "./ui.js";
import { grades } from "./data.js";
import { josa, tape, tapes } from "./parts.js";
const cv = $("#cv"), dot = $("#dot"), out = $("#verdict"), pal = $("#palette"), level = $("#level"), hereBox = $("#here"), all = $("#all"), cam = $("#cam"), wide = $("#wide"), cx = cv.getContext("2d", { willReadFrequently: true });
const ok = (k) => !!grades.brands[k]?.colors.length, asked = location.hash.slice(1); // 암장 화면에서 /photo/#seoulforest로 온다
let here = [asked, store.get("here")].find(ok) ?? "seoulforest", mode = "practice", base = null, first = null, ref = null, back = null, on = null, mark = null, video = null, starts = [], said = 0;
const PAINT = { 흰색: "#f2f2ee", 노랑: "#f2ce28", 주황: "#ec7e22", 초록: "#288c48", 파랑: "#2c6ed4", 남색: "#1c3070", 빨강: "#ce2a2a", 핑크: "#e25496", 보라: "#7640b2", 회색: "#8c8f8f", 갈색: "#744a2a", 검정: "#1a1a1c" };
const colors = () => grades.brands[here].colors;
const mine = () => { const r = toBrand(here); return r.beyond === "hard" ? null : r.match ?? r.start; };
const say = (h, p = "") => { out.innerHTML = `<h2>${h}</h2>${p && `<p>${p}</p>`}`; };

// 연습용 벽: 문제마다 홀드 색이 하나이고, 난이도는 시작 홀드에 붙은 표시의 색이다. 둘은 일부러 다르게 그린다.
function practice() {
  cv.width = 1000; cv.height = 620;
  cx.fillStyle = "#cfc6b8"; cx.fillRect(0, 0, 1000, 620);
  cx.fillStyle = "#c2b8a8"; cx.beginPath(); cx.moveTo(0, 620); cx.lineTo(0, 330); cx.lineTo(430, 250); cx.lineTo(1000, 400); cx.lineTo(1000, 620); cx.fill();
  cx.fillStyle = "#8f8778"; for (let y = 40; y < 620; y += 90) for (let x = 45; x < 1000; x += 91) { cx.beginPath(); cx.arc(x, y, 5, 0, 7); cx.fill(); }
  const names = colors().map((c) => c[0]), at = Math.max(0, names.indexOf(mine())), from = Math.min(Math.max(0, at - 2), names.length - 5), marks = names.slice(from, from + 5), left = ["초록", "핑크", "파랑", "노랑", "보라", "빨강"];
  const holds = marks.map((m) => left.splice(left.findIndex((c) => c !== m), 1)[0]);
  starts = [];
  marks.forEach((m, i) => { for (let k = 0; k < 6; k++) {
    const x = 105 + i * 180 + Math.sin(i * 2.1 + k * 1.9) * 78 + (k % 2 ? 26 : -20), y = 560 - k * 96 + ((i * 37) % 46) - 16, r = k ? 25 + ((i + k) % 3) * 6 : 38;
    cx.save(); cx.translate(x, y); cx.rotate((i * 1.7 + k) % 3);
    cx.fillStyle = "#0003"; cx.beginPath(); cx.ellipse(4, 7, r, r * 0.68, 0, 0, 7); cx.fill();
    cx.fillStyle = PAINT[holds[i]]; cx.beginPath(); cx.moveTo(-r, 0); cx.bezierCurveTo(-r, -r * 0.9, r * 0.4, -r, r, -r * 0.25); cx.bezierCurveTo(r * 1.15, r * 0.5, -r * 0.3, r * 1.05, -r, 0); cx.fill();
    cx.restore();
    if (!k) starts.push({ x, y, m });
  } });
  starts.forEach(sticker);
  mode = "practice"; base = cx.getImageData(0, 0, cv.width, cv.height);
  const s = starts.find((q) => q.m === mine()); // 처음부터 한 문제를 켜 둔다
  if (s) press(s.x, s.y, `연습용 벽에서 ${tape(s.m)} 표시가 붙은 문제만 켰어요`); else reset();
}
const sticker = ({ x, y, m }) => { cx.fillStyle = "#fff"; cx.fillRect(x + 12, y - 40, 44, 24); cx.fillStyle = PAINT[m]; cx.fillRect(x + 15, y - 37, 38, 18); };

// 지금 그림에 색 고르기를 입힌다. base는 고치지 않은 원래 그림이다.
function paint() {
  const d = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height), r = on && lightUp(d.data, d.width, d.height, on);
  cx.putImageData(d, 0, 0);
  if (mode === "practice") starts.forEach(sticker);
  return r;
}
function press(x, y, title) {
  const s = 4, w = base.width, v = [[], [], []];
  for (let b = Math.max(0, y - s); b <= Math.min(base.height - 1, y + s); b++) for (let a = Math.max(0, x - s); a <= Math.min(w - 1, x + s); a++) { const i = ((b | 0) * w + (a | 0)) * 4; for (const j of [0, 1, 2]) v[j].push(base.data[i + j]); }
  back = wallColors(base.data)[0]; first = ref = v.map((l) => l.sort((a, b) => a - b)[l.length >> 1]);
  light(title);
  dot.hidden = !!title; dot.style.left = `${(x / w) * 100}%`; dot.style.top = `${(y / base.height) * 100}%`; dot.style.background = `rgb(${first})`;
}
function light(title) {
  on = picker(ref, wallColors(base.data), Number(wide.value));
  const r = paint(); all.hidden = !on; $("#width").hidden = !on;
  if (!on) return say("벽과 색이 같아요", "홀드 가운데를 다시 눌러 주세요.");
  say(title ?? `같은 색 홀드 ${r.count}개를 켰어요`, title ? "다른 문제의 홀드를 눌러 보세요. 누른 홀드와 같은 색만 남아요." : "색으로만 골랐어요. 옆 문제의 같은 색 홀드도 켜질 수 있으니 벽의 표시도 확인하세요.");
}
function reset() {
  on = first = ref = null; dot.hidden = all.hidden = true; $("#width").hidden = true; if (base) paint();
  say(mode === "practice" ? "연습용 벽이에요. 홀드를 눌러 보세요" : "시작 홀드를 누르세요", "누른 홀드와 같은 색만 남기고 나머지는 회색으로 바꿔요.");
}

function stop() { // 카메라를 끄고 마지막 장면을 사진처럼 남긴다
  if (!video) return;
  for (const t of video.srcObject.getTracks()) t.stop();
  video = null; mode = "photo"; cam.textContent = "카메라로 벽 비추기";
}
function frame() {
  if (!video) return;
  if (video.readyState > 1 && video.videoWidth) {
    const k = Math.min(1, 600 / Math.max(video.videoWidth, video.videoHeight)), w = Math.round(video.videoWidth * k), h = Math.round(video.videoHeight * k);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    cx.drawImage(video, 0, 0, w, h); base = cx.getImageData(0, 0, w, h);
    if (on) {
      const now = performance.now();
      if (now - said > 300) { said = now; const wall = wallColors(base.data); ref = relight(first, back, wall[0]) ?? ref; on = picker(ref, wall, Number(wide.value)) ?? on; }
      paint();
    }
  }
  requestAnimationFrame(frame);
}
cam.onclick = async () => {
  if (video) { stop(); return on ? undefined : say("장면을 멈췄어요. 시작 홀드를 누르세요"); }
  cam.disabled = true;
  try {
    const v = document.createElement("video"); v.muted = v.playsInline = true;
    v.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
    video = v; await v.play();
    if (document.hidden) return stop(); // 허락을 기다리는 사이에 화면을 떠났다
    mode = "camera"; base = null; reset(); cam.textContent = "이 장면에서 멈추기"; cv.scrollIntoView({ block: "center" }); frame();
  } catch { stop(); if (!base || mode === "camera") practice(); say("카메라를 켤 수 없어요", "사진을 골라도 똑같이 볼 수 있어요."); }
  finally { cam.disabled = false; }
};
addEventListener("pagehide", stop);
document.addEventListener("visibilitychange", () => document.hidden && stop());

$("#file").onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const img = await createImageBitmap(f, { imageOrientation: "from-image" }), k = Math.min(1, 1000 / Math.max(img.width, img.height));
    stop(); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cx.drawImage(img, 0, 0, cv.width, cv.height); img.close(); mode = "photo"; base = cx.getImageData(0, 0, cv.width, cv.height); reset(); cv.scrollIntoView({ block: "center" });
  } catch { say("이 사진은 열 수 없어요", "다른 사진을 골라 주세요."); }
  e.target.value = "";
};
cv.onclick = (e) => { if (!base) return; const r = cv.getBoundingClientRect(); press(Math.round(((e.clientX - r.left) * base.width) / r.width), Math.round(((e.clientY - r.top) * base.height) / r.height)); };
all.onclick = () => { reset(); out.querySelector("h2").tabIndex = -1; out.querySelector("h2").focus({ preventScroll: true }); };
wide.oninput = () => ref && light();

// 난이도 표시의 색을 고르면 내 수준과 견준다. 홀드 색으로는 난이도를 말하지 않는다.
function verdict() {
  pal.innerHTML = tapes(colors(), mark, "난이도 표시의 색");
  if (!mark) { level.innerHTML = ""; return; }
  const list = colors(), r = toBrand(here), at = list.findIndex((x) => x[0] === mark), mineAt = r.match ? list.findIndex((x) => x[0] === r.match) : r.beyond === "hard" ? -1 : list.length, gap = mineAt - at; // 양수면 이 표시가 내 색보다 어렵다
  const [head, tip] = gap === 0 ? ["딱 내 수준이에요", "바로 풀어 보세요."] : gap === 1 ? ["한 단계 위예요", "도전할 만해요."] : gap > 1 ? [`${gap}단계 위예요`, "오늘은 구경만 하세요."] : gap === -1 ? ["한 단계 아래예요", "몸풀기로 좋아요."] : [`${-gap}단계 아래예요`, "가볍게 풀 수 있어요."];
  level.innerHTML = `<p><b>${tape(mark)} 표시는 ${head}.</b> ${tip}</p>`;
}
pal.onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; mark = b.dataset.v; verdict(); pal.querySelector("[aria-pressed=true]").focus(); };
function gym() {
  for (const b of hereBox.querySelectorAll("[data-v]")) b.setAttribute("aria-pressed", b.dataset.v === here);
  const c = mine(); if (mark && !colors().some((x) => x[0] === mark)) mark = null;
  $("#find").innerHTML = c ? `${tape(c)} 난이도 표시가 붙은 시작 홀드를 찾으세요.` : "이 암장에는 내 색보다 쉬운 색만 있어요. 가장 어려운 표시부터 찾아보세요.";
  verdict(); if (mode === "practice") practice();
}
hereBox.onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; here = b.dataset.v; store.set("here", here); gym(); };
if (!navigator.mediaDevices?.getUserMedia) cam.hidden = true;
gym(); onMe(gym);
