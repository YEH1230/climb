// GenRank.com API v2에서 실내 클라이밍 질문의 답변을 최근 8주 받아 data/genrank.json에 정리한다.
// 전문은 data/raw.json에 저장해 이 컴퓨터에만 두고(.gitignore), 앱에는 사실과 짧은 인용만 넣는다. 이미 받은 주는 다시 부르지 않는다.
import fs from "node:fs";
import { digest, known, RAW } from "./digest.mjs";
const KEY = process.env.GENRANK_API_KEY?.trim();
const BASE = process.env.GENRANK_BASE || "https://www.genrank.com/api/v2";
const GAP = Number(process.env.GENRANK_GAP ?? 2100); // 분당 30건 한도
const CAT = "services-fitness-climbing", WEEKS = 8;
const soft = process.argv.includes("--soft"); // npm start: 실패해도 저장해 둔 자료로 계속한다
const stop = (msg) => { console.error(msg); process.exit(soft ? 0 : 1); };
if (!KEY) stop("API 키가 없습니다. .env 파일의 GENRANK_API_KEY= 뒤에 키를 적어 주세요. 이번에는 GenRank 자료 없이 엽니다.");

const HELP = { UNAUTHORIZED: "키가 맞지 않습니다. .env의 키 앞뒤에 빠지거나 더 붙은 글자가 없는지 보세요.", QUOTA_EXCEEDED: "오늘이나 이번 달 호출 한도를 다 썼습니다." };
let last = 0;
async function get(path, params = {}) {
  const url = `${BASE}${path}?${new URLSearchParams({ language: "ko", ...params })}`;
  for (let i = 0; i < 3; i++) {
    await new Promise((f) => setTimeout(f, Math.max(0, last + GAP - Date.now())));
    last = Date.now();
    const r = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(20000) });
    if (r.ok) return r.json();
    const { code = "" } = await r.json().catch(() => ({}));
    if (code === "WEEK_NOT_MEASURED") return null;
    const wait = Number(r.headers.get("retry-after") || 5);
    if ((code === "RATE_LIMITED" || r.status === 503) && wait <= 90) { await new Promise((f) => setTimeout(f, wait * 1000)); continue; }
    throw new Error(HELP[code] ?? `${path} 응답 ${r.status} ${code}`);
  }
  throw new Error(`${path}를 세 번 불렀지만 받지 못했습니다`);
}

try {
  const raw = fs.existsSync(RAW) ? JSON.parse(fs.readFileSync(RAW)) : { results: {} };
  const had = known();
  const save = () => fs.writeFileSync(RAW, JSON.stringify(raw));
  const load = async (slug, week) => {
    const key = `${slug}|${week}`;
    if (key in raw.results || had.has(key)) return;
    const r = await get(`/questions/${slug}/results`, { week });
    const same = r?.week_start === week;
    raw.results[key] = same ? { slug, week, responses: r.responses.filter((a) => a.status === "ok" && a.response_text).map((a) => ({ ai: r.models.find((m) => m.model_id === a.model_id)?.name ?? a.model_id, text: a.response_text, names: a.entities?.map((e) => [e.name, e.slug]) ?? [], cites: a.citations?.map((c) => [c.title, c.url]) ?? [] })) } : null;
    save();
  };
  const top = await get(`/categories/${CAT}/rankings`, { limit: 100 });
  const { questions } = await get(`/categories/${CAT}/questions`);
  const qs = questions.filter((q) => q.status === "active").map(({ slug, text }) => ({ slug, text }));
  Object.assign(raw, { category: CAT, week: top.week_start, questions: qs });
  for (let w = 0; w < WEEKS; w++) {
    const week = new Date(Date.parse(`${top.week_start}T00:00Z`) - w * 6048e5).toISOString().slice(0, 10);
    for (const q of qs) await load(q.slug, week);
    console.log(`${week} 주까지 받았습니다`);
  }
  // 지역 질문이 있으면 서울 것만 최신 주로 받는다. 없어도 앱은 그대로 돈다.
  try {
    const { regions } = await get("/regions");
    const seoul = regions.find((r) => r.level === "sido" && /^서울/.test(r.name_ko));
    const near = regions.filter((r) => (r.id === seoul?.id || r.parent_id === seoul?.id) && r.leaves?.some((l) => l.key === CAT));
    raw.regions = near.map((r) => ({ slug: `${CAT}--${r.slug}`, name: r.name_ko }));
    save();
    console.log(near.length ? `서울 지역 질문 ${near.length}개를 찾았습니다` : "이 카테고리에는 서울 지역 질문이 없습니다");
  } catch (e) { console.log(`지역 질문은 건너뜁니다: ${e.message}`); }
  console.log(`답변 ${digest(raw)}편을 정리해 저장했습니다`);
} catch (e) {
  stop(`GenRank.com 자료를 새로 받지 못했습니다: ${e.name === "TimeoutError" ? "20초 안에 답이 없었습니다" : e.message}`);
}
