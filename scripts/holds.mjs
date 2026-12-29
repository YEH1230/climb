// 홀드 그림 한 장(dist/holds.svg)을 만든다. 가로는 새 문제가 나온 뒤의 날수(0~6일, 마지막 칸은 모름), 세로는 홀드의 생김새 넷이다. style.css의 .hold가 칸 하나를 골라 보여 준다.
// 볼트 구멍, 손이 들어가는 홈, 벽에 진 그늘로 홀드인 것을 알리고, 초크는 손이 닿는 자리에 손가락 자국부터 묻는다.
const W = 48, H = 44, LIT = "#2fb3a1", DEEP = "#17796d", INK = "#10161b";
// d 윤곽, edge 손가락을 거는 윗면의 능선, bolt 볼트 자리들, grab 손이 닿는 두 자리(초크는 여기서부터 번진다), shine 반짝임
const KINDS = [
  { d: "M10 7C18 1 34 2 41 11C47 19 45 33 38 39C32 43 25 39 25 33C25 27 20 27 14 28C3 29 1 14 10 7Z", edge: "M6 21C10 15 30 11 35 20C38 26 36 33 34 40", bolt: [[24, 18]], grab: [[13, 13], [33, 13]], shine: "M12 9.5C17 6 25 5 31 7" },
  { d: "M3 27C5 16 15 5 30 4C41 3 48 9 45 16C43 21 37 20 32 23C25 28 22 38 13 40C5 41 2 35 3 27Z", edge: "M6 34C9 24 19 13 32 12C38 12 42 13 45 14", bolt: [[20, 22]], grab: [[14, 18], [31, 9]], shine: "M9 19C13 12 21 8 28 7.5" },
  { d: "M5 21C1 14 6 5 14 5C22 5 22 13 27 16C32 19 39 16 43 22C48 29 43 40 34 40C26 40 26 32 21 28C16 25 9 28 5 21Z", edge: "M6 18C11 11 18 14 23 20C29 25 37 21 44 28", bolt: [[13, 14], [35, 30]], grab: [[23, 18], [35, 22]], shine: "M8 13C9 9 13 7.5 16 8.5" },
  { d: "M24 3C31 2 33 8 38 11C44 14 47 20 43 26C40 31 42 37 35 40C28 42 25 38 19 39C11 41 5 37 6 30C7 24 2 20 6 14C10 9 17 11 24 3Z", edge: "M7 22C13 15 33 13 42 23", bolt: [[24, 27]], grab: [[15, 16], [31, 14]], shine: "M12 14C17 13 20 10 24 7" },
];
const f = (n) => +n.toFixed(1), rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };
// 초크. 날이 갈수록 손이 닿는 두 자리에서 번지고, 가루 알갱이가 늘고, 엿새면 윗면이 거의 하얗다
function chalk({ grab }, n, k) {
  if (!n) return "";
  const size = [0, 3, 4.6, 6.2, 7.8, 9.6, 11.6][n], dot = (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`, near = (i, s, far) => { const [x, y] = grab[i % 2], a = rnd(i, k + s) * 6.28, d = Math.sqrt(rnd(i, k + s + 9)) * far; return [x + Math.cos(a) * d * 1.25, y + Math.sin(a) * d * 0.9]; };
  const puffs = (m, s, far, r) => Array.from({ length: m }, (_, i) => dot(...near(i, s, far), r * (0.7 + rnd(i, s) * 0.6))).join("");
  return `<g fill="#fff"><g opacity=".4">${puffs(8, 1, size * 0.8, size * 0.62)}</g><g opacity=".95">${puffs(n < 2 ? 4 : 10, 2, size * 0.62, size * 0.42)}</g>${puffs(n * 5, 3, size * 1.7, 0.75)}</g>`;
}
const one = (kind, k, n) => {
  const { d, edge, bolt, shine } = kind;
  if (n > 6) return `<path d="${d}" fill="#fff" fill-opacity=".35" stroke="#7d8a92" stroke-width="2" stroke-dasharray="4 3"/>`;
  return `<path d="${d}" transform="translate(1.5 2.5)" fill="${INK}" opacity=".28"/><g clip-path="url(#c${k})"><path d="${d}" fill="${DEEP}"/><path d="${d}" transform="translate(-2 -4.5)" fill="${LIT}"/><path d="${edge}" fill="none" stroke="${DEEP}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>${chalk(kind, n, k)}</g>${n < 4 ? `<path d="${shine}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>` : ""}${bolt.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${DEEP}"/><path d="M${x - 1.3} ${y - 2.3}h2.6l1.3 2.3-1.3 2.3h-2.6l-1.3-2.3Z" fill="${INK}"/>`).join("")}<path d="${d}" fill="none" stroke="${INK}" stroke-width="2"/>`;
};
// 칸보다 조금 작게 그려 둘레를 비운다. 사파리 계열은 그림을 줄여 보여 줄 때 옆 칸의 가장자리가 한 줄 비친다
export const holdsSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W * 8} ${H * 4}" width="${W * 8}" height="${H * 4}"><defs>${KINDS.map((k, i) => `<clipPath id="c${i}"><path d="${k.d}"/></clipPath>`).join("")}</defs>${KINDS.map((kind, k) => Array.from({ length: 8 }, (_, n) => `<g transform="translate(${f(n * W + 0.7)} ${f(k * H + 0.8)})scale(.95)">${one(kind, k, n)}</g>`).join("")).join("")}</svg>`;
