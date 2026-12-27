// 시험용 벽: 홀드 색 12가지로 문제를 하나씩 내고, 얼룩과 그늘과 조명을 입힌다. 실제 벽 사진이 아니다.
export const HOLDS = { 흰색: [238, 238, 234], 노랑: [242, 206, 40], 주황: [236, 126, 34], 초록: [40, 140, 72], 파랑: [44, 110, 212], 남색: [28, 48, 112], 빨강: [206, 42, 42], 핑크: [226, 84, 150], 보라: [118, 64, 178], 회색: [140, 143, 143], 갈색: [116, 74, 42], 검정: [26, 26, 28] };
export const LIGHTS = { 보통: { rgb: [1, 1, 1], spot: 0.15 }, 어두움: { rgb: [0.3, 0.3, 0.3], spot: 0.15 }, 노란조명: { rgb: [1, 0.8, 0.45], spot: 0.15 }, 얼룩진조명: { rgb: [0.95, 0.9, 0.8], spot: 0.6 } };
const WALLS = { 나무: [207, 178, 140], 회색벽: [176, 176, 172], 짙은벽: [72, 78, 88] };
export { WALLS };
export function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function wall({ light, base, seed = 1, w = 480, h = 360, each = 5 }) {
  const R = rng(seed), names = Object.keys(HOLDS), spots = [], holds = [];
  for (let y = 0; y < 6; y++) for (let x = 0; x < 10; x++) spots.push([24 + x * 48 + (R() - 0.5) * 12, 30 + y * 60 + (R() - 0.5) * 14]);
  spots.sort(() => R() - 0.5);
  names.forEach((name) => { for (let i = 0; i < each; i++) { const [x, y] = spots.pop(); holds.push({ name, x, y, a: 11 + R() * 7, b: 9 + R() * 6, t: R() * 3, dye: 0.9 + R() * 0.2 }); } });
  const lin = (v) => (v / 255) ** 2.2, out = (v) => Math.max(0, Math.min(255, 255 * Math.max(0, v) ** (1 / 2.2))), data = new Uint8ClampedArray(w * h * 4), id = new Int16Array(w * h).fill(-1);
  const cx = w * (0.3 + R() * 0.4), n = () => (R() + R() + R() - 1.5) * 1.1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let c = base, shade = 1 - light.spot * Math.min(1, Math.hypot((x - cx) / w, y / h)), k = -1;
    for (let i = 0; i < holds.length; i++) {
      const o = holds[i], dx = x - o.x, dy = y - o.y, u = (dx * Math.cos(o.t) + dy * Math.sin(o.t)) / o.a, v = (dy * Math.cos(o.t) - dx * Math.sin(o.t)) / o.b, d = u * u + v * v;
      if (d < 1) { k = i; c = HOLDS[o.name]; shade *= o.dye * (1.05 - 0.45 * Math.max(0, dy / o.b)); break; } // 아래쪽이 그늘
      if ((dx - 3) ** 2 / (o.a * o.a) + (dy - 5) ** 2 / (o.b * o.b) < 1) shade *= 0.72; // 벽에 진 그림자
    }
    if (k < 0) shade *= 1 + Math.sin(x * 0.7 + Math.sin(y * 0.05) * 4) * 0.03;
    const p = (y * w + x) * 4; id[y * w + x] = k;
    for (let j = 0; j < 3; j++) data[p + j] = out(lin(c[j]) * shade * light.rgb[j] + 0.004) + n() * 9; // 사진의 잡음
    data[p + 3] = 255;
  }
  return { data, w, h, id, holds };
}
