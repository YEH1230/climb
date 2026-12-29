// 켜진 홀드를 사람이 오른다. 사진, 멈춘 카메라 화면, 연습용 벽이 모두 이 길을 지난다: 켠 결과(lightUp이 돌려준 것) → 홀드 자리 → 길 → 움직임.
// 길은 가까운 홀드를 저절로 이은 것이라 실제로 푸는 방법이 아니다. 화면과 보내는 그림에 그렇게 적는다.

// lightUp의 결과를 사람이 잡을 홀드 { x, y, n 넓이 }로 바꾼다. holds가 있으면 그것을 쓰고, 없으면 켜진 칸(keep이 2)을 덩어리로 묶는다.
// 한 홀드가 조각난 것처럼 아주 가까운 것은 하나로 본다. photo는 진짜 벽일 때 참이다: 누른 색과 많이 다른 덩어리와 맨 아래 12%(바닥 매트)의 덩어리는 거의 홀드가 아니어서 잡지 않는다. 사람이 누른 자리(at)의 홀드는 어디에 있어도 남긴다.
const SURE = 0.55; // 진짜 벽 화면 22장으로 본 값. 더 낮추면 벽의 때와 다른 색 홀드를 잡고, 0.65부터는 맞는 홀드도 빠진다
export function litHolds({ keep, cw, holds }, photo = false, at = null) {
  const h = (keep.length / cw) * 4, off = (o) => Math.hypot(o.x - at.x, o.y - at.y), fit = (l) => { const own = at && l.filter((o) => o.n).reduce((m, o) => (!m || off(o) < off(m) ? o : m), null); return l.filter((o) => o.n && (o === own || !(photo && o.y > h * 0.88))); };
  if (holds) return fit(join(holds.filter((o) => !photo || o.sure >= SURE).map((o) => ({ x: o.x, y: o.y, n: o.size })), Math.max(cw * 4, h)));
  const seen = new Uint8Array(keep.length), out = [];
  for (let s = 0; s < keep.length; s++) if (keep[s] === 2 && !seen[s]) {
    const blob = [s]; seen[s] = 1; let x = 0, y = 0;
    for (let i = 0; i < blob.length; i++) { const c = blob[i], a = c % cw; x += a; y += (c - a) / cw; for (const q of [a ? c - 1 : -1, a < cw - 1 ? c + 1 : -1, c - cw, c + cw]) if (keep[q] === 2 && !seen[q]) { seen[q] = 1; blob.push(q); } }
    out.push({ x: (x / blob.length + 0.5) * 4, y: (y / blob.length + 0.5) * 4, n: blob.length });
  }
  return fit(join(out, Math.max(cw * 4, h)));
}
function join(out, wide) {
  for (const a of out.sort((a, b) => b.n - a.n)) for (const b of out) if (a !== b && a.n && b.n && Math.hypot(a.x - b.x, a.y - b.y) < wide * 0.035) { const n = a.n + b.n; a.x = (a.x * a.n + b.x * b.n) / n; a.y = (a.y * a.n + b.y * b.n) / n; a.n = n; b.n = 0; }
  return out;
}
// 흰색, 회색, 검정, 갈색처럼 벽이나 그늘과 헷갈리는 색인지. 이런 색은 엉뚱한 것이 함께 켜질 때가 많다.
export const dull = ([r, g, b]) => { const top = Math.max(r, g, b), gap = top - Math.min(r, g, b); return top < 50 || gap / top < 0.3 || (r === top && r < 150 && gap < 90 && g - b > gap * 0.2); };
export const buzz = (ms) => navigator.userActivation?.hasBeenActive !== false && navigator.vibrate?.(ms); // 사람이 아직 화면을 누르지 않았으면 떨지 않는다. 브라우저가 막고 콘솔에 오류를 남긴다
export const TALL = 0.23, REACH = 124, LEAP = 235; // 사람의 자로 본 길이. 손을 뻗어 닿는 거리와 뛰어서 닿는 거리. 사람의 키는 172다.
// 오를 길. holds: litHolds의 결과, h: 그림의 높이, at: 누른 자리(없어도 된다). u는 사람의 자 1이 그림에서 몇 점인지.
// { u, steps 차례로 잡을 홀드, far 닿지 못한 다음 홀드(끝까지 갔으면 null) }. 홀드가 둘이 안 되거나 움직일 거리가 키의 절반쯤이 안 되면 null
export function plan(holds, h, at = null) {
  if (holds.length < 2) return null;
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), up = holds.map((a) => Math.min(...holds.filter((b) => b.y < a.y - 4).map((b) => far(a, b)))).filter(Number.isFinite).sort((a, b) => a - b);
  if (!up.length) return null;
  const u = Math.min((h * 0.34) / 172, Math.max((h * 0.15) / 172, up[up.length >> 1] / 88)), man = Math.min(u, (h * TALL) / 172); // u로 길을 찾고 man으로 그린다. 큰 홀드가 많은 벽에서 사람이 홀드를 가리지 않게 그리는 키만 줄인다
  // 한 번에 갈 수 있는 거리마다 값을 매긴다. 거리의 제곱이라 멀리 한 번보다 가까이 두 번을 고르고, 내려가는 길은 비싸다.
  const cost = (a, b) => { const d = far(a, b) / u; return d > LEAP || b.y > a.y + 30 * u ? Infinity : (d / 80) ** 2 + (d > REACH ? 3 : 0) + Math.max(0, (b.y - a.y) / u / 12); };
  const from = (s, side = false) => { const best = new Map([[s, 0]]), back = new Map(), done = new Set(); for (;;) { let a = null; for (const [k, v] of best) if (!done.has(k) && (!a || v < best.get(a))) a = k; if (!a) break; done.add(a); for (const b of holds) { const v = best.get(a) + cost(a, b); if (b !== a && v < (best.get(b) ?? Infinity)) { best.set(b, v); back.set(b, a); } } }
    const top = [...done].reduce((m, k) => ((side ? Math.abs(k.x - s.x) > Math.abs(m.x - s.x) : k.y < m.y) ? k : m)), steps = [top]; while (back.has(steps[0])) steps.unshift(back.get(steps[0])); return steps; };
  const rise = (l) => l[0].y - l.at(-1).y, all = holds.map((s) => from(s)), long = all.reduce((m, l) => (rise(l) > rise(m) + u || (Math.abs(rise(l) - rise(m)) <= u && l[0].y > m[0].y) ? l : m));
  let steps = long;
  if (at) { // 누른 홀드에서 시작한다. 그 아래에 켜진 것은 벽의 때일 때가 많다. 맨 위쪽(위에서 4분의 1) 홀드를 눌렀으면 그 홀드로 가는 가장 긴 길을 쓴다
    const s = holds.reduce((m, k) => (far(k, at) < far(m, at) ? k : m)), mine = all[holds.indexOf(s)], through = all.filter((l) => l.includes(s)).reduce((m, l) => (rise(l) > rise(m) ? l : m), mine);
    const ys = holds.map((k) => k.y), high = Math.min(...ys);
    steps = s.y > high + (Math.max(...ys) - high) / 4 ? mine : through;
  }
  const go = (l) => l.reduce((n, k, i) => n + (i ? far(k, l[i - 1]) : 0), 0);
  if (rise(steps) < 100 * u) { const over = from(steps[0], true); if (go(over) > go(steps) + 40 * u) steps = over; } // 옆으로 퍼져 있으면 옆으로 건너간다
  const top = steps.at(-1), next = holds.filter((k) => k.y < top.y - 20 * u && Math.abs(k.x - top.x) < 600 * u).sort((a, b) => far(a, top) - far(b, top))[0] ?? null;
  if (go(steps) < 90 * man) return null; // 거의 제자리다. 화면이 홀드를 더 눌러 달라고 한다
  return { u: man, steps, far: next };
}

/* 자세. S 손 쪽, H 발 쪽, l r 두 손, f k 두 발. 길이는 사람의 자로 적는다 */
export const KEYS = ["S", "H", "l", "r", "f", "k"], lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), out = (k) => 1 - (1 - k) ** 3, back = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
export const mix = (a, b, f) => Object.fromEntries(KEYS.map((n) => [n, a[n].map((v, i) => lerp(v, b[n][i], f(n)))])), shift = (p, dx, dy) => Object.fromEntries(KEYS.map((n) => [n, [p[n][0] + dx, p[n][1] + dy]]));
// 두 손이 잡은 자리에서 몸을 놓는다. 두 손이 모두 닿는 곳에 몸을 두고, 발은 가까운 홀드를 딛는다.
export function hang(l, r, holds) {
  const S = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 + 40];
  for (let i = 0; i < 12; i++) for (const [h, o] of [[l, -9], [r, 9]]) { const dx = h[0] - S[0] - o, dy = h[1] - S[1], d = Math.hypot(dx, dy); if (d > 63) { S[0] += (dx * (d - 63)) / d; S[1] += (dy * (d - 63)) / d; } }
  const H = [S[0] + ((l[0] + r[0]) / 2 - S[0]) * 0.3, S[1] + 45];
  const foot = (side, not) => { const want = [H[0] + side * 24, H[1] + 48], away = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), c = holds.filter((p) => p[1] > H[1] + 10 && away(p, H) < 64 && away(p, want) < 40 && (!not || away(p, not) > 14)).sort((p, q) => away(p, want) - away(q, want))[0]; return c ? [c[0], c[1] - 8] : [H[0] + side * 18, H[1] + 55]; };
  const f = foot(-1); return { S, H, l, r, f, k: foot(1, f) };
}
const joint = (a, b, r, s) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, d = Math.min(L, 2 * r - 0.5), h = Math.sqrt(Math.max(0, r * r - (d * d) / 4)); return [[a[0] + ((dx / L) * d) / 2 - ((s * dy) / L) * h, a[1] + ((dy / L) * d) / 2 + ((s * dx) / L) * h], [a[0] + (dx / L) * d, a[1] + (dy / L) * d]]; };
const BODY = "#f1f3f2", INK = "#10161b", MINT = "#4fbfac";
// 사람 하나를 그린다. face: ok 보통, wide 놀람, smile 웃음
export function figure(g, J, face, look, t = 0, sway = 0) {
  const s = Math.sin(t / 420) * sway, S = [J.S[0] + s * 0.5, J.S[1]], H = [J.H[0] + s * 1.1, J.H[1]], a = Math.atan2(S[1] - H[1], S[0] - H[0]), nx = -Math.sin(a), ny = Math.cos(a), off = (p, d) => [p[0] + nx * d, p[1] + ny * d], sl = off(S, -9), sr = off(S, 9), hl = off(H, -6), hr = off(H, 6);
  const line = (pts, w, c) => { for (const [n, k] of [[w + 6, INK], [w, c]]) { g.lineWidth = n; g.strokeStyle = k; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); } };
  g.lineCap = g.lineJoin = "round";
  for (const [h, f, k] of [[hl, J.f, 1], [hr, J.k, -1]]) { const [m, e] = joint(h, f, 34, k), n = Math.hypot(e[0] - m[0], e[1] - m[1]) || 1; line([h, m, e], 14, BODY); line([e, [e[0] + ((e[0] - m[0]) / n) * 5, e[1] + ((e[1] - m[1]) / n) * 5]], 13, MINT); }
  line([S, H], 30, BODY); line([[lerp(H[0], S[0], 0.16), lerp(H[1], S[1], 0.16)], H], 28, "#8ba0ae");
  g.save(); g.translate(S[0] + Math.cos(a) * 33, S[1] + Math.sin(a) * 33); g.rotate((a + Math.PI / 2) * 0.8);
  g.fillStyle = BODY; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 21, 0, 7); g.fill(); g.stroke(); g.lineWidth = 6; g.strokeStyle = MINT; g.lineCap = "butt"; g.beginPath(); g.moveTo(-20, -7); g.bezierCurveTo(-10, -13, 10, -13, 20, -7); g.stroke(); g.lineCap = "round";
  g.translate(look[0] * 5, look[1] * 5); g.strokeStyle = g.fillStyle = INK;
  for (const x of [-7.5, 7.5]) { g.beginPath(); if (face === "smile") { g.lineWidth = 3; g.moveTo(x - 5, 2); g.quadraticCurveTo(x, -4, x + 5, 2); g.stroke(); } else if (face === "wide") { g.lineWidth = 2.4; g.arc(x, 0, 6.4, 0, 7); g.stroke(); g.beginPath(); g.arc(x, 0, 2.2, 0, 7); g.fill(); } else { g.arc(x, 1, 2.8, 0, 7); g.fill(); } }
  g.lineWidth = 2.6; g.beginPath(); if (face === "smile") { g.moveTo(-5, 9); g.quadraticCurveTo(0, 14, 5, 9); g.stroke(); } else if (face === "wide") { g.ellipse(0, 12, 4, 5, 0, 0, 7); g.fill(); } else { g.moveTo(-4, 11); g.lineTo(4, 11); g.stroke(); } g.restore();
  for (const [h, p, k] of [[sl, J.l, J.l[1] < sl[1] ? -1 : 1], [sr, J.r, J.r[1] < sr[1] ? 1 : -1]]) line([h, ...joint(h, p, 34, k)], 12, BODY);
}
// 꼭대기에서 한 손을 흔드는 자세와, 다음 홀드가 멀어 매달린 채 손을 뻗는 자세. a는 -1~1로 흔드는 자리
function last({ steps, u, far }, W, a = 0) {
  const q = [steps.at(-1).x / u, steps.at(-1).y / u], w = far ? Math.sign(far.x / u - q[0]) || 1 : q[0] > W / u / 2 ? -1 : 1, S = [q[0] + w * 22, q[1] + 56], H = [S[0] + w * 4, S[1] + 45], arm = far ? Math.atan2(far.y / u - S[1], far.x / u - S[0]) : 0;
  const free = far ? [S[0] + Math.cos(arm) * (56 + a * 9), S[1] + Math.sin(arm) * (56 + a * 9)] : [S[0] + w * (44 + a * 12), S[1] - 44 + a * 8];
  return { S, H, f: [H[0] - 18, H[1] + 54], k: [H[0] + 18, H[1] + 54], [w > 0 ? "l" : "r"]: q, [w > 0 ? "r" : "l"]: free };
}
// cv 위에 겹친 캔버스에 그린다. go(길)이 오르기를 시작하고 끝나면 "top"이나 "far"로 끝난다. 도중에 다른 길로 바뀌면 null이다.
export function climber(cv) {
  const g = cv.getContext("2d"), calm = matchMedia("(prefers-reduced-motion:reduce)"); let run = 0, now = null, J = null, face = "ok", look = [0, 0], sway = 0, dust = [], raf = 0, veil = null, waves = 0, rest = 0;
  const wipe = () => g.clearRect(0, 0, cv.width, cv.height);
  const paint = (t = 0) => { wipe(); veil?.(g); if (!now || !J) return; g.save(); g.scale(now.u * now.k, now.u * now.k); for (const d of dust) { g.globalAlpha = Math.max(0, 0.85 - d.t / 30); g.fillStyle = "#fff"; g.beginPath(); g.arc(d.x, d.y, d.r * Math.min(1, 0.4 + d.t / 8), 0, 7); g.fill(); } g.globalAlpha = 1; figure(g, J, face, look, t, sway); g.restore(); };
  let was = 0; const loop = (t) => { raf = 0; if (!now && !veil) return; const dt = Math.min(3, (t - was) / 16.7); was = t; for (const d of dust) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 0.95 ** dt; d.vy *= 0.93 ** dt; } dust = dust.filter((d) => d.t < 26); paint(t); if (!document.hidden && !(rest && t > rest)) raf = requestAnimationFrame(loop); };
  document.addEventListener("visibilitychange", () => { if (!document.hidden && now && !rest && !calm.matches && !raf) raf = requestAnimationFrame(loop); });
  const puff = (x, y, n = 5) => { for (let i = 0; i < n; i++) { const a = (Math.PI * i) / (n - 1); dust.push({ x, y, vx: Math.cos(a) * (1 + ((i * 7) % 5) * 0.4), vy: -Math.sin(a) * (0.8 + ((i * 5) % 4) * 0.3), r: 3 + ((i * 3) % 5), t: 0 }); } };
  const size = (w, h) => { const k = Math.max(1, 1080 / w), a = Math.round(w * k), b = Math.round(h * k); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } return k; }; // 작은 그림에서도 사람은 또렷하게
  const clear = () => { run++; waves++; now = J = veil = null; rest = 0; dust = []; cancelAnimationFrame(raf); raf = 0; wipe(); };
  return {
    clear, get path() { return now?.path ?? null; },
    // 보내는 그림에 마지막 장면을 그린다. k: 그림의 점 하나가 보내는 그림에서 몇 점인지
    stamp(to, k, W) { if (!now?.path) return false; to.save(); to.scale(now.u * k, now.u * k); figure(to, last(now.path, W, 0), now.path.far ? "ok" : "smile", now.path.far ? [0, -0.9] : [0, 0]); to.restore(); return true; },
    // 켜지는 순간. before(켜기 전 그림)를 누른 자리에서부터 걷어 낸다
    async wave(before, w, h, at) {
      clear(); if (calm.matches) return; const id = ++waves, k = size(w, h), R = Math.hypot(Math.max(at.x, w - at.x), Math.max(at.y, h - at.y)); let r = 0;
      veil = (g) => { g.save(); g.beginPath(); g.rect(0, 0, cv.width, cv.height); g.arc(at.x * k, at.y * k, r * k, 0, 7, true); g.clip("evenodd"); g.drawImage(before, 0, 0, cv.width, cv.height); g.restore(); g.lineWidth = lerp(16, 3, r / R) * k * (w / 1000); g.strokeStyle = "#fff"; g.beginPath(); g.arc(at.x * k, at.y * k, r * k, 0, 7); g.stroke(); };
      raf = requestAnimationFrame(loop); await new Promise((ok) => { const t0 = performance.now(), step = (t) => { if (id !== waves) return ok(); const q = clamp((t - t0) / 620, 0, 1); r = R * (1 - (1 - q) ** 2); q < 1 ? requestAnimationFrame(step) : ok(); }; requestAnimationFrame(step); });
      if (id === waves) { veil = null; paint(); }
    },
    async go(path, holds, w, h) {
      const id = ++run, on = () => id === run, { u, steps } = path, k = size(w, h); now = { u, k, path }; J = null; dust = []; rest = 0;
      const pts = holds.map((p) => [p.x / u, p.y / u]), M = (p) => [p.x / u, p.y / u], end = path.far ? "far" : "top";
      if (calm.matches) { J = last(path, w); face = path.far ? "ok" : "smile"; look = path.far ? [0, -0.9] : [0, 0]; paint(); return end; }
      if (!raf) raf = requestAnimationFrame(loop);
      const wait = (ms) => new Promise((ok) => setTimeout(() => ok(on()), ms)), tween = (ms, f) => new Promise((ok) => { const t0 = performance.now(), step = (t) => { if (!on()) return ok(false); const q = clamp((t - t0) / ms, 0, 1); f(q); q < 1 ? requestAnimationFrame(step) : ok(true); }; requestAnimationFrame(step); });
      // 화면 아래에서 뛰어올라 첫 홀드를 두 손으로 잡는다
      const p0 = M(steps[0]); let L = [p0[0] - 10, p0[1]], R = [p0[0] + 10, p0[1]], hold = p0; const first = hang(L, R, pts), low = shift(first, 0, Math.min(h / u - first.S[1] + 60, 260));
      face = "wide"; look = [0, -0.9]; sway = 0; J = low; if (!await tween(340, (q) => { J = mix(low, first, (n) => (n === "l" || n === "r" ? out(Math.min(1, q * 1.3)) : back(q))); })) return null; J = first; puff(...p0);
      const ms = clamp(2700 / steps.length, 200, 330);
      for (const [i, s] of steps.entries()) { if (!i) continue;
        const q = M(s), lead = q[0] >= hold[0] ? "r" : "l", other = lead === "r" ? "l" : "r", d = Math.hypot(q[0] - hold[0], q[1] - hold[1]); face = "ok"; look = [Math.sign(q[0] - J.S[0]) * 0.5, -0.9];
        const spot = [hold[0] + (lead === "r" ? -6 : 6), hold[1]]; if (Math.hypot(J[other][0] - hold[0], J[other][1] - hold[1]) > 16) { const a = J, b = { ...hang(lead === "r" ? spot : hold, lead === "r" ? hold : spot, pts) }; if (!await tween(130, (k) => { J = mix(a, b, () => out(k)); })) return null; J = b; } // 손을 바꿔 잡는다
        if (d <= REACH) { const a = J; L = lead === "l" ? q : spot; R = lead === "r" ? q : spot; const b = hang(L, R, pts); if (!await tween(ms, (k) => { const w = clamp((k - 0.08) * 1.9, 0, 1); J = mix(a, b, (n) => (n === lead ? out(w) : n === "S" || n === "H" ? back(clamp((k - 0.1) / 0.9, 0, 1)) : n === "f" || n === "k" ? out(clamp((k - ((n === "f") === (lead === "r") ? 0.3 : 0.5)) / 0.5, 0, 1)) : 1)); if (k < 0.2) J.S[1] += Math.sin(k * 5 * Math.PI) * 5; })) return null; J = b; }
        else { // 멀다. 몸을 낮췄다가 두 손을 다 놓고 뛴다
          const a = J, dip = shift(a, 0, 0); dip.S[1] += 16; dip.H[1] += 14; face = "wide"; if (!await tween(170, (k) => { J = mix(a, dip, () => out(k)); })) return null;
          L = [q[0] - 9, q[1]]; R = [q[0] + 9, q[1]]; const b = hang(L, R, []), fly = 190 + d * 0.9; if (!await tween(fly, (k) => { J = mix(dip, b, (n) => (n === lead ? out(k) : k)); const y = Math.sin(k * Math.PI) * 16; for (const n of ["S", "H", "f", "k"]) J[n][1] -= y; J.f[0] -= Math.sin(k * Math.PI) * 18; J.k[0] += Math.sin(k * Math.PI) * 18; })) return null;
          const swing = Math.sign(q[0] - hold[0]) || 1; if (!await tween(300, (k) => { const w = Math.sin(k * Math.PI * 2) * (1 - k) * 16 * swing; J = { ...b, S: [b.S[0] + w * 0.4, b.S[1]], H: [b.H[0] + w, b.H[1]], f: [b.f[0] + w * 1.7, b.f[1]], k: [b.k[0] + w * 1.7, b.k[1]] }; })) return null; J = b; puff(...q, 9); }
        hold = q; buzz(6); if (i % 2) puff(...q);
      }
      const a = J, z = last(path, w); face = path.far ? "wide" : "smile"; look = path.far ? [Math.sign(z.S[0] - hold[0]) * 0.4, -0.9] : [0, 0]; if (!await tween(280, (k) => { J = mix(a, z, () => back(k)); })) return null; if (!path.far) puff(...hold, 9);
      if (!await tween(path.far ? 1100 : 1300, (k) => { J = last(path, w, path.far ? Math.max(0, Math.sin(k * Math.PI * 4)) : Math.sin(k * Math.PI * 6) * (1 - k * 0.5)); })) return null; sway = 2; if (path.far) face = "ok"; rest = performance.now() + 5000; return end; // 다 오르고 조금 흔들리다 멈춘다
    },
  };
}
