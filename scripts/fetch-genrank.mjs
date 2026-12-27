// GenRank.com API v2에서 실내 클라이밍 질문의 답변을 최근 8주 받아 data/genrank.json에 정리한다.
// 전문은 data/raw.json에 저장해 이 컴퓨터에만 두고(.gitignore), 앱에는 사실과 짧은 인용만 넣는다. 이미 받은 주는 다시 부르지 않는다.
import fs from "node:fs";
import { digest, known, RAW, OUT } from "./digest.mjs";
import { readGenrank, write, Told } from "./io.mjs";
const KEY = process.env.GENRANK_API_KEY?.trim();
const BASE = process.env.GENRANK_BASE || "https://www.genrank.com/api/v2";
let gap = Number(process.env.GENRANK_GAP ?? 2100); // 대회 키는 분당 30건. 한도를 넘기면 기본 키(분당 10건)에 맞춰 늦춘다
const WAIT = Number(process.env.GENRANK_TIMEOUT) || 20000; // 답을 이만큼 기다려 보고 저장된 자료를 쓴다
const CAT = "services-fitness-climbing", WEEKS = 8;
const soft = process.argv.includes("--soft"); // npm start: 실패해도 저장해 둔 자료로 계속한다
const stop = (msg) => { console.error(msg); process.exit(soft ? 0 : 1); };
if (!KEY) {
  const week = soft && readGenrank(OUT)?.week;
  stop(week ? `저장된 GenRank.com 자료(${week} 주)로 엽니다. 새 주를 받으려면 README의 "API 키 넣기"를 보세요.` : "API 키가 없습니다. .env 파일의 GENRANK_API_KEY= 뒤에 키를 적어 주세요.");
}

const kept = soft ? "저장된 자료로 엽니다" : "새 자료를 받지 못했습니다";
const HELP = { UNAUTHORIZED: `API 키가 맞지 않아 ${kept}. .env의 키 앞뒤에 빠지거나 더 붙은 글자가 없는지 보세요.`, QUOTA_EXCEEDED: `오늘이나 이번 달 호출 한도를 다 써서 ${kept}. 한도가 풀린 뒤 npm run data로 다시 받으세요.` };
let last = 0;
async function get(path, params = {}) {
  const url = `${BASE}${path}?${new URLSearchParams({ language: "ko", ...params })}`;
  for (let i = 0; i < 4; i++) {
    await new Promise((f) => setTimeout(f, Math.max(0, last + gap - Date.now())));
    last = Date.now();
    const r = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(WAIT) });
    if (r.ok) return r.json();
    const { code = "" } = await r.json().catch(() => ({}));
    if (code === "WEEK_NOT_MEASURED") return null;
    const slow = code === "RATE_LIMITED", wait = Number(r.headers.get("retry-after")) || (slow ? 60 : 5);
    if (slow && gap) gap = Math.max(gap, 6500);
    if ((slow || r.status === 503) && wait <= 90) {
      if (slow) console.log(`분당 한도에 닿아 ${wait}초 기다립니다`);
      await new Promise((f) => setTimeout(f, wait * 1000));
      continue;
    }
    if (HELP[code]) throw new Told(HELP[code]);
    throw new Error(`${path} 응답 ${r.status} ${code}`);
  }
  throw new Error(`${path}를 네 번 불렀지만 받지 못했습니다`);
}

// 잘리거나 깨진 전문은 지우지 않고 옆으로 옮긴 뒤 새로 받는다
function readRaw() {
  if (!fs.existsSync(RAW)) return { results: {} };
  try { const raw = JSON.parse(fs.readFileSync(RAW, "utf8")); if (raw.results) return raw; } catch {}
  const bad = `${RAW}.bad-${Date.now()}`;
  fs.renameSync(RAW, bad);
  console.log(`data/raw.json을 읽을 수 없어 ${bad.split(/[\\/]/).pop()}으로 옮기고 새로 받습니다`);
  return { results: {} };
}

try {
  const raw = readRaw();
  const had = known();
  const save = () => write(RAW, JSON.stringify(raw));
  const load = async (slug, week) => {
    const key = `${slug}|${week}`;
    // 최근 두 주가 비어 있으면 늦게 채워질 수 있어 다시 부른다
    if ((key in raw.results && (raw.results[key]?.responses.length || week < recent)) || had.has(key)) return;
    const r = await get(`/questions/${slug}/results`, { week });
    const same = r?.week_start === week;
    raw.results[key] = same ? { slug, week, responses: r.responses.filter((a) => a.status === "ok" && a.response_text).map((a) => ({ ai: r.models.find((m) => m.model_id === a.model_id)?.name ?? a.model_id, text: a.response_text, names: a.entities?.map((e) => [e.name, e.slug]) ?? [], cites: a.citations?.map((c) => [c.title, c.url]) ?? [] })) } : null;
    save();
  };
  const top = await get(`/categories/${CAT}/rankings`, { limit: 100 });
  const { questions } = await get(`/categories/${CAT}/questions`), recent = new Date(Date.parse(`${top.week_start}T00:00Z`) - 6048e5).toISOString().slice(0, 10);
  const qs = questions.filter((q) => q.status === "active").map(({ slug, text }) => ({ slug, text }));
  if (!qs.length) throw new Error("질문 목록이 비어 있습니다");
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
  const n = digest(raw);
  if (readGenrank(OUT).week < top.week_start) console.log(`${top.week_start} 주는 아직 답변이 없어 앞 주 자료를 그대로 씁니다`);
  console.log(`답변 ${n}편을 정리해 저장했습니다`);
} catch (e) {
  const late = e.name === "TimeoutError", offline = e instanceof TypeError && ["fetch failed", "terminated"].includes(e.message); // terminated: 받는 도중에 끊김
  stop(e instanceof Told ? e.message : late ? `GenRank.com의 답이 ${WAIT / 1000}초 안에 오지 않아 ${kept}. 잠시 뒤 npm run data로 다시 받으세요.` : offline ? `GenRank.com에 연결하지 못해 ${kept}. 인터넷을 확인하고 npm run data로 다시 받으세요.` : `GenRank.com 답변을 받다가 멈춰 ${kept}: ${e.message}`);
}
