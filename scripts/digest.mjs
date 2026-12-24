// data/raw.json(받은 답 전문, 내 컴퓨터에만 둠)을 읽어 앱이 쓰는 data/genrank.json을 만든다.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { readAnswer } from "../src/answers.js";
const file = (f) => fileURLToPath(new URL(`../data/${f}`, import.meta.url));
export const RAW = process.env.GENRANK_RAW || file("raw.json"), OUT = process.env.GENRANK_OUT || file("genrank.json");
const saved = () => (fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT)) : null);
// 전문은 없어도 정리본에 이미 있는 주(GitHub에서 돌 때처럼)
export const known = () => new Set(saved()?.answers.filter((a) => a.facts).map((a) => `${a.q}|${a.week}`));
export function digest(raw) {
  const G = JSON.parse(fs.readFileSync(file("gyms.json")));
  const answers = Object.values(raw.results).filter(Boolean).flatMap((r) => r.responses.map((a) => ({ week: r.week, q: r.slug, ai: a.ai, ...readAnswer(a.text, G, a.cites) })));
  const got = new Set(answers.map((a) => `${a.q}|${a.week}`)), from = new Date(Date.parse(raw.week) - 7 * 6048e5).toISOString().slice(0, 10);
  answers.push(...(saved()?.answers.filter((a) => a.facts && a.week >= from && !got.has(`${a.q}|${a.week}`)) ?? []));
  answers.sort((a, b) => b.week.localeCompare(a.week) || a.q.localeCompare(b.q));
  if (!answers.length) throw new Error("받은 답이 하나도 없습니다");
  const data = { week: raw.week, category: raw.category, questions: raw.questions, answers };
  fs.writeFileSync(OUT, JSON.stringify(data).replace(/\{"week"/g, '\n{"week"') + "\n");
  return answers.length;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`답변 ${digest(JSON.parse(fs.readFileSync(RAW)))}편을 다시 정리했습니다`);
