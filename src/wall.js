// 첫 화면의 켜기. 그린 벽에서 홀드를 누르면 어둠이 번지고, 누른 홀드의 문제만 켜진 채 남아 사람이 그 길을 오른다. 벽 그림은 만드는 쪽(scripts/build.mjs)과 브라우저가 같은 함수로 그린다.
import { KEYS, back, clamp, figure, hang, lerp, mix, out, shift } from "./climber.js";
import { SHAPES } from "./parts.js";
// 문제 하나는 홀드 색 하나이고, 난이도는 시작 홀드에 붙은 표시의 색이다. path는 두 손으로 번갈아 잡는 홀드, chips는 발만 딛는 작은 홀드. 자리는 너비 390, 바닥이 0이고 위로 갈수록 작아진다.
export const PROBLEMS = [
  { name: "노란", c: "#f4c22b", path: [[226, -154], [294, -203], [220, -251], [276, -314], [235, -368], [325, -411]], chips: [[207, -81], [272, -94], [326, -310], [185, -198]] },
  { name: "분홍", c: "#ef6b9e", path: [[58, -150], [110, -201], [87, -254], [165, -310], [133, -399], [190, -450]], chips: [[37, -83], [100, -91], [25, -285], [191, -372]] },
  { name: "파란", c: "#3f86ea", path: [[142, -160], [155, -244], [82, -306], [123, -346], [49, -390], [104, -452]], chips: [[136, -88], [174, -99], [51, -218], [214, -211]] },
  { name: "초록", c: "#35b36c", path: [[330, -156], [356, -221], [299, -270], [327, -354], [264, -411], [315, -465]], chips: [[319, -97], [365, -96], [361, -300], [220, -292]] }];
// 넓은 화면에서 양옆을 채우는 홀드. 켤 수 있는 문제가 아니라서 표시가 없고, 하나를 켜면 함께 꺼진다.
const SIDE = [[-32, -62], [-60, -140], [-26, -218], [-72, -292], [-34, -372], [-66, -452], [-118, -88], [-142, -196], [-112, -345], [-160, -424], [-192, -66], [-212, -270], [-228, -150], [-240, -372], [-196, -482], [-286, -92], [-300, -220], [-284, -318], [-316, -430], [-356, -140], [-372, -276], [-366, -372], [-410, -72], [-426, -206], [-430, -440]];
const holds = [...PROBLEMS.flatMap((p, n) => [...p.path.map(([x, y], i) => ({ n, i, x, y, r: 1.5, c: p.c })), ...p.chips.map(([x, y], i) => ({ n, i: i + 10, x, y, r: 0.8, c: p.c }))]), ...SIDE.flatMap(([x, y], i) => [x, 390 - x].map((x, j) => ({ n: -1, i: i + j, x, y, r: i % 3 ? 1.4 : 0.9, c: ["#ee8a3c", "#a07ad6"][(i + j) % 2] })))];
const FLOOR = 44, TALL = 502, MAN = 0.8; // 바닥의 높이(px), 벽의 높이, 벽에 견준 사람의 크기
const tagOf = (t, [x, y], n) => `<g class="tag" data-n="${n}"${t ? ` data-c="${t}"` : ""} transform="translate(${x} ${y + 33})"><rect x="-28" y="-15" width="56" height="30" rx="3"/><text y="8">${t ?? ""}</text></g>`;
const svg = (body) => `<svg viewBox="0 ${-TALL} 390 ${TALL}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${body}</svg>`;
// tags: 문제 넷의 난이도 표시 색(앞에서부터 PROBLEMS의 차례, 없으면 표시를 숨긴다), man: 스크립트가 돌기 전에 보일 사람(SVG), lit: 처음부터 켜 둘 문제
export const wallHtml = (tags, { man = "", lit = -1 } = {}) => `<div class="turn" id="turn"><div class="layer${lit < 0 ? "" : " dark"}"><div class="fit">${svg(`${holds.map((h, k) => `<g transform="translate(${h.x} ${h.y})rotate(${((h.x * 7 + h.y * 3) % 40) - 20})scale(${h.r})"><use class="h${h.n === lit && lit >= 0 ? " on" : ""}" data-n="${h.n}" data-i="${h.i}" href="#grip${(k + h.n + 4) % 4}" style="--h:${h.c};animation-delay:-${((k * 1.37) % 5).toFixed(1)}s"/></g>`).join("")}<ellipse class="ring" cx="226" cy="-139" rx="46" ry="47"/>${PROBLEMS.map((p, n) => tagOf(tags[n], p.path[0], n).replace('"tag"', n === lit ? '"tag on"' : '"tag"')).join("")}`)}</div></div><div class="fit still">${svg(`<defs>${SHAPES.map((d, i) => `<g id="grip${i}"><path class="glow" transform="scale(1.6)" d="${d}"/><path class="body-of" d="${d}"/><path class="shine" d="M-11-4C-8-7-4-8 0-8"/><circle class="nut" cx="3" cy="1" r="2.2"/></g>`).join("")}</defs>${man}`)}</div><canvas aria-hidden="true"></canvas><p class="key">표시 색은 난이도, 홀드 색은 길이에요. <br>벽은 그림이에요.</p><div class="floor"><span class="wait-note">불러오고 있어요</span><span class="tip">홀드 색이 같은 길 하나가 한 문제예요</span></div><div class="fit pass"><div class="starts" role="group" aria-label="그림으로 그린 벽. 켤 문제 고르기">${PROBLEMS.map((p, n) => `<button type="button" data-n="${n}" style="--x:${p.path[0][0] - 195};--y:${p.path[0][1]}" aria-pressed="${n === lit}"${tags[n] ? "" : " hidden"}>${startName(tags[n], n)}</button>`).join("")}</div></div><button type="button" class="off" hidden>모두 켜기</button></div>`;
const startName = (t, n) => `<span class="sr">${t} 표시, ${PROBLEMS[n].name} 홀드 문제 켜기</span>`;

// 자세. 사람은 벽보다 작게 그리니 홀드 자리를 그만큼 나눈다.
export const at = ([x, y]) => [x / MAN, y / MAN + 6];
export const SMALL = MAN;
export const READY = { S: [372, -130], H: [376, -85], l: [314, -188], r: [418, -92], f: [360, -22], k: [393, -30] }; // 한 손은 벌써 첫 홀드를 잡고 있다
export const reaching = (n = 0, i = 5) => { const { path, chips } = PROBLEMS[n]; return hang(at(path[i - 1]), at(path[i]), [...path, ...chips].map(at)); }; // 공유 그림에 쓰는, 오르는 도중의 자세
const stand = (x) => ({ S: [x, -118], H: [x, -72], l: [x - 30, -78], r: [x + 30, -78], f: [x - 14, -7], k: [x + 14, -7] });

// root: wallHtml이 만든 것. say(문장)은 낭독기에 알린다. note(n)은 켠 문제를 두고 바닥에 적을 말, changed(n)은 켠 문제가 바뀔 때 부른다(-1이면 모두 켜짐).
export function wall(root, { say, note, changed }) {
  const $ = (s) => root.querySelector(s), cv = $("canvas"), g = cv.getContext("2d"), tip = $(".tip"), off = $(".off"), starts = $(".starts"), calm = matchMedia("(prefers-reduced-motion:reduce)");
  let base = $(".layer"), top = base.cloneNode(true), tags = [], lit = -1, k = 1, J = READY, face = "ok", look = [-0.8, -0.8], sway = 2.5, dust = [], wave = null, run = 0, waves = 0, press = null, raf = 0, was = 0, awake = 0, near = false;
  top.style.visibility = "hidden"; base.after(top); $(".still").classList.add("done");
  const W = () => root.clientWidth, H = () => root.clientHeight, toStage = ([x, y]) => [(x - 195) * k + W() / 2, y * k + H() - FLOOR];
  function paint(t = 0) {
    const d = cv.width / W() || 1; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W(), H());
    if (wave) { g.globalAlpha = wave.o; g.lineWidth = wave.w; g.strokeStyle = "#fff"; g.beginPath(); g.arc(...wave.at, wave.r, 0, 7); g.stroke(); g.globalAlpha = 1; }
    g.translate(W() / 2 - 195 * k, H() - FLOOR); g.scale(k * MAN, k * MAN);
    for (const p of dust) { g.globalAlpha = Math.max(0, 0.9 - p.t / 30); g.fillStyle = "#fff"; g.beginPath(); g.arc(p.x, p.y, p.r * Math.min(1, 0.4 + p.t / 8), 0, 7); g.fill(); } g.globalAlpha = 1;
    figure(g, J, face, look, t, calm.matches ? 0 : sway);
  }
  function loop(t) { raf = 0; const dt = Math.min(3, (t - was) / 16.7); was = t; for (const p of dust) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95 ** dt; p.vy *= 0.93 ** dt; } dust = dust.filter((p) => p.t < 28); paint(t); if (near && !document.hidden && t < awake) raf = requestAnimationFrame(loop); }
  const stir = (ms = 5000) => { awake = Math.max(awake, performance.now() + ms); if (!raf && !calm.matches) raf = requestAnimationFrame(loop); }; // 쉬는 동안에는 그리지 않는다
  function size() { k = Math.min(W() / 390, (H() - FLOOR) / TALL); const d = Math.min(3, devicePixelRatio || 1); cv.width = Math.round(W() * d); cv.height = Math.round(H() * d); paint(performance.now()); }
  const tween = (ms, f, on) => new Promise((ok) => { if (calm.matches) { f(1); paint(); return ok(on()); } stir(ms + 3000); const t0 = performance.now(), step = (t) => { if (!on()) return ok(false); const q = clamp((t - t0) / ms, 0, 1); f(q); q < 1 ? requestAnimationFrame(step) : ok(true); }; requestAnimationFrame(step); });
  const puff = ([x, y], n) => { if (!calm.matches) for (let i = 0; i < n; i++) { const a = (Math.PI * i) / (n - 1); dust.push({ x, y, vx: Math.cos(a) * (1 + ((i * 7) % 5) * 0.4), vy: -Math.sin(a) * (0.8 + ((i * 5) % 4) * 0.3), r: 3 + ((i * 3) % 5), t: 0 }); } };
  const bump = (n, i) => { if (!calm.matches) for (const l of [top, base]) l.querySelector(`.h[data-n="${n}"][data-i="${i}"]`).animate([{ transform: "none" }, { transform: "scale(1.32)" }, { transform: "none" }], 260); };

  // 켜지는 순간. 누른 자리에서 어둠이 번지고, 번지는 끝이 닿는 차례로 같은 문제의 홀드가 튀어 오르며 켜진다.
  const clip = (r, [x, y]) => { top.style.clipPath = `circle(${r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`; };
  function ready(n) { top.classList.toggle("dark", n >= 0); for (const e of top.querySelectorAll(".h,.tag")) e.classList.toggle("on", Number(e.dataset.n) === n); base.after(top); top.style.visibility = ""; }
  async function light(n, spot, r0 = 0) {
    const id = ++waves, R = Math.hypot(Math.max(spot[0], W() - spot[0]), Math.max(spot[1], H() - spot[1])) + 10, ms = 760; lit = n; off.hidden = n < 0; [...starts.children].forEach((b, i) => b.setAttribute("aria-pressed", i === n)); changed(n); if (!r0) ready(n);
    if (!calm.matches && n >= 0) for (const e of top.querySelectorAll(`.h[data-n="${n}"]`)) { const o = holds.find((h) => h.n === n && h.i === Number(e.dataset.i)), d = Math.max(0, Math.hypot(...toStage([o.x, o.y]).map((v, i) => v - spot[i])) - r0) / (R - r0); e.animate([{ transform: "scale(.5)" }, { transform: "scale(1.55)", offset: 0.32 }, { transform: "scale(.88)", offset: 0.62 }, { transform: "none" }], { duration: 460, delay: (1 - Math.sqrt(1 - Math.min(1, d))) * ms, fill: "backwards", easing: "ease-out" }); }
    if (!await tween(ms, (q) => { const e = 1 - (1 - q) ** 2, r = lerp(r0, R, e); clip(r, spot); wave = { at: spot, r, w: 16 * (1 - q) + 2, o: 0.95 * (1 - q * 0.7) }; }, () => id === waves)) return;
    wave = null; top.style.clipPath = ""; [top, base] = [base, top]; top.style.visibility = "hidden"; if (calm.matches) paint();
  }
  // 켜진 길을 사람이 오른다. 떠 있으면 먼저 내려오고, 바닥에서 첫 홀드까지 걸어가 뛰어 잡는다.
  async function climb(n) {
    const id = ++run, on = () => id === run, { path, chips } = PROBLEMS[n], pts = [...path, ...chips].map(at), s = path[0][0] / MAN, a0 = J, h = -72 - J.H[1]; sway = 0; face = "wide"; look = [Math.sign(s - J.S[0]) * 0.7, -0.6];
    if (h > 12) {
      const z = stand(clamp(J.H[0], 40, 448)), arms = { l: [-46, -30, "S"], r: [46, -30, "S"], f: [-15, 60, "H"], k: [15, 60, "H"] };
      if (!await tween(110 + Math.sqrt(h) * 13, (q) => { const p = shift(a0, (z.H[0] - a0.H[0]) * q, h * q * q), up = Math.min(1, q * 2); J = { ...p }; for (const [m, [x, y, of]] of Object.entries(arms)) J[m] = [lerp(p[m][0], p[of][0] + x, up), lerp(p[m][1], p[of][1] + y, up)]; }, on)) return;
      puff([z.H[0], -4], 7); const b = J, low = { ...z, S: [z.S[0], -96], H: [z.H[0], -50], l: [z.l[0] - 12, -72], r: [z.r[0] + 12, -72] }; if (!await tween(70, (q) => { J = mix(b, low, () => q); }, on)) return;
    }
    const a = J, gap = s - a.H[0], hops = Math.max(1, Math.round(Math.abs(gap) / 90)), z = stand(s);
    if (Math.abs(gap) > 4 && !await tween(130 * hops + 40, (q) => { J = shift(mix(a, z, () => q), 0, -Math.abs(Math.sin(q * Math.PI * hops)) * 17); const w = Math.sin(q * Math.PI * hops * 2) * 16; J.f[0] += w; J.k[0] -= w; }, on)) return;
    face = "ok"; look = [0, -0.9]; let hand = { l: [pts[0][0] - 10, pts[0][1]], r: [pts[0][0] + 10, pts[0][1]] }; const c = J, first = hang(hand.l, hand.r, pts), low = { ...c, S: [c.S[0], c.S[1] + 12], H: [c.H[0], c.H[1] + 12] };
    if (!await tween(80, (q) => { J = mix(c, low, () => q); }, on) || !await tween(190, (q) => { J = mix(low, first, (m) => (m === "l" || m === "r" ? out(Math.min(1, q * 1.5)) : back(q))); }, on)) return; J = first; bump(n, 0); puff(pts[0], 5);
    for (let i = 1; i < path.length; i++) {
      const q = pts[i], lead = i % 2 ? "r" : "l", from = J, near = lead === "r" ? "f" : "k"; hand = { ...hand, [lead]: q }; const to = hang(hand.l, hand.r, pts); look = [(Math.sign(q[0] - J.S[0]) || 1) * 0.5, -0.9];
      if (!await tween(i === path.length - 1 ? 370 : 300, (t) => { const part = { [lead]: out(clamp((t - 0.08) * 1.9, 0, 1)), S: back(clamp((t - 0.1) / 0.9, 0, 1)), H: back(clamp((t - 0.1) / 0.9, 0, 1)), f: out(clamp((t - 0.5) * 2, 0, 1)), k: out(clamp((t - 0.5) * 2, 0, 1)) }; part[near] = out(clamp((t - 0.3) * 2, 0, 1)); J = mix(from, to, (m) => part[m] ?? 1); if (t < 0.2) J.S[1] += Math.sin(t * 5 * Math.PI) * 5; }, on)) return;
      J = to; bump(n, i); if (i % 2) puff(q, 5); navigator.vibrate?.(6);
    }
    // 한 손은 끝 홀드를 잡은 채 다른 손을 번쩍 들어 흔든다
    const q = pts[path.length - 1], w = J.S[0] > 244 ? -1 : 1, S = [q[0] + w * 22, q[1] + 56], hip = [S[0] + w * 4, S[1] + 45], pose = (m) => ({ S, H: hip, f: [hip[0] - 18, hip[1] + 54], k: [hip[0] + 18, hip[1] + 54], [w > 0 ? "l" : "r"]: q, [w > 0 ? "r" : "l"]: [S[0] + w * (44 + m * 12), S[1] - 44 + m * 8] }), b = J, end = pose(0);
    face = "smile"; look = [0, 0]; if (!await tween(300, (t) => { J = mix(b, end, () => back(t)); }, on)) return; puff(q, 9); path.forEach((_, i) => setTimeout(() => on() && bump(n, i), i * 70));
    if (!await tween(1300, (t) => { J = pose(Math.sin(t * Math.PI * 6) * (1 - t * 0.5)); }, on)) return; sway = 2; if (calm.matches) paint(); say("끝 홀드까지 올랐어요.");
  }
  const idle = () => { tip.innerHTML = tags[0] ? `<span class="tape" data-c="${tags[0]}">${tags[0]}</span>표시가 붙은 홀드를 누르세요` : "홀드를 누르세요"; };
  function go(n, spot, r0) { tip.textContent = note(n); say(`${note(n)}. ${PROBLEMS[n].name} 홀드만 남았어요.`); if (lit !== n || r0) light(n, spot, r0); climb(n); }
  const spotOf = (e) => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const hit = (e) => { const [sx, sy] = spotOf(e), x = (sx - W() / 2) / k + 195, y = (sy - H() + FLOOR) / k, l = [...holds.filter((h) => tags[h.n]).map((h) => [Math.hypot(h.x - x, h.y - y) - (h.r > 1 ? 14 : 0), h.n]), ...PROBLEMS.map((p, n) => [Math.hypot((p.path[0][0] - x) * 0.6, p.path[0][1] + 33 - y), n]).filter(([, n]) => tags[n])].sort((a, b) => a[0] - b[0])[0]; return l && l[0] < 24 / Math.min(1, k) ? l[1] : -1; };
  // 누르는 동안 손가락 둘레에 어둠이 고인다. 오래 누르지 않아도 떼는 순간 켜진다. 화면을 밀려고 댄 손가락이면 브라우저가 pointercancel을 보내니 되돌린다.
  root.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".off") || press || !e.isPrimary || e.button) return; const n = hit(e); if (n < 0) return; const spot = spotOf(e); if (n === lit) return void (press = { id: e.pointerId, n, spot, again: true });
    waves++; top.style.clipPath = ""; press = { id: e.pointerId, n, spot, r: 0 }; ready(n); clip(0, spot); const mine = press; stir(); tween(300, (q) => { mine.r = 58 * out(q); clip(mine.r, spot); wave = { at: spot, r: mine.r, w: 5, o: 0.95 }; }, () => press === mine);
  });
  const drop = (e) => { if (press?.id !== e.pointerId) return; const { again } = press; press = null; if (!again) { top.style.visibility = "hidden"; top.style.clipPath = ""; wave = null; paint(); } };
  addEventListener("pointerup", (e) => { if (press?.id !== e.pointerId) return; const { n, spot, r } = press; press = null; navigator.vibrate?.(12); go(n, spot, r === undefined ? 0 : Math.max(1, r)); }); addEventListener("pointercancel", drop);
  root.addEventListener("contextmenu", (e) => press && e.preventDefault());
  starts.onclick = (e) => { const b = e.target.closest("button"); if (b) go(Number(b.dataset.n), toStage(PROBLEMS[b.dataset.n].path[0])); };
  const reset = () => { light(-1, [W() - 50, H() - 22]); idle(); };
  off.onclick = () => { reset(); say("모든 홀드를 다시 켰어요."); starts.querySelector("button:not([hidden])")?.focus({ preventScroll: true }); };
  new ResizeObserver(size).observe(root); new IntersectionObserver(([e]) => { if ((near = e.isIntersecting)) stir(12000); }).observe(root); document.addEventListener("visibilitychange", () => document.hidden || stir());
  return { set(next) { // 갈 암장이나 내 색이 바뀌면 표시를 바꾸고 처음으로 돌린다
    if (String(next) === String(tags)) return; tags = next;
    for (const l of [top, base]) PROBLEMS.forEach((_, n) => { const t = l.querySelector(`.tag[data-n="${n}"]`); t.style.display = tags[n] ? "" : "none"; if (tags[n]) t.dataset.c = t.querySelector("text").textContent = tags[n]; });
    [...starts.children].forEach((b, n) => { b.hidden = !tags[n]; b.innerHTML = startName(tags[n], n); }); if (lit >= 0) reset(); else idle();
  } };
}
