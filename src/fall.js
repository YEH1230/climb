// AI의 답변이 말한 차례대로 지점 이름을 잡고 오르다, 문 닫은 지점에서 홀드가 빠져 떨어지는 짧은 장면. 첫 화면에서 그 수를 눌렀을 때만 받아 온다.
import { back, clamp, figure, hang, lerp, mix, out, shift } from "./climber.js";
import { SHAPES, esc, link } from "./parts.js";
const SPOTS = [[120, -160], [228, -214], [122, -270], [230, -326]], FLOOR = 44, MAN = 0.8, at = ([x, y]) => [x / MAN, y / MAN + 6];
const sit = (x) => ({ S: [x - 8, -66], H: [x, -20], l: [x - 34, -8], r: [x + 14, -10], f: [x + 52, -8], k: [x + 60, -14] });
// box: 장면을 넣을 빈 자리. data: 만드는 쪽이 답변 하나에서 읽은 것 { names 문 닫은 지점까지의 이름, quote, ai, week, href, spot 지점의 온 이름, why, line 센 수를 적은 문장 }. "빼고 고르기"를 누르면 끝난다.
export function fall(box, { names, quote, ai, week, href, spot, why, line }) {
  box.innerHTML = `<div class="layer dark"></div><canvas aria-hidden="true"></canvas><button type="button" class="floor" disabled>AI의 답변대로 오르는 중이에요</button><div class="fall-say"><p>“${names.reduce((q, n, i) => q.replace(esc(n), `<mark data-i="${i}">$&</mark>`), esc(quote))}” <small>${esc(ai)}</small></p></div>`; box.hidden = false;
  const cv = box.querySelector("canvas"), g = cv.getContext("2d"), say = box.querySelector(".fall-say"), calm = matchMedia("(prefers-reduced-motion:reduce)").matches, end = names.length - 1, holds = names.map((_, i) => SPOTS[i]), pts = holds.map(at), loose = { x: 0, y: 0, turn: 0, gone: false }; let J = { S: [150, -118], H: [150, -72], l: [120, -78], r: [180, -78], f: [136, -7], k: [164, -7] }, face = "ok", look = [0, -0.9], alive = true;
  function paint() {
    const w = box.clientWidth, h = box.clientHeight, d = Math.min(3, devicePixelRatio || 1), k = Math.min(w / 390, (h - FLOOR - 56) / (-holds[end][1] + 30)); if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.translate(w / 2 - 180 * k, h - FLOOR); g.scale(k, k);
    if (loose.gone) { const [x, y] = holds[end]; g.setLineDash([5, 5]); g.lineWidth = 2; g.strokeStyle = "#a3aeb4"; g.beginPath(); g.ellipse(x, y, 30, 24, 0, 0, 7); g.stroke(); g.setLineDash([]); }
    holds.forEach(([x, y], i) => {
      const o = i === end ? loose : { x: 0, y: 0, turn: 0 }; g.save(); g.translate(x + o.x, y + o.y); g.rotate(o.turn); g.save(); g.scale(2, 2); g.fillStyle = "#4fbfac"; g.strokeStyle = "#10161b"; g.lineWidth = 1.6; const p = new Path2D(SHAPES[i]); g.fill(p); g.stroke(p); g.restore();
      g.font = "700 19px Pretendard, Early, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; const wide = g.measureText(names[i]).width / 2 + 8, side = i % 2 ? 48 + wide : -48 - wide; g.fillStyle = "#fff"; if (!(i === end && loose.y > 60)) { g.fillRect(side - wide, -14, wide * 2, 28); g.fillStyle = "#161b20"; g.fillText(names[i], side, 1); } g.restore();
    });
    g.scale(MAN, MAN); figure(g, J, face, look);
  }
  const tween = (ms, f) => new Promise((ok) => { if (calm) { f(1); return ok(); } const t0 = performance.now(), step = (t) => { if (!alive) return; const q = clamp((t - t0) / ms, 0, 1); f(q); paint(); q < 1 ? requestAnimationFrame(step) : ok(); }; requestAnimationFrame(step); }), to = (pose, ms, f = back) => { const a = J; return tween(ms, (q) => { J = mix(a, pose, () => f(q)); }); };
  const word = (i, c) => box.querySelector(`mark[data-i="${i}"]`)?.classList.add(c), seen = new ResizeObserver(() => alive && paint()); seen.observe(box);
  const story = (async () => {
    let hand = { l: [pts[0][0] - 9, pts[0][1]], r: [pts[0][0] + 9, pts[0][1]] }; const step = pts[0][0] - J.H[0]; J = shift(J, step, 0); paint(); await tween(260, () => {});
    word(0, "on"); await to(hang(hand.l, hand.r, []), 300);
    for (let i = 1; i <= end; i++) { hand = { ...hand, [i % 2 ? "r" : "l"]: pts[i] }; look = [i % 2 ? 0.6 : -0.6, -0.8]; await tween(130, () => {}); word(i, "on"); await to(hang(hand.l, hand.r, pts), 380); }
    // 마지막 홀드가 흔들리다 빠지고, 멈칫했다가 떨어진다
    const a = J, side = end % 2 ? 1 : -1; face = "wide"; look = [side * 0.7, -0.9]; await tween(420, (q) => { const s = Math.sin(q * 40) * 3 * q; loose.x = s; loose.y = q * 8; loose.turn = side * 0.2 * q; J = shift(a, s * 0.5, q * 7); });
    word(end, "shut"); loose.gone = true; look = [0, 0]; navigator.vibrate?.([18, 40, 18]); const b = J; await tween(280, (q) => { J = shift(b, 0, -Math.sin(q * Math.PI) * 6); J.f[0] += Math.sin(q * 20) * 14; J.k[0] -= Math.sin(q * 20) * 14; });
    const x0 = J.H[0], land = clamp(x0, 110, 330), c = J, low = -20 - c.H[1], y0 = loose.y, floor = -holds[end][1] - 22 - y0; look = [0, -0.4];
    await tween(300 + Math.sqrt(low) * 14, (q) => { const p = shift(c, (land - x0) * q, low * q * q), up = Math.min(1, q * 3), w = Math.sin(q * 34) * 8; for (const [m, x, y, of] of [["l", -44 + w, -44, "S"], ["r", 44 - w, -44, "S"], ["f", 24 + w, -34, "H"], ["k", 50 - w, -20, "H"]]) p[m] = [lerp(p[m][0], p[of][0] + x, up), lerp(p[m][1], p[of][1] + y, up)]; J = p; loose.y = y0 + floor * q * q; loose.x = -side * 60 * q; loose.turn = side * (0.2 + q * 2.4); });
    navigator.vibrate?.(60); const d = J, z = sit(land), lx = loose.x; await tween(420, (q) => { J = mix(d, z, () => out(Math.min(1, q * 2))); const y = -Math.abs(Math.sin(q * Math.PI * 2)) * 26 * (1 - q); J = shift(J, 0, y); loose.y = y0 + floor - Math.sin(q * Math.PI) * 46; loose.x = lx - side * 34 * q; });
    face = "ok"; look = [-0.6, -0.8]; await to({ ...z, l: [z.S[0] - 16, z.S[1] - 46] }, 240); paint();
    say.innerHTML = `<h2 tabindex="-1">${esc(spot)}은 문을 닫았어요</h2><p>${line}</p><p><small>${why ? `${esc(why)} ` : ""}${link(href, "GenRank.com에서 이 질문 보기")}, ${esc(ai)}, ${week}</small></p>`; const go = box.querySelector("button"); go.disabled = false; go.textContent = "이런 곳을 빼고 고르기"; say.querySelector("h2").focus({ preventScroll: true });
    await new Promise((ok) => { go.onclick = ok; });
  })();
  return story.then(() => { alive = false; seen.disconnect(); box.hidden = true; box.innerHTML = ""; });
}
