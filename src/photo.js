// 한 문제만 켜는 카메라. 카메라, 사진, 연습용 벽이 같은 길을 지난다: 그림 한 장 → 누른 홀드의 색 → 그 색만 남기기. 그림은 기기 밖으로 보내지 않는다.
import { colorNames, holdSpots, nextSpot, picker, lightUp, mainColors, relight } from "./core.js";
import { $, tell, onMe, store, toBrand, iso } from "./ui.js";
import { grades, gyms } from "./data.js";
import { SHAPES, tape, tapes } from "./parts.js";
import { climber, dull, litHolds, plan } from "./climber.js";
const cv = $("#cv"), dot = $("#dot"), out = $("#verdict"), pal = $("#palette"), level = $("#level"), hereBox = $("#here"), all = $("#all"), cam = $("#cam"), wide = $("#wide"), more = $("#more"), send = $("#send"), cx = cv.getContext("2d", { willReadFrequently: true });
const ok = (k) => !!grades.brands[k]?.colors.length, [asked, askedMark] = decodeURIComponent(location.hash.slice(1)).split(","), came = gyms.find((g) => g.id === asked); // 첫 화면에서 /photo/#peakers-jongno,남색으로, 암장 화면에서 /photo/#seoulforest-jongno로 온다. 브랜드만 적은 옛 주소도 받는다
let spot = came?.name, picked = [came?.key ?? asked, store.get("here")].find(ok), here = picked ?? "seoulforest", // picked: 사람이 고른 암장. 고르기 전에는 보내는 그림에 암장 이름을 적지 않는다
  mode = "practice", base = null, taps = [], adding = false, cut = [], seen = null, on = null, mark = history.state?.mark ?? askedMark ?? null, video = null, starts = [], lit = null, said = 0; const man = climber($("#man")), route = $("#route"); // spot: 지점까지 아는 암장의 이름, lit: 연습용 벽에서 켜 둔 문제의 난이도 표시
const PAINT = { 흰색: "#f2f2ee", 노랑: "#f2ce28", 주황: "#ec7e22", 초록: "#288c48", 파랑: "#2c6ed4", 남색: "#1c3070", 빨강: "#ce2a2a", 핑크: "#e25496", 보라: "#7640b2", 회색: "#8c8f8f", 갈색: "#744a2a", 검정: "#1a1a1c" };
const colors = () => colorNames(grades.brands[here]);
const mine = () => { const r = toBrand(here); return r.beyond === "hard" ? null : r.match ?? r.start; };
const say = (h, p = "") => { out.innerHTML = `<h2>${h}</h2>${p && `<p>${p}</p>`}`; };

const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 200));
// 연습용 벽: 문제마다 홀드 색이 하나이고, 난이도는 시작 홀드에 붙은 표시의 색이다. 둘은 일부러 다르게 그린다.
// 처음 보이는 그림은 색을 가르지 않고 바로 그린다(휴대폰에서 화면이 멈추지 않게). 사람이 누르면 그때 wake가 진짜로 가른다.
let asleep = false;
const dim = (c) => { const n = parseInt(c.slice(1), 16), v = Math.round(18 + ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) * 0.42); return `rgb(${v} ${v} ${v})`; }; // lightUp이 끄는 색과 같은 식
function practice() {
  cv.width = 1000; cv.height = 620;
  const css = getComputedStyle(document.documentElement), v = (n) => css.getPropertyValue(n).trim(); // 첫 화면의 벽과 같은 색
  const names = colors(), at = Math.max(0, names.indexOf(mine())), from = Math.min(Math.max(0, at - 2), names.length - 5), marks = names.slice(from, from + 5), left = ["핑크", "노랑", "보라", "주황", "빨강"];
  const holds = marks.map((m) => (m === mine() ? v("--lit") : PAINT[left.splice(left.findIndex((c) => c !== m), 1)[0]])); // 내 문제의 홀드는 첫 화면처럼 --lit
  starts = [];
  const draw = (color) => { // color(색, 문제 번호)로 칠한다
    cx.fillStyle = color(v("--wall1")); cx.fillRect(0, 0, 1000, 620);
    cx.fillStyle = color(v("--wall2")); cx.fill(new Path2D("M250 0H650L590 620H320Z"));
    cx.fillStyle = color(v("--wall3")); cx.fill(new Path2D("M650 0H1000V620H590Z"));
    cx.fillStyle = "#161b2030"; for (let y = 40; y < 620; y += 60) for (let x = 40; x < 1000; x += 60) { cx.beginPath(); cx.arc(x, y, 3.5, 0, 7); cx.fill(); }
    marks.forEach((m, i) => { for (let k = 0; k < 6; k++) {
      const x = 105 + i * 196 + (k ? Math.sin(i * 2.1 + k * 1.9) * 62 : 0), y = 548 - k * 98 + (k ? ((i * 37) % 46) - 20 : 0), r = k ? 1.9 + ((i + k) % 3) * 0.3 : 2.6;
      cx.save(); cx.translate(x, y); cx.rotate((i * 1.7 + k) % 3); cx.scale(r, r); cx.fillStyle = color(holds[i], i); cx.fill(new Path2D(SHAPES[(i + k) % 4])); cx.restore();
      if (!k && starts.length < marks.length) starts.push({ x, y, m });
    } });
    starts.forEach(sticker);
  };
  draw((c) => c); mode = "practice"; base = cx.getImageData(0, 0, cv.width, cv.height); reset();
  const s = starts.find((q) => q.m === mine()); if (!s) return;
  const my = marks.indexOf(s.m), i = (Math.round(s.y) * cv.width + Math.round(s.x)) * 4, rgb = [...base.data.slice(i, i + 3)]; // 처음부터 한 문제를 켜 둔다
  draw((c, i) => (i === my ? c : dim(c))); taps = [{ rgb, back: null, now: rgb, at: null }]; asleep = true; all.hidden = false; send.hidden = true;
  lit = s.m; route.hidden = true; watch.unobserve(cv); watch.observe(cv); // 벽이 보이면 사람이 오른다
  say(`연습용 벽에서 ${tape(s.m)} 문제만 켰어요`, "다른 홀드도 눌러 보세요. 같은 색 홀드를 찾아 남겨요.");
}
function wake() { if (!asleep) return; asleep = false; on = pick(around()); seen = lightUp(base.data, base.width, base.height, on, [], false); }
const sticker = ({ x, y, m }) => { cx.save(); cx.translate(x + 26, y - 46); cx.rotate(-0.24); cx.fillStyle = "#fff"; cx.fillRect(-50, -22, 100, 44); cx.fillStyle = PAINT[m]; cx.fillRect(-46, -18, 92, 36);
  cx.fillStyle = ["흰색", "노랑", "주황"].includes(m) ? "#161b20" : "#fff"; cx.font = "700 28px Pretendard, Early, sans-serif"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(m, 0, 1); cx.restore(); }; // 색을 가리기 어려워도 읽을 수 있게 이름을 적는다

// 사람이 켜진 홀드를 오른다. 움직이는 카메라에서는 홀드 자리가 자꾸 바뀌니 멈춘 뒤에 오른다. 길이 안 되면(홀드가 하나뿐일 때) 사람은 나오지 않는다.
async function climb() {
  const at = taps[0]?.at ?? starts.find((q) => mode === "practice" && q.m === lit), list = video || !seen ? [] : litHolds(seen, mode !== "practice", at), path = plan(list, base.height, at);
  route.hidden = !path; if (!path) { if (seen && !video && mode !== "practice" && !murky()) say(`켠 홀드 ${seen.count}개로는 길이 짧아요`, "“빠진 홀드 더하기”를 누르고 홀드를 더 눌러 길을 이어 주세요."); return man.clear(); }
  if (await man.go(path, list, base.width, base.height) === "far" && mode !== "practice" && !murky()) say("다음 홀드가 멀어서 멈췄어요", "꺼져 있는 홀드가 있으면 “빠진 홀드 더하기”를 누르고 그 홀드를 눌러 주세요.");
}
const murky = () => mode !== "practice" && taps.some((t) => dull(t.rgb)); // 진짜 벽에서 헷갈리는 색을 눌렀다
const watch = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; watch.unobserve(cv); if (mode === "practice" && asleep) idle(() => { if (asleep) { wake(); climb(); } }); }, { threshold: 0.5 });
// 누른 홀드는 taps에 { rgb: 누른 색, back: 그때 가장 넓던 색, now: 지금 밝기로 옮긴 색, at: 멈춘 그림에서 누른 자리 }으로 쌓는다. 보통은 하나이고, "빠진 홀드 더하기"로 넷까지 는다.
const MOST = 4, WALL = 0.3; // 한 번 눌러 그림의 30%가 넘게 켜지면 홀드가 아니라 벽을 누른 것으로 본다
// cut은 사람이 뺀 홀드의 자리다. 멈춘 그림에서만 쌓인다. seen은 마지막으로 켠 결과(lightUp이 돌려준 것).
const see = () => $("#aim").scrollIntoView(); // 단추, 결과 글, 벽이 한 화면에 들어온다
let sheet = null, looked = null; // 같은 그림의 넓은 색은 한 번만 찾는다
const around = () => (looked?.of === base ? looked : (looked = { of: base, list: mainColors(base.data) })).list;
// 지금 그림에 색 고르기를 입힌다. base는 고치지 않은 원래 그림이다.
function paint() {
  if (sheet?.width !== base.width || sheet.height !== base.height) sheet = new ImageData(base.width, base.height); // 누를 때마다 새로 만들면 느리다
  const d = sheet; d.data.set(base.data); const r = on && (seen = lightUp(d.data, d.width, d.height, on, cut));
  cx.putImageData(d, 0, 0);
  if (mode === "practice") starts.forEach(sticker);
  return r;
}
function press(x, y) {
  const s = 4, w = base.width, v = [[], [], []];
  for (let b = Math.max(0, y - s); b <= Math.min(base.height - 1, y + s); b++) for (let a = Math.max(0, x - s); a <= Math.min(w - 1, x + s); a++) { const i = ((b | 0) * w + (a | 0)) * 4; for (const j of [0, 1, 2]) v[j].push(base.data[i + j]); }
  const before = video ? null : copy(cv), rgb = v.map((l) => l.sort((a, b) => a - b)[l.length >> 1]), was = taps, plus = adding, area = plus ? seen.area : 0;
  taps = [...(plus ? was : []), { rgb, back: around()[0], now: rgb, at: video ? null : { x, y } }]; if (!plus) cut = []; add(false); lit = mode === "practice" ? starts.find((q) => { const i = (q.y * w + Math.round(q.x)) * 4; return rgb.every((c, j) => c === base.data[i + j]); })?.m ?? null : null;
  man.clear();
  const gain = light() - area; if (gain > WALL || seen.flat[(y >> 2) * seen.cw + (x >> 2)]) { // 벽이다. 더하던 중이면 앞서 켠 것은 남긴다
    taps = plus ? was : []; if (taps.length) { light(); climb(); } else reset();
    return say("벽과 색이 비슷해요", plus ? "이 홀드는 색으로 가를 수 없어요. 켜 둔 홀드는 그대로예요." : "홀드 가운데를 다시 눌러 주세요. 벽과 같은 색 홀드는 가를 수 없어요.");
  }
  point(x, y, `rgb(${rgb})`);
  if (before) { man.wave(before, base.width, base.height, { x, y }); climb(); }
}
const copy = (from) => { const c = document.createElement("canvas"); c.width = from.width; c.height = from.height; c.getContext("2d").drawImage(from, 0, 0); return c; };
const point = (x, y, color) => { dot.hidden = false; dot.style.left = `${(x / base.width) * 100}%`; dot.style.top = `${(y / base.height) * 100}%`; dot.style.background = color; };
const pick = (list) => picker(taps.map((t) => t.now), list, Number(wide.value));
function add(v) { adding = v; more.setAttribute("aria-pressed", v); }
function light() {
  on = pick(around());
  const r = paint(); all.hidden = false; send.hidden = mode === "practice"; $("#width").hidden = more.hidden = mode === "practice"; more.disabled = taps.length >= MOST;
  if (murky()) say("잘못 켜진 곳을 눌러서 빼 주세요", `이런 색은 벽이나 그늘도 켜질 때가 많아요. 지금 ${r.count}개가 켜졌어요.`);
  else say(`${taps.length > 1 ? "비슷한" : "같은"} 색 홀드 ${r.count}개를 켰어요`, mode === "practice" ? "옆 문제의 같은 색 홀드도 켜질 수 있어요. 벽의 표시도 확인하세요." : "사람이 잘못 잡은 곳은 눌러서 빼 주세요.");
  return r.area;
}
function reset() {
  const goal = picked && (mark ?? mine()); asleep = false; man.clear(); route.hidden = true; on = seen = null; taps = []; cut = []; add(false); dot.hidden = all.hidden = more.hidden = send.hidden = true; $("#width").hidden = true; if (base) paint();
  say(mode === "practice" ? "연습용 벽이에요. 홀드를 눌러 보세요" : goal ? `${tape(goal)}표시가 붙은 시작 홀드를 누르세요` : "시작 홀드를 누르세요", "같은 색 홀드를 찾아 남기고 나머지는 회색으로 바꿔요.");
}
// 색만으로는 옆 문제의 같은 색 홀드를 못 가르니, 켜진 홀드를 누르면 사람이 뺀다. 뺀 자리를 다시 누르면 켜진다. 처리했으면 참.
function toggle(x, y) {
  const at = (y >> 2) * seen.cw + (x >> 2), now = seen.keep[at];
  if (now === 2 && adding) { say("이미 켜진 홀드예요", "꺼져 있는 홀드를 누르세요."); return true; }
  if (now !== 2 && now !== 3) return false;
  const live = !!video; stop(); add(false); dot.hidden = true; // 움직이는 화면에서는 자리가 달라지니 그 장면에서 멈춘다
  if (now === 2) cut.push({ x, y }); else { const cells = new Set(seen.cuts.find((b) => b.includes(at))); cut = cut.filter((p) => !cells.has((p.y >> 2) * seen.cw + (p.x >> 2))); }
  const { count } = paint(); climb();
  if (now === 3) say("홀드를 다시 켰어요", `모두 ${count}개가 켜져 있어요.`);
  else say(live ? "장면을 멈추고 홀드를 뺐어요" : "홀드 하나를 뺐어요", "다시 누르면 켜져요.");
  return true;
}
more.onclick = () => { add(!adding); if (adding) say("빠진 홀드를 누르세요", "그 홀드와 비슷한 색도 함께 켜요."); else light(); };

function stop() { // 카메라를 끄고 마지막 장면을 사진처럼 남긴다
  if (!video) return;
  for (const t of video.srcObject.getTracks()) t.stop();
  video = null; mode = "photo"; cam.textContent = "카메라로 벽 비추기"; if (on) climb();
}
function frame() {
  if (!video) return;
  if (video.readyState > 1 && video.videoWidth) {
    const k = Math.min(1, 600 / Math.max(video.videoWidth, video.videoHeight)), w = Math.round(video.videoWidth * k), h = Math.round(video.videoHeight * k);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    cx.drawImage(video, 0, 0, w, h); base = cx.getImageData(0, 0, w, h);
    if (on) {
      const now = performance.now();
      if (now - said > 300) { said = now; const list = around(); for (const t of taps) t.now = relight(t.rgb, t.back, list) ?? t.now; on = pick(list); }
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
    mode = "camera"; base = null; reset(); cam.textContent = "이 장면에서 멈추기"; see(); frame();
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
    cx.drawImage(img, 0, 0, cv.width, cv.height); img.close(); mode = "photo"; base = cx.getImageData(0, 0, cv.width, cv.height); reset(); see();
  } catch { say("이 사진은 열 수 없어요", "다른 사진을 골라 주세요."); }
  e.target.value = "";
};
const act = (x, y) => { if (!base) return; wake(); if (!on || !toggle(x, y)) press(x, y); };
const within = (n, max) => Math.min(max - 1, Math.max(0, Math.round(n)));
cv.onclick = (e) => { if (!base) return; const r = cv.getBoundingClientRect(); act(within(((e.clientX - r.left) * base.width) / r.width, base.width), within(((e.clientY - r.top) * base.height) / r.height, base.height)); };
// 키보드: 화살표로 홀드에서 홀드로 옮기고, Shift를 함께 누르면 조금씩 옮긴다. 엔터나 스페이스로 그 자리를 누른다.
let hand = null, spots = null;
const holds = () => (spots?.of === base ? spots : (spots = { of: base, list: holdSpots(base.data, base.width, base.height) })).list;
cv.onkeydown = (e) => {
  const to = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], hit = e.key === "Enter" || e.key === " ";
  if (!base || (!to && !hit)) return;
  e.preventDefault(); const list = holds(), mid = { x: base.width / 2, y: base.height / 2 }, fresh = !hand || hand.w !== base.width;
  if (fresh) hand = { ...(list.reduce((m, p) => (m && Math.hypot(m.x - mid.x, m.y - mid.y) <= Math.hypot(p.x - mid.x, p.y - mid.y) ? m : p), null) ?? mid), w: base.width }; // 가운데에서 가장 가까운 홀드부터
  else if (to && (e.shiftKey || !list.length)) { const step = Math.max(base.width, base.height) * (e.shiftKey ? 0.01 : 0.04); hand.x = within(hand.x + to[0] * step, base.width); hand.y = within(hand.y + to[1] * step, base.height); }
  else if (to) Object.assign(hand, nextSpot(list, hand, ...to));
  if (hit) act(Math.round(hand.x), Math.round(hand.y));
  else if (list.length && !e.shiftKey) { const n = list.findIndex((p) => p.x === hand.x && p.y === hand.y) + 1; if (n) tell(`${mode === "practice" ? "홀드" : "홀드로 보이는 자리"} ${list.length}개 중 ${n}번째`); }
  point(hand.x, hand.y, "none"); // 배경이 비어 있어야 아래 홀드가 보인다
};
all.onclick = () => { reset(); out.querySelector("h2").tabIndex = -1; out.querySelector("h2").focus({ preventScroll: true }); };

// 켠 그림 아래에 띠를 붙여 보낸다. 화면의 점만 새로 그리므로 사진에 있던 위치 정보는 따라가지 않는다. 아무 데도 올리지 않는다.
const tag = () => (mode === "practice" ? lit : mark); // 그림에 적을 난이도 표시
async function poster() {
  const W = 1080, k = W / cv.width, H = Math.round(cv.height * k), c = document.createElement("canvas"), g = c.getContext("2d"), v = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const d = new Date(), name = mode === "practice" ? "연습용 벽" : spot ?? (picked ? grades.brands[picked].name : "한 문제만 켠 벽"), own = "새벽", mark = tag();
  const line = `켜진 홀드만 잡고 오르는 문제 · ${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일에 만든 그림`, note = "색으로 골라서 다른 문제의 홀드가 섞일 수 있어요.", way = "저절로 이은 길이에요. 실제 푸는 방법은 아니에요.";
  const f = (n, size) => `${n} ${size}px Pretendard, Early, sans-serif`; await Promise.all([document.fonts.load(f(700, 52), name + mark + own), document.fonts.load(f(400, 32), line + note + way)]).catch(() => {});
  const put = (font, t, x, y, color = "#fff") => { g.font = font; g.fillStyle = color; g.fillText(t, x, y); };
  const climbs = !!man.path, foot = climbs ? 276 : 236; c.width = W; c.height = H + foot; g.drawImage(cv, 0, 0, W, H); man.stamp(g, k, cv.width); g.fillStyle = v("--ink"); g.fillRect(0, H, W, foot); g.textBaseline = "middle";
  const p = taps[0].at; // 처음 누른 홀드에 동그라미. 카메라가 움직이는 동안 눌렀으면 자리를 모르니 그리지 않는다
  if (p && seen.keep[(p.y >> 2) * seen.cw + (p.x >> 2)] === 2) for (const [w, color] of [[14, v("--ink")], [7, "#fff"]]) { g.lineWidth = w; g.strokeStyle = color; g.beginPath(); g.arc(p.x * k, p.y * k, 40, 0, 7); g.stroke(); }
  put(f(700, 52), name, 48, H + 64);
  if (mark) { // 고른 난이도 표시의 색. 고르지 않았으면 적지 않는다
    const x = 48 + g.measureText(name).width + 28, w = g.measureText(mark).width + 40; g.fillStyle = "#fff"; g.fillRect(x - 4, H + 24, w + 8, 80); g.fillStyle = PAINT[mark]; g.fillRect(x, H + 28, w, 72);
    put(f(700, 52), mark, x + 20, H + 65, ["흰색", "노랑", "주황", "회색"].includes(mark) ? v("--ink") : "#fff"); put(f(400, 32), "표시", x + w + 20, H + 66);
  }
  put(f(400, 32), line, 48, H + 138); put(f(400, 26), note, 48, H + 192); if (climbs) put(f(400, 26), way, 48, H + 232); g.textAlign = "right"; put(f(700, 32), own, W - 48, H + 138);
  const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.9)); if (!blob) throw new Error("그림을 만들지 못함");
  return new File([blob], `새벽-${name.replace(/\s/g, "")}-${iso(d)}.jpg`, { type: "image/jpeg" });
}
send.onclick = async () => {
  wake(); stop(); send.disabled = true; // 카메라가 켜져 있으면 보이는 장면에서 멈춘다
  try {
    const file = await poster();
    if (navigator.canShare?.({ files: [file] })) try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    say("그림을 저장했어요", tag() || !picked ? "내려받은 파일에서 볼 수 있어요." : "아래에서 난이도 표시의 색을 고르면 그 색도 함께 적혀요.");
  } catch { say("그림을 만들지 못했어요", "다시 눌러 주세요."); }
  finally { send.disabled = false; }
};
wide.oninput = () => { if (taps.length) { man.clear(); light(); } }; wide.onchange = () => taps.length && climb();

// 난이도 표시의 색을 고르면 내 수준과 견준다. 홀드 색으로는 난이도를 말하지 않는다.
function verdict() {
  pal.innerHTML = picked ? tapes(colors(), mark, "난이도 표시의 색") : `<p class="note">지금 있는 암장을 먼저 고르면 그 암장의 색이 나와요.</p>`;
  if (!mark || !picked) { level.innerHTML = ""; return; }
  const list = colors(), r = toBrand(here), at = list.indexOf(mark), mineAt = r.match ? list.indexOf(r.match) : r.beyond === "hard" ? -1 : list.length, gap = mineAt - at; // 양수면 이 표시가 내 색보다 어렵다
  const [head, tip] = gap === 0 ? ["딱 내 수준이에요", "바로 풀어 보세요."] : gap === 1 ? ["한 단계 위예요", "도전할 만해요."] : gap > 1 ? [`${gap}단계 위예요`, "오늘은 구경만 하세요."] : gap === -1 ? ["한 단계 아래예요", "먼저 풀기 좋아요."] : [`${-gap}단계 아래예요`, "가볍게 풀 수 있어요."];
  level.innerHTML = `<p><b>${tape(mark)} 표시는 ${head}.</b> ${tip}</p>`;
}
pal.onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; mark = b.dataset.v; history.replaceState({ mark }, ""); verdict(); pal.querySelector("[aria-pressed=true]").focus(); };
function gym() {
  for (const b of hereBox.querySelectorAll("[data-v]")) b.setAttribute("aria-pressed", b.dataset.v === picked);
  $("#where").textContent = spot ?? (picked ? grades.brands[picked].name : "고르기"); const c = mine(); if (mark && !(picked && colors().includes(mark))) mark = null;
  $("#find").innerHTML = !picked ? "지금 있는 암장을 고르면 찾을 표시의 색을 알려 드려요." : c ? `${tape(c)} 표시가 붙은 시작 홀드를 찾으세요.` : "이 암장에는 내 색보다 쉬운 색만 있어요. 가장 어려운 표시부터 찾아보세요.";
  verdict(); if (mode === "practice") practice();
}
hereBox.onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; here = picked = b.dataset.v; spot = null; store.set("here", here); history.replaceState({ mark }, "", `#${here}`); gym(); };
if (!navigator.mediaDevices?.getUserMedia) cam.hidden = true;
tell(""); gym(); onMe(gym);
