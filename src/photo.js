// 한 문제만 켜는 카메라. 카메라, 사진, 연습용 벽이 같은 길을 지난다: 그림 한 장 → 누른 홀드의 색 → 그 색만 남기기. 그림은 기기 밖으로 보내지 않는다.
import { colorNames, picker, lightUp, mainColors, relight } from "./core.js";
import { $, onMe, store, toBrand } from "./ui.js";
import { grades } from "./data.js";
import { SHAPES, tape, tapes } from "./parts.js";
const cv = $("#cv"), dot = $("#dot"), out = $("#verdict"), pal = $("#palette"), level = $("#level"), hereBox = $("#here"), all = $("#all"), cam = $("#cam"), wide = $("#wide"), more = $("#more"), cx = cv.getContext("2d", { willReadFrequently: true });
const ok = (k) => !!grades.brands[k]?.colors.length, asked = location.hash.slice(1); // 암장 화면에서 /photo/#seoulforest로 온다
let here = [asked, store.get("here")].find(ok) ?? "seoulforest", mode = "practice", base = null, taps = [], adding = false, area = 0, on = null, mark = null, video = null, starts = [], said = 0;
const PAINT = { 흰색: "#f2f2ee", 노랑: "#f2ce28", 주황: "#ec7e22", 초록: "#288c48", 파랑: "#2c6ed4", 남색: "#1c3070", 빨강: "#ce2a2a", 핑크: "#e25496", 보라: "#7640b2", 회색: "#8c8f8f", 갈색: "#744a2a", 검정: "#1a1a1c" };
const colors = () => colorNames(grades.brands[here]);
const mine = () => { const r = toBrand(here); return r.beyond === "hard" ? null : r.match ?? r.start; };
const say = (h, p = "") => { out.innerHTML = `<h2>${h}</h2>${p && `<p>${p}</p>`}`; };

// 연습용 벽: 문제마다 홀드 색이 하나이고, 난이도는 시작 홀드에 붙은 표시의 색이다. 둘은 일부러 다르게 그린다.
function practice() {
  cv.width = 1000; cv.height = 620;
  const css = getComputedStyle(document.documentElement), v = (n) => css.getPropertyValue(n).trim(); // 첫 화면의 벽과 같은 색
  cx.fillStyle = v("--wall1"); cx.fillRect(0, 0, 1000, 620);
  cx.fillStyle = v("--wall2"); cx.fill(new Path2D("M250 0H650L590 620H320Z"));
  cx.fillStyle = v("--wall3"); cx.fill(new Path2D("M650 0H1000V620H590Z"));
  cx.fillStyle = "#161b2030"; for (let y = 40; y < 620; y += 60) for (let x = 40; x < 1000; x += 60) { cx.beginPath(); cx.arc(x, y, 3.5, 0, 7); cx.fill(); }
  const names = colors(), at = Math.max(0, names.indexOf(mine())), from = Math.min(Math.max(0, at - 2), names.length - 5), marks = names.slice(from, from + 5), left = ["핑크", "노랑", "보라", "주황", "빨강"];
  const holds = marks.map((m) => (m === mine() ? "" : left.splice(left.findIndex((c) => c !== m), 1)[0])); // 내 문제의 홀드는 첫 화면처럼 --lit
  starts = [];
  marks.forEach((m, i) => { for (let k = 0; k < 6; k++) {
    const x = 105 + i * 196 + (k ? Math.sin(i * 2.1 + k * 1.9) * 62 : 0), y = 548 - k * 98 + (k ? ((i * 37) % 46) - 20 : 0), r = k ? 1.9 + ((i + k) % 3) * 0.3 : 2.6;
    cx.save(); cx.translate(x, y); cx.rotate((i * 1.7 + k) % 3); cx.scale(r, r); cx.fillStyle = PAINT[holds[i]] ?? v("--lit"); cx.fill(new Path2D(SHAPES[(i + k) % 4])); cx.restore();
    if (!k) starts.push({ x, y, m });
  } });
  starts.forEach(sticker);
  mode = "practice"; base = cx.getImageData(0, 0, cv.width, cv.height);
  const s = starts.find((q) => q.m === mine()); // 처음부터 한 문제를 켜 둔다
  if (s) press(s.x, s.y, `연습용 벽에서 ${tape(s.m)} 문제만 켰어요`); else reset();
}
const sticker = ({ x, y, m }) => { cx.save(); cx.translate(x + 26, y - 46); cx.rotate(-0.24); cx.fillStyle = "#fff"; cx.fillRect(-42, -16, 84, 32); cx.fillStyle = PAINT[m]; cx.fillRect(-38, -12, 76, 24); cx.restore(); };

// 누른 홀드는 taps에 { rgb: 누른 색, back: 그때 가장 넓던 색, now: 지금 밝기로 옮긴 색 }으로 쌓는다. 보통은 하나이고, "빠진 홀드 더하기"로 넷까지 는다.
const MOST = 4, WALL = 0.3; // 한 번 눌러 그림의 30%가 넘게 켜지면 홀드가 아니라 벽을 누른 것으로 본다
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
  const rgb = v.map((l) => l.sort((a, b) => a - b)[l.length >> 1]), was = taps, plus = adding, before = plus ? area : 0;
  taps = [...(plus ? was : []), { rgb, back: mainColors(base.data)[0], now: rgb }]; add(false);
  if (light(title) - before > WALL) { // 벽이다. 더하던 중이면 앞서 켠 것은 남긴다
    taps = plus ? was : []; if (taps.length) light(); else reset();
    return say("벽과 색이 비슷해요", plus ? "이 홀드는 색으로 가를 수 없어요. 켜 둔 홀드는 그대로예요." : "홀드 가운데를 다시 눌러 주세요. 벽과 같은 색 홀드는 가를 수 없어요.");
  }
  dot.hidden = !!title; dot.style.left = `${(x / w) * 100}%`; dot.style.top = `${(y / base.height) * 100}%`; dot.style.background = `rgb(${rgb})`;
}
const pick = (list) => picker(taps.map((t) => t.now), list, Number(wide.value));
function add(v) { adding = v; more.setAttribute("aria-pressed", v); }
function light(title) {
  on = pick(mainColors(base.data));
  const r = paint(); all.hidden = false; $("#width").hidden = more.hidden = mode === "practice"; more.disabled = taps.length >= MOST;
  say(title ?? `${taps.length > 1 ? "비슷한" : "같은"} 색 홀드 ${r.count}개를 켰어요`, title ? "다른 홀드도 눌러 보세요. 누른 것과 같은 색만 남아요." : "색으로만 골랐어요. 옆 문제의 같은 색 홀드도 켜질 수 있으니 벽의 표시도 확인하세요.");
  return (area = r.area);
}
function reset() {
  on = null; taps = []; add(false); dot.hidden = all.hidden = more.hidden = true; $("#width").hidden = true; if (base) paint();
  say(mode === "practice" ? "연습용 벽이에요. 홀드를 눌러 보세요" : "시작 홀드를 누르세요", "누른 홀드와 같은 색만 남기고 나머지는 회색으로 바꿔요.");
}
more.onclick = () => { add(!adding); if (adding) say("빠진 홀드를 누르세요", "그 홀드와 비슷한 색도 함께 켜요."); else light(); };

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
      if (now - said > 300) { said = now; const list = mainColors(base.data); for (const t of taps) t.now = relight(t.rgb, t.back, list) ?? t.now; on = pick(list); }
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
    mode = "camera"; base = null; reset(); cam.textContent = "이 장면에서 멈추기"; cv.closest(".scene").scrollIntoView(); frame();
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
    cx.drawImage(img, 0, 0, cv.width, cv.height); img.close(); mode = "photo"; base = cx.getImageData(0, 0, cv.width, cv.height); reset(); cv.closest(".scene").scrollIntoView();
  } catch { say("이 사진은 열 수 없어요", "다른 사진을 골라 주세요."); }
  e.target.value = "";
};
cv.onclick = (e) => { if (!base) return; const r = cv.getBoundingClientRect(); press(Math.round(((e.clientX - r.left) * base.width) / r.width), Math.round(((e.clientY - r.top) * base.height) / r.height)); };
all.onclick = () => { reset(); out.querySelector("h2").tabIndex = -1; out.querySelector("h2").focus({ preventScroll: true }); };
wide.oninput = () => taps.length && light();

// 난이도 표시의 색을 고르면 내 수준과 견준다. 홀드 색으로는 난이도를 말하지 않는다.
function verdict() {
  pal.innerHTML = tapes(colors(), mark, "난이도 표시의 색");
  if (!mark) { level.innerHTML = ""; return; }
  const list = colors(), r = toBrand(here), at = list.indexOf(mark), mineAt = r.match ? list.indexOf(r.match) : r.beyond === "hard" ? -1 : list.length, gap = mineAt - at; // 양수면 이 표시가 내 색보다 어렵다
  const [head, tip] = gap === 0 ? ["딱 내 수준이에요", "바로 풀어 보세요."] : gap === 1 ? ["한 단계 위예요", "도전할 만해요."] : gap > 1 ? [`${gap}단계 위예요`, "오늘은 구경만 하세요."] : gap === -1 ? ["한 단계 아래예요", "몸풀기로 좋아요."] : [`${-gap}단계 아래예요`, "가볍게 풀 수 있어요."];
  level.innerHTML = `<p><b>${tape(mark)} 표시는 ${head}.</b> ${tip}</p>`;
}
pal.onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; mark = b.dataset.v; verdict(); pal.querySelector("[aria-pressed=true]").focus(); };
function gym() {
  for (const b of hereBox.querySelectorAll("[data-v]")) b.setAttribute("aria-pressed", b.dataset.v === here);
  const c = mine(); if (mark && !colors().includes(mark)) mark = null;
  $("#find").innerHTML = c ? `${tape(c)} 표시가 붙은 시작 홀드를 찾으세요.` : "이 암장에는 내 색보다 쉬운 색만 있어요. 가장 어려운 표시부터 찾아보세요.";
  verdict(); if (mode === "practice") practice();
}
hereBox.onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; here = b.dataset.v; store.set("here", here); gym(); };
if (!navigator.mediaDevices?.getUserMedia) cam.hidden = true;
gym(); onMe(gym);
