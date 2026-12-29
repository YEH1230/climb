// climber.js가 캔버스에 그리는 사람을 SVG로 옮긴다. 스크립트가 돌기 전의 첫 화면과 공유 그림에 쓴다.
import { figure } from "../src/climber.js";
import { SMALL } from "../src/wall.js";
const n = (v) => Number(v.toFixed(1));
export function drawn(pose, face, look) {
  const out = [], open = [0]; let d = "";
  const into = (t) => { out.push(`<g transform="${t}">`); open[open.length - 1]++; }, round = (x, y, a, b) => { d += `M${n(x - a)} ${n(y)}a${n(a)} ${n(b)} 0 1 0 ${n(2 * a)} 0a${n(a)} ${n(b)} 0 1 0 ${n(-2 * a)} 0`; };
  const g = { save() { open.push(0); }, restore() { out.push("</g>".repeat(open.pop())); }, translate: (x, y) => into(`translate(${n(x)} ${n(y)})`), rotate: (a) => into(`rotate(${n((a * 180) / Math.PI)})`),
    beginPath() { d = ""; }, moveTo(x, y) { d += `M${n(x)} ${n(y)}`; }, lineTo(x, y) { d += `L${n(x)} ${n(y)}`; }, quadraticCurveTo(...p) { d += `Q${p.map(n).join(" ")}`; }, bezierCurveTo(...p) { d += `C${p.map(n).join(" ")}`; }, arc: (x, y, r) => round(x, y, r, r), ellipse: (x, y, a, b) => round(x, y, a, b),
    fill() { out.push(`<path d="${d}" fill="${g.fillStyle}"/>`); }, stroke() { out.push(`<path d="${d}" fill="none" stroke="${g.strokeStyle}" stroke-width="${g.lineWidth}" stroke-linecap="${g.lineCap}" stroke-linejoin="round"/>`); } };
  figure(g, pose, face, look); return `<g transform="scale(${SMALL})">${out.join("")}</g>`;
}
