// data/raw.json(받은 답 전문, 내 컴퓨터에만 둠)을 읽어 앱이 쓰는 data/genrank.json을 만든다.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { readGenrank, readJson, write, tellErrors, lastWeek, Told } from "./io.mjs";
import { readAnswer, readLead, clean, names } from "../src/answers.js";
const file = (f) => fileURLToPath(new URL(`../data/${f}`, import.meta.url));
export const RAW = process.env.GENRANK_RAW || file("raw.json"), OUT = process.env.GENRANK_OUT || file("genrank.json");
const saved = () => readGenrank(OUT);
// 전문은 없어도 정리본에 이미 있는 주(GitHub에서 돌 때처럼)
export const known = () => new Set(saved()?.answers.filter((a) => a.facts).map((a) => `${a.q}|${a.week}`));
export function digest(raw) {
  const G = JSON.parse(fs.readFileSync(file("gyms.json"))), places = JSON.parse(fs.readFileSync(file("lead.json"))).places;
  const old = saved(), week = lastWeek([...Object.values(raw.results).filter((r) => r?.responses.length), ...(old?.answers ?? [])]); // 답이 온 마지막 주. 새 주가 비어 오면 앞 주를 그대로 쓴다
  if (!week) throw new Told("받은 답이 하나도 없습니다. 저장된 자료는 그대로 두었습니다.");
  const from = new Date(Date.parse(week) - 7 * 6048e5).toISOString().slice(0, 10); // 최근 8주만 쓴다. 전문에는 더 오래된 주가 남아 있을 수 있다
  const results = Object.values(raw.results).filter((r) => r && r.week >= from);
  const answers = results.flatMap((r) => r.responses.map((a) => ({ week: r.week, q: r.slug, ai: a.ai, ...readAnswer(a.text, G, a.cites) })));
  const got = new Set(answers.map((a) => `${a.q}|${a.week}`));
  answers.push(...(old?.answers.filter((a) => a.facts && a.week >= from && !got.has(`${a.q}|${a.week}`)) ?? []));
  // 리드벽을 물은 질문의 답에서 리드 시설을 두고 한 말
  const ropes = new Set(raw.questions.filter((q) => /리드/.test(q.text)).map((q) => q.slug));
  const lead = results.filter((r) => ropes.has(r.slug)).flatMap((r) => r.responses.flatMap((a) => readLead(a.text, places).map((x) => ({ week: r.week, q: r.slug, ai: a.ai, ...x }))));
  lead.push(...(old?.lead?.filter((a) => a.week >= from && !got.has(`${a.q}|${a.week}`)) ?? []));
  lead.sort((a, b) => b.week.localeCompare(a.week));
  // AI가 근거로 든 글 가운데 제목에 지점 이름이 있는 것
  const cites = {};
  for (const r of results) for (const a of r.responses) for (const [title, url] of a.cites ?? []) {
    if (!title || !/^https?:/.test(url) || /genrank\.com|google\./.test(url)) continue;
    const t = clean(title).replace(/\s?\.\.\.$/, "").slice(0, 60);
    for (const g of G.gyms) if (names(g).test(t)) {
      const l = (cites[g.id] ??= []), x = l.find((c) => c.url === url);
      if (x) { x.n++; if (r.week > x.week) Object.assign(x, { week: r.week, q: r.slug, ai: a.ai }); } else l.push({ title: t, url, week: r.week, q: r.slug, ai: a.ai, n: 1 });
    }
  }
  // 전문이 없는 주에 읽은 글은 정리본에서 이어받는다
  for (const [id, l] of Object.entries(old?.cites ?? {})) for (const c of l) if (c.week >= from && !got.has(`${c.q}|${c.week}`) && !cites[id]?.some((x) => x.url === c.url)) (cites[id] ??= []).push(c);
  const rank = (c) => (/세팅/.test(c.title) ? 2 : /map\.naver|place\.naver/.test(c.url) ? 0 : 1); // 세팅 공지를 맨 앞, 지도 항목은 뺀다
  for (const id in cites) cites[id] = cites[id].filter(rank).sort((a, b) => rank(b) - rank(a) || b.n - a.n || b.week.localeCompare(a.week)).slice(0, 4);
  answers.sort((a, b) => b.week.localeCompare(a.week) || a.q.localeCompare(b.q));
  const questions = [...raw.questions, ...(old?.questions.filter((q) => !raw.questions.some((x) => x.slug === q.slug) && answers.some((a) => a.q === q.slug)) ?? [])]; // 목록에서 빠진 질문도 답이 남아 있으면 둔다
  const data = { week, category: raw.category, questions, cites, lead, answers };
  write(OUT, JSON.stringify(data).replace(/\{"week"/g, '\n{"week"') + "\n");
  return answers.length;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  tellErrors();
  console.log(`답변 ${digest(readJson(RAW, "data/raw.json", "npm run data로 먼저 받아 주세요."))}편을 다시 정리했습니다`);
}
