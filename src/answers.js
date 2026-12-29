// AI 답변 글에서 암장마다 한 말을 찾는다: 세팅 요일, 난이도 체감, 이용권 값, 문 닫은 지점, 색 이름.
// 데이터 정리(scripts/digest.mjs)와 화면의 '붙여 넣기'가 같이 쓴다.
export const BRANDS = [
  ["theclimb", /더\s?클라임(?!\s?어스)|the\s?climb(?!ing)/gi],
  ["seoulforest", /서울숲\s?클라이밍/g],
  ["peakers", /피커스(?:\s?클라이밍)?|peakers(?:\s?클라이밍)?/gi],
  ["park", /클라이밍\s?파크|climbing\s?park/gi],
  ["son", /손상원\s?클라이밍(?:\s?짐)?/g],
  ["damjang", /신촌\s?담장|담장\s?클라이밍/g],
];
const COLOR = /흰색|하양|하얀색|노랑|노란색|주황|초록|파랑|파란색|남색|빨강|빨간색|핑크|분홍|회색|갈색|검정|검은색|(?:^|[\s,·/(>→~])보라(?=색|\s*[,·/)>→~])/; // "초보라면"의 보라는 색이 아니다
export const REASONS = [
  ["learn", /초보|입문|기초\s?강습|스타터/g, /추천|친절|체계|좋|인기|쉬[운워]|적합|친화|전용|별도|최적|세심/],
  ["endure", /지구력|리드(?:월|벽|·|\s?클라이밍)|킬터|문보드/g],
  ["room", /(?:공간|매장)[이은도]? (?:매우 |아주 )?넓|넓(?:은|고 쾌적한) (?:공간|환경|매장|시설)|대형(?!\s?쇼핑)|쾌적한 (?:시설|환경|공간)|\d{3}평/g],
  ["wash", /샤워|세족|라커|락커|무료 주차|스트레칭/g],
];
const UNSURE = /확인하지 못|찾지 못|언급은 없|보장은 아|근거는|암장들|암장은 보통/;
const AWARE = /폐점|폐업|문을 닫|영업\s?종료/;
// 답변이 스스로 한 말이 아니라 다른 글이나 순위에 나온 이름을 옮긴 줄
const VIA = /블로그|(?:다른|이라는|나열한|소개한) 글|순위(?:에서|에)/;
const OTHER = /클라이밍(?!\s?(?:체인|브랜드|프랜차이즈))|클라임|볼더|짐\b|센터|더플라스틱|장한평|게이트원|웨이브락|알레|손짐|구파발/; // 우리 목록에 없는 암장의 이야기가 시작되는 줄

// 주기를 말하는 문장에서 우리 목록에 없는 암장으로 넘어갔는지. "영등포점은 매주, 퍼즐클라이밍은 2주마다"의 2주는 영등포점 이야기가 아니다.
const NAME = /[가-힣A-Za-z]{2,}\s?(?:클라이밍|클라임|볼더)|그랩잇|스포츠아일랜드|([가-힣]{2,4})점(?=[은는이도]\s)/g;
const ROAM = /교차|원정|옮겨|지점을 돌|여러 지점/; // 지점을 옮겨 다니면 매주 새 문제라는 말은 그 지점의 주기가 아니다
// "매주 혹은 2주에 한 번"처럼 주기가 갈리는 말은 어느 쪽으로도 세지 않는다
const SPLIT = /(?:매주|격주|[1-4]주)(?:마다|에\s?한\s?번씩?)?\s*(?:혹은|또는|이나|~)\s*(?:매주|격주|[2-4]주)(?:마다)?/g;
const EACH = /지점(?:마다|별로)/;
// "더클라임과 더불어 양대 산맥"처럼 견주려고 부른 이름. 그 줄은 앞에서 말하던 암장의 이야기다.
const BESIDE = /^(?:\s?[가-힣]{2,4}점)?\s?(?:[와과]\s(?:더불어|함께|나란히|쌍벽|비교)|에\s(?:이어|버금)|\s?(?:못지않|다음으로))/;
// 표의 한 줄이 칸 이름(세팅 주기, 특징…)으로 시작하면 위에서 말하던 암장, 아니면 새 암장의 이야기다
const CELL = /^\|?\s*(?:세팅|셋팅|주기|교체|특징|장점|추천|이유|위치|지점|시설|난이도|가격|요금|비용|이용|일일|운영|규모|강습|분위기|기타)/;
// 지점 하나가 아니라 여럿을 늘어놓은 말. "성수점 등", "종로점, 건대점"
const MORE = /^점?\s*(?:등(?![가-힣]*점)|[,·/]\s*[가-힣]{2,4}(?:점|\s*[,·/)]|\s*등))/;

const branches = (g) => [g.name.match(/\s(\S+)점$/)?.[1], g.aka?.replace(/점$/, "")].filter(Boolean);
export const clean = (s) => s
  .replace(/\\([^\w\s])/g, "$1").replace(/\*\*|`|\[강조 표시 (?:시작|끝)\]/g, "")
  .replace(/\(https?:[^\s)]*\)?/g, "").replace(/https?:\S+/g, "")
  .replace(/(?:^|(?<=\s))_?[A-Za-z0-9-]*_[A-Za-z0-9_-]{8,}/g, "").replace(/\[\d+(?:,\s*\d+)*\]/g, "").replace(/\s{2,}/g, " ").trim();
// 글 제목에서 그 지점을 찾는 식
export const names = (g) => new RegExp(`(?:${BRANDS.find(([id]) => id === g.brand)[1].source})[^가-힣]{0,3}(?:클라이밍\\s?)?(?:짐\\s?)?(?:${branches(g).join("|") || "$^"})`, "i");
const brandsIn = (l) => BRANDS.flatMap(([id, re]) => [...l.matchAll(re)].map((m) => ({ id, at: m.index, end: m.index + m[0].length }))).sort((a, b) => a.at - b.at);

// 그 말이 들어 있는 문장만 잘라 온다. 길면 앞뒤를 줄인다.
const quote = (...a) => cut(...a).replace(/^[^\[\]]{0,80}\.\.\.\]\s*—\s*/, ""); // 잘린 출처 제목은 뗀다
function cut(line, at, end = at, max = 96) {
  let a = 0, z = line.length;
  for (const m of line.matchAll(/[.!?]\s+|\s\|\s/g)) { const e = m.index + m[0].length; if (e <= at) a = e; else if (m.index >= end) { z = m.index + (m[0][0] === " " ? 0 : 1); break; } }
  if (z - a > max) { const s = Math.max(a, Math.min(at - max / 2, z - max)), e = s + max; return (s > a ? "…" : "") + line.slice(s, e).replace(/^(?:[-*•|#\s]+|\d+\.\s)+/, "").trim() + (e < z ? "…" : ""); }
  return line.slice(a, z).replace(/^(?:[-*•|#\s]+|\d+\.\s)+/, "").replace(/[\s|]+$/, "");
}

export function readAnswer(text, { gyms, closed }, cites = []) {
  const facts = [], shut = new Map(), found = new Map();
  let ctx = null; // { brand, gyms, other } 앞에서 말하던 암장
  const paths = []; // 문 닫은 지점이 있는 브랜드의 지점을 셋 이상 늘어놓은 문장들
  // 같은 말이 또 나오면 처음 것을 쓰되, 지점을 콕 집은 말이 묶어 한 말보다 먼저다
  const add = (f) => {
    const i = facts.findIndex((x) => x.kind === f.kind && x.brand === f.brand && x.gym === f.gym && x.v === f.v);
    if (i < 0) facts.push(f); else if (facts[i].group && !f.group) facts[i] = f;
  };
  for (const raw of text.split(/\n+/)) {
    const line = clean(raw);
    if (!line) continue;
    const all = brandsIn(line), hits = all.filter((h) => !BESIDE.test(line.slice(h.end)));
    const spots = []; // 줄에 나온 지점들
    const near = (i) => hits.filter((h) => h.at <= i).at(-1)?.id ?? (hits.length ? null : ctx?.brand);
    for (const g of gyms) for (const b of branches(g)) for (const m of line.matchAll(new RegExp(`${b}(?=점|\\s*[,·/)|:]|\\s등|$)`, "g"))) {
      const before = line.slice(0, m.index);
      if (/[가-힣]$/.test(before) && !/(클라임|클라이밍|파크|피커스|짐)$/.test(before)) continue;
      if (/점\s?\($/.test(before) && /^[^)]{0,8}\)/.test(line.slice(m.index))) continue; // "논현점 (강남/서초)"의 강남은 동네 이름
      if (!hits.length && /(?:클라이밍|클라임|볼더|짐|센터)[가-힣A-Za-z]*\s?\($/.test(before)) continue; // "- 클라임원(성수)"는 앞에서 말하던 암장의 지점이 아니다
      if (near(m.index) === g.brand) spots.push({ at: m.index, gym: g.id, brand: g.brand, more: MORE.test(line.slice(m.index + b.length)) });
    }
    spots.sort((a, b) => a.at - b.at);
    const head = line.slice(0, 40);
    if (hits.length) {
      const h = hits.at(-1), own = spots.filter((s) => s.at > h.at && s.at < h.end + 60);
      const stranger = !own.length && /^\s*[(]?\s*([가-힣]{2,4})점/.exec(line.slice(h.end));
      ctx = { brand: h.id, gyms: own.map((s) => s.gym), group: own.length > 1 || own.some((s) => s.more), other: !!stranger };
    } else if (/^(\d+\.|#+)\s/.test(line) || (!spots.length && /^\|?[^|]+\|[^|]+\|/.test(line) && !CELL.test(line)) || (OTHER.test(head) && !spots.length && /^[-*•|\[]/.test(line))) ctx = null;

    for (const h of all) if (!found.has(h.id)) found.set(h.id, new Set());
    for (const s of spots) (found.get(s.brand) ?? found.set(s.brand, new Set()).get(s.brand)).add(s.gym);
    // "주요 지점: 강남, 양재, 신림, 연남…"처럼 한 브랜드의 지점을 넷 넘게 늘어놓은 줄은 앞줄에 이름이 없어도 그 브랜드 이야기다
    const lined = (!hits.length && ctx) || /^[^\w가-힣]*\[/.test(line) ? [] : [...new Set(gyms.map((g) => g.brand))].map((id) => [id, gyms.filter((g) => g.brand === id && branches(g).some((b) => new RegExp(`(?<![가-힣])${b}(?=점|\\s*[,·)]|\\s등)`).test(line))).map((g) => g.id)]).find(([id, l]) => l.length > 3 && hits.every((h) => h.id === id)) ?? [];
    if (lined.length) for (const g of lined[1]) (found.get(lined[0]) ?? found.set(lined[0], new Set()).get(lined[0])).add(g);
    if (!/^\[?.{0,3}\]?\s*\[.*\]\s*$/.test(line)) for (const c of closed) {
      const m = line.match(new RegExp(c.text));
      if (!m || (near(m.index) ?? lined[0] ?? (AWARE.test(line) && found.has(c.brand) ? c.brand : null)) !== c.brand) continue;
      // 이름이 출처 제목에만 있거나 다른 암장과 견주려고 쓴 줄은 추천이 아니다.
      if (/^[^\w가-힣]*\[[^\]]*\]/.test(line) || /비교/.test(line)) continue;
      // 같은 지점이 또 나오면 닫았다고 밝힌 말, 스스로 한 말, 옮긴 말 순으로 남긴다
      const x = { id: c.id, aware: AWARE.test(line), quote: quote(line, m.index), ...(VIA.test(line) && { via: true }) }, was = shut.get(c.id), rank = (y) => (y.aware ? 2 : y.via ? 0 : 1);
      if (!was || rank(x) > rank(was)) shut.set(c.id, x);
    }
    // 다른 글을 옮긴 줄, 출처 제목, 견주는 줄, 닫았다고 알려 주는 줄, "지역(예: 홍대, 성수)을 알려 주세요"처럼 되묻는 줄은 가라고 한 말이 아니다
    if (!/^[^\w가-힣]*\[[^\]]*\]/.test(line) && !/비교/.test(line) && !VIA.test(line) && !AWARE.test(line) && !/원하시|알려\s?주|말씀|지역\s?\(/.test(line)) for (const id of new Set(closed.map((c) => c.brand))) {
      const names = roll(line, gyms.filter((g) => g.brand === id), closed.filter((c) => c.brand === id)).filter(([, , at]) => (near(at) ?? lined[0]) === id);
      for (const l of Object.values(Object.groupBy(names, ([, , at]) => [...line.slice(0, at).matchAll(/[.!?]\s/g)].length))) if (l.length > 2) paths.push(l.map(([name, gym]) => [name, gym]));
    }
    if (UNSURE.test(line)) continue;

    // i번째 글자에서 한 말이 어느 암장 이야기인지
    const about = (i) => {
      const from = hits.filter((h) => h.at <= i).at(-1), to = hits.find((h) => h.at > i)?.at ?? line.length;
      const brand = from?.id ?? ctx?.brand;
      if (!brand) return [];
      const mine = spots.filter((s) => s.brand === brand && s.at >= (from?.at ?? 0) && s.at < to);
      const prior = mine.filter((s) => s.at < i), use = prior.length ? prior : mine.filter((s) => s.at - i < 60);
      // 문장 안에 바로 앞에 놓인 지점이 있으면 그 지점만, 나열이면 모두
      if (use.length) { const last = use.at(-1), list = use.filter((s, k) => use.slice(k).every((x, j, a) => !j || x.at - a[j - 1].at < 12)); const who = list.length ? list : [last], group = who.length > 1 || who.some((s) => s.more); return who.map((s) => ({ brand, gym: s.gym, ...(group && { group }) })); }
      if (from && /^\s*\(?\s*[가-힣]{2,4}점/.test(line.slice(from.end))) return [];
      if (!from && ctx?.other) return [];
      if (!from && ctx?.gyms.length) return ctx.gyms.map((gym) => ({ brand, gym, ...(ctx.group && { group: true }) }));
      return [{ brand, gym: null }];
    };
    const url = () => { const t = line.match(/^[^\w가-힣]*(?:\[?\d*\]?\s*)?\[(.{6,}?)(?:\s?\.\.\.)?\]\s*(?:—|$)/)?.[1]; return t && cites.find(([c]) => c && clean(c).slice(0, 14) === t.slice(0, 14))?.[1]; };
    const say = (kind, v, i, end) => { for (const a of about(i)) add({ ...a, kind, v, quote: quote(line, i, end), ...(url() && { url: url() }) }); };

    // 앞에서 말하던 암장과 이 말 사이에, 또는 "2주마다 바뀌는 ○○클라이밍"처럼 바로 뒤에 다른 암장이 끼어 있는지
    const ours = (at, end) => hits.some((h) => h.at < end && h.end > at) || spots.some((s) => s.at >= at && s.at < end);
    const others = (from, to) => { const part = line.slice(from, to); return [...part.matchAll(NAME)].some((m) => !ours(from + m.index, from + m.index + m[0].length) && !/^(?:실내|스포츠|리드|전국|대형|체인)/.test(m[0])); };
    const stray = (i, n) => {
      const from = Math.max(0, ...hits.filter((h) => h.at <= i).map((h) => h.end), ...spots.filter((s) => s.at < i).map((s) => s.at + 2));
      const next = line.slice(i + n).match(/^\s*[가-힣]{1,6}(?:는|된)\s[^,.]{0,24}/);
      return others(from, i) || (!!next && others(i + n, i + n + next[0].length));
    };
    if (/세팅|셋팅|문제|리셋/.test(line)) {
      for (const m of line.matchAll(/매주\s*(?:정기\s*)?([월화수목금토일])요일(?!\s*등)/g)) say("day", "일월화수목금토".indexOf(m[1]), m.index);
      const split = [...line.matchAll(SPLIT)];
      for (const m of line.matchAll(/격주|[2-4]주마다|매주/g)) {
        if (split.some((x) => m.index >= x.index && m.index < x.index + x[0].length)) continue;
        const said = quote(line, m.index, m.index, 400);
        if (ROAM.test(said) || stray(m.index, m[0].length)) continue;
        const who = about(m.index), list = EACH.test(said) && who.length ? [{ brand: who[0].brand, gym: null }] : who;
        for (const a of list) add({ ...a, kind: "every", v: m[0] === "매주" ? 1 : m[0] === "격주" ? 2 : Number(m[0][0]), quote: quote(line, m.index), ...(url() && { url: url() }) });
      }
    }
    for (const m of line.matchAll(/(?:비교적|상대적으로)\s?쉬[운워]|난이도가?\s?(?:비교적\s?)?(?:쉬운|후한)/g)) say("feel", -1, m.index);
    for (const m of line.matchAll(/난이도[가는]?[^.|]{0,14}(?:매콤|매운|빡센|짠\s)/g)) say("feel", 1, m.index);
    // 암장을 고르는 이유. 지점을 콕 집어 좋게 말한 문장만 센다.
    if (!/상이|유무|부산|수원|판교|원하시|알려\s?주시|말씀/.test(line)) for (const [kind, re, good] of REASONS) for (const m of line.matchAll(re)) {
      const said = quote(line, m.index, m.index, 400);
      // 체인 전체 자랑과 "초보에게 어렵다"는 말은 지점을 고르는 이유가 아니다
      if (!/지점에 따라|평부터|체인|프랜차이즈|브랜드|다수 지점|여러 지점|지점(?:이|을|들을) (?:보유|운영|두|많)/.test(said) && !/어려운|어렵|홍대|신사/.test(said) && (!good || good.test(said))) say(kind, 1, m.index);
    }
    for (const m of line.matchAll(/일일\s?(?:이용)?권[^0-9|+되]{0,14}?(?:([0-9]{1,2}),?([0-9]{3})\s?원|([0-9])만\s?원)/g)) say("pass", m[3] ? m[3] * 1e4 : Number(m[1] + m[2]), m.index, m.index + m[0].length);
  }
  const list = facts.filter((f) => f.gym || ["day", "every", "pass"].includes(f.kind));
  // 하나만 남긴다. 문 닫은 지점을 말한 답이면 그 말이 든 문장이 먼저고, 그다음은 이름이 많은 문장
  const told = (p) => p.some(([, id]) => shut.has(id)), path = paths.reduce((a, b) => (told(b) - told(a) || b.length - a.length) > 0 ? b : a, []);
  return { color: COLOR.test(text), facts: list, closed: [...shut.values()], brands: [...found].map(([id, s]) => ({ id, gyms: [...s] })), ...(path.length && { path }) };
}

// 문 닫은 지점을 AI가 어떻게 말했는지 센다. 분모는 그 브랜드의 지점을 하나라도 이름으로 댄 답변이다.
// "홍대점"이라고만 쓴 말은 홍대입구역 근처의 여는 연남점을 부른 것일 수 있다. 정확한 이름(mix.sure)을 썼거나 그 답변이 연남점(mix.gym)도 따로 말했을 때만 확실하다고 본다.
// x: 답변의 closed 한 칸, answer: readAnswer 결과나 genrank.json의 답변, c: gyms.json의 closed 한 칸
export const unsureShut = (x, answer, c) => !!c.mix && !x.aware && !new RegExp(c.mix.sure).test(x.quote) && !answer.brands.some((b) => b.gyms.includes(c.mix.gym));
// 문 닫은 지점이 있는 브랜드의 지점을 말한 답변마다 한 칸. 첫 화면의 홀드 하나가 답변 하나다. 받은 차례(최신 주부터) 그대로 돌려준다.
// is: wrong 문 닫은 지점을 스스로 있다고 한 답변, via 다른 글이나 순위를 옮긴 답변, told 문을 닫았다고 알려 준 답변, vague 어느 지점인지 분명하지 않아 세지 않는 답변, ok 나머지
// shut 그렇게 말한 문 닫은 지점, gyms 함께 말한 여는 지점(그 브랜드만), quote 그 말. ok는 그 브랜드의 지점을 두고 한 말이 저장돼 있을 때만 있고, 없으면 빈 글자다.
export function shutWall(answers, closed) {
  const by = Object.fromEntries(closed.map((c) => [c.id, c])), brands = new Set(closed.map((c) => c.brand));
  return answers.flatMap((a) => {
    const all = a.closed.filter((x) => a.week > by[x.id].date), mine = a.brands.filter((b) => brands.has(b.id) && b.gyms.length), gyms = mine.flatMap((b) => b.gyms);
    if (!all.length && !mine.length) return [];
    const shut = all.filter((x) => !unsureShut(x, a, by[x.id])), wrong = shut.filter((x) => !x.aware && !x.via), told = shut.filter((x) => x.aware);
    const [is, l] = wrong.length ? ["wrong", wrong] : told.length ? ["told", told] : shut.length ? ["via", shut] : all.length ? ["vague", all] : ["ok", []];
    const said = l[0] ?? a.facts.find((f) => gyms.includes(f.gym) && !f.group) ?? a.facts.find((f) => gyms.includes(f.gym));
    return [{ ai: a.ai, week: a.week, q: a.q, href: askUrl(a.q), is, shut: l.map((x) => x.id), gyms, quote: said?.quote ?? "" }];
  });
}
// 답변이 말한 지점을 인용에 나온 차례대로. 첫 화면에서 홀드 하나가 이름 하나다. 문장 하나만 읽고, 여러 문장을 이어 붙이지 않는다.
// 이름이 둘이 안 되면(문 닫은 지점을 말한 답은 하나라도 있으면 된다) 차례를 알 수 없어 빈 목록. 닫았다고 알려 준 답도 가라고 한 것이 아니라 빈 목록이다.
// { name 인용에 적힌 그대로, id 지점(우리 목록에 없으면 null), shut 닫음 true, 여는 곳이나 모르는 곳 false, 어느 지점인지 분명하지 않으면 null, why }
// why: 닫은 지점으로 본 까닭. name 그 지점의 이름을 그대로 적음, beside 같은 답이 이웃한 여는 지점(mix.gym)을 따로 말함. 닫은 지점이 아니면 null, 분명하지 않으면 "unsure"
// 이름은 답변 전문에서 뽑아 둔 path가 먼저고(readAnswer), 없으면 저장된 인용에서 읽는다.
export function route(answer, { gyms, closed }) {
  const shut = closed.filter((c) => answer.week > c.date), brands = new Set(shut.map((c) => c.brand)), said = answer.closed.filter((x) => shut.some((c) => c.id === x.id));
  if (said.some((x) => x.aware)) return [];
  const step = ([name, id]) => {
    const c = shut.find((c) => c.id === id), x = c && said.find((x) => x.id === id);
    if (!c) return closed.some((c) => c.id === id) ? { name, id: null, shut: false, why: null } : { name, id, shut: false, why: null }; // 닫기 전의 답
    if (!x || unsureShut(x, answer, c)) return { name, id: null, shut: null, why: "unsure" };
    return { name, id, shut: true, why: c.mix && !new RegExp(c.mix.sure).test(name) ? "beside" : "name" };
  };
  if (!brands.size) return [];
  const full = answer.path?.map(step);
  if (full && (!said.length || full.some((x) => x.why))) return full; // 문 닫은 지점을 말한 답인데 뽑힌 문장에 그 이름이 없으면 인용을 쓴다
  const quotes = said.length ? said.map((x) => x.quote) : answer.facts.filter((f) => brands.has(f.brand) && f.gym).map((f) => f.quote);
  const best = quotes.map((q) => roll(q, gyms.filter((g) => brands.has(g.brand)), shut)).reduce((a, b) => (b.length > a.length ? b : a), []).map(step);
  return best.length > 1 || (said.length && best.some((x) => x.why)) ? best : [];
}
// 글 한 토막에 나온 지점 이름을 차례대로 [이름, 지점, 자리]. 같은 이름은 한 번만. gyms와 closed는 그 브랜드 것만 준다.
const AREA = /^(?:서울|경기|수도권|인천|부산|대구|대전|전국|강북|강서|강동)$/;
function roll(q, gyms, closed) {
  const l = [...q.matchAll(/(?<![가-힣])((?:더\s?클라임\s?)?(?:B\s?)?)([가-힣]{2,4}?)(?:점|(?<=[,·/]\s?[가-힣]{2,4})(?=(?:에서?|을|를)(?![가-힣]))|(?=\s*[,·/)|]|\s+(?:등(?![반급산록])|및\s)|\s*$))/g)].filter((m) => !/(?<!지)점\s?\([^)]*$/.test(q.slice(0, m.index))).map((m) => { // "논현점 (강남/서초)"의 강남은 동네 이름이다
    const end = m.index + m[0].length, id = (closed.find((c) => c.name.match(/(\S+)점$/)?.[1] === m[2]) ?? gyms.find((g) => branches(g).includes(m[2])))?.id ?? null;
    const cut = /…$/.test(q.slice(0, m.index)) || (!/점$/.test(m[0]) && /^\s*…/.test(q.slice(end))); // 인용이 잘린 자리의 이름은 온전한지 알 수 없다
    const mix = closed.find((c) => c.id === id)?.mix, pair = !!mix && gyms.some((g) => g.id === mix.gym && branches(g).some((b) => new RegExp(`^\\s*/\\s*${b}`).test(q.slice(end)))); // "홍대/연남점"은 연남점을 풀어 쓴 말이다
    return { at: m.index, end, name: m[0].replace(/^더\s?클라임\s*(?=\S)/, ""), id, ok: !!id && !cut && !pair, cut: cut || pair };
  });
  // 우리 목록에 없는 이름(일산점 등)은 아는 지점과 나란히 늘어놓았을 때만 지점으로 본다. "있고, 연남점"의 "있고"는 이름이 아니다
  const near = (a, b) => a && b && /점$/.test(a.name) === /점$/.test(b.name) && /^\s*(?:\([^)]*\)\s*)?(?:[,·/]|및)\s*$/.test(q.slice(a.end, b.at));
  for (let more = true; more;) { more = false; l.forEach((x, i) => { if (!x.ok && !x.cut && !AREA.test(x.name) && [[l[i - 1], x, l[i - 1]], [x, l[i + 1], l[i + 1]]].some(([a, b, o]) => near(a, b) && o.ok)) more = x.ok = true; }); }
  const bare = (x) => x.name.replace(/점$/, "");
  return l.filter((x, i, a) => x.ok && a.findIndex((y) => y.ok && bare(y) === bare(x)) === i).map((x) => [x.name, x.id, x.at]);
}
// shutWall의 칸을 센다. named는 칸의 수(분모), wrong, via, told, vague는 위와 같다. 한 답변은 한 번만 센다.
// spots: 지점마다 { n, of, days, last }. n은 닫은 날 뒤에 그 지점을 있다고 한 답변, of는 닫은 날 뒤에 그 브랜드의 지점을 하나라도 말한 답변(n의 분모).
export function shutNews(answers, closed) {
  const by = Object.fromEntries(closed.map((c) => [c.id, c])), zero = () => ({ named: 0, wrong: 0, via: 0, told: 0, vague: 0 });
  const n = zero(), ais = {}, spots = Object.fromEntries(closed.map((c) => [c.id, { id: c.id, n: 0, of: 0, days: 0, last: null }]));
  for (const a of answers) {
    const [w] = shutWall([a], closed);
    if (!w) continue;
    const ai = (ais[a.ai] ??= { ai: a.ai, ...zero() });
    for (const t of [n, ai]) { t.named++; if (w.is !== "ok") t[w.is]++; }
    for (const c of closed) if (a.week > c.date && (a.closed.some((x) => by[x.id].brand === c.brand && a.week > by[x.id].date) || a.brands.some((b) => b.id === c.brand && b.gyms.length))) spots[c.id].of++;
    if (w.is === "wrong") for (const id of w.shut) {
      const s = spots[id];
      s.n++;
      if (!s.last || a.week > s.last.week) Object.assign(s, { days: Math.round((Date.parse(a.week) - Date.parse(by[id].date)) / 864e5), last: { week: a.week, q: a.q, ai: a.ai, quote: a.closed.find((x) => x.id === id).quote } });
    }
  }
  return { ...n, ais: Object.values(ais).sort((a, b) => b.wrong - a.wrong || b.named - a.named), spots: Object.values(spots).sort((a, b) => b.n - a.n) };
}

// GenRank.com 질문의 원래 주소
export const askUrl = (slug) => `https://www.genrank.com/ko-kr/q/${slug}`;
// 질문마다 우리 쪽 하나(/q/…/)에 쓸 값. 자료는 genrank.json 그대로 받는다.
// path 우리 주소에 쓸 이름, n 받은 답변(분모), from·to·weeks 기간, ais AI마다 받은 답변 수(이름순. 순위가 아니다)
// facts 읽은 말의 종류마다 { kind, n 그런 말을 한 답변, gyms 지점, list 말 하나씩 }. 종류의 차례는 KINDS. lead 리드 시설을 말한 답변 { n, places }
// shut 문 닫은 지점을 있다고 한 답변 { n, of }. 그 브랜드의 지점을 말한 답변이 없으면 null
const KINDS = ["day", "every", "learn", "room", "endure", "wash", "feel", "pass"];
export function askNews({ questions, answers, lead = [] }, closed) {
  return questions.map((q) => {
    const l = answers.filter((a) => a.q === q.slug), dates = [...new Set(l.map((a) => a.week))].sort(), wall = shutWall(l, closed), ropes = lead.filter((x) => x.q === q.slug);
    const facts = KINDS.flatMap((kind) => {
      const has = l.filter((a) => a.facts.some((f) => f.kind === kind)), list = has.flatMap((a) => a.facts.filter((f) => f.kind === kind).map((f) => ({ brand: f.brand, gym: f.gym, v: f.v, quote: f.quote, ai: a.ai, week: a.week })));
      return has.length ? [{ kind, n: has.length, gyms: [...new Set(list.map((f) => f.gym).filter(Boolean))], list }] : [];
    });
    return {
      slug: q.slug, text: q.text, path: q.text.replace(/[^가-힣A-Za-z0-9]+/g, "-").replace(/^-|-$/g, ""), href: askUrl(q.slug),
      n: l.length, from: dates[0] ?? null, to: dates.at(-1) ?? null, weeks: dates.length,
      ais: Object.entries(Object.groupBy(l, (a) => a.ai)).map(([ai, x]) => ({ ai, n: x.length })).sort((a, b) => a.ai.localeCompare(b.ai, "en")),
      facts, lead: ropes.length ? { n: new Set(ropes.map((x) => `${x.ai}|${x.week}`)).size, places: [...new Set(ropes.map((x) => x.id))] } : null,
      shut: wall.length ? { n: wall.filter((x) => x.is === "wrong").length, of: wall.length } : null,
    };
  });
}

// 리드벽이 있는 시설을 두고 한 말. 시설 이름이 나온 줄부터 다음 시설이 나오기 전까지를 그 시설 이야기로 읽는다.
export function readLead(text, places) {
  const lines = text.split(/\n+/).map((l) => [!/^\s*[-*•]?\s*(?:\*\*)?\s*(?:특징|시설|추천|장점|팁|위치|참고|운영|주소|편의|주요|이용|정보|요금)/.test(l) && /^(?:\S|\s*#)/.test(l), clean(l)]).filter(([, l]) => l), out = [];
  for (const p of places) {
    const re = new RegExp(p.text), other = (i) => { let h = i; while (h > 0 && !lines[h][0]) h--; return h !== i && places.some((o) => o !== p && new RegExp(o.text).test(lines[h][1])) && !re.test(lines[h][1]); }, // 다른 시설의 제목 아래에 이름만 나온 줄(위치를 설명하는 말)
      at = lines.flatMap(([, l], i) => (re.test(l) && !other(i) && !/^[^\w가-힣]*\[/.test(l) && !UNSURE.test(l) ? [i] : []));
    if (!at.length) continue;
    const block = at.flatMap((i) => { let z = i + 1; while (z < lines.length && z < i + 5 && !lines[z][0]) z++; return lines.slice(i, z).map(([, l]) => l); });
    const say = block.find((l) => /리드/.test(l) && l.length > 24 && !/\|/.test(l)) ?? block.find((l) => /리드/.test(l) && l.length > 14);
    const inside = block.flatMap((l) => l.split(/(?<=[.!?])\s+/)).filter((l) => !/실외|외벽|야외/.test(l)).join(" ");
    const high = inside.split(/(?<=[.!?])\s+/).filter((l) => places.filter((o) => new RegExp(o.text).test(l)).length < 2).join(" "); // 여러 시설을 한 문장에 묶어 말한 높이는 어느 시설 것인지 알 수 없어 읽지 않는다
    const stop = p.stop && block.join(" ").match(/(?:^|[\s,(])([가-힣]{2,6})역(?=[\s),]|$)/)?.[1]; // 내리는 역을 확인해 둔 시설만
    out.push({ id: p.id, m: [...new Set([...high.replace(/폭\s?\d+\s?m/g, "").replace(/(\d{1,2})\s?[~–-]\s?(?=\d{1,2}\s?m)/g, "$1m ").matchAll(/(\d{1,2})\s?m(?![a-z])/gi)].map((m) => Number(m[1])).filter((n) => n >= 8 && n <= 20))], alone: /오토\s?빌레이/.test(inside), h: block.join(" ").match(/[월화수목금토]\s?[~–-]\s?[금토일]\s?\d{1,2}:\d\d\s?[~–-]\s?\d{1,2}:\d\d/)?.[0].replace(/\s/g, "").replace(/[–-]/g, "~") ?? "", quote: say ? quote(say, say.search(/리드/)).replace(/^[^가-힣A-Za-z“"(]+/, "").replace(/^(?:특징|시설|장점|추천 이유)\s?:\s*/, "") : "", ...(stop && { stop }) });
  }
  return out;
}

// 리드 시설을 두고 AI가 한 말을 시설 안내의 값과 맞댄다. 잘 바뀌지 않는 실내벽 높이(meters)와 내리는 역(stop)만 보고, 안내에 그 값이 있는 시설만 센다.
// said 값을 말한 답변(분모), right 안내와 같은 답변, wrong 다른 답변, mixed 맞는 값과 틀린 값을 함께 말해 뺀 답변, ais 다르게 말한 AI들, last 다르게 말한 답변 하나(그 값이 인용에 보이는 것 가운데 최근)
export function leadNews(lead, places) {
  const row = (p, kind, truth, of) => {
    const l = lead.filter((x) => x.id === p.id).map((x) => ({ x, v: of(x) })).filter((y) => y.v.length), is = (y) => (!y.v.includes(truth) ? "wrong" : y.v.some((v) => v !== truth && (kind === "stop" || v > truth)) ? "mixed" : "right");
    const wrong = l.filter((y) => is(y) === "wrong").sort((a, b) => b.x.week.localeCompare(a.x.week)), n = (k) => l.filter((y) => is(y) === k).length;
    return l.length ? [{ id: p.id, kind, truth, said: l.length, right: n("right"), wrong: wrong.length, mixed: n("mixed"), values: [...new Set(wrong.flatMap((y) => y.v))], ais: [...new Set(wrong.map((y) => y.x.ai))], last: (wrong.find((y) => y.v.some((v) => y.x.quote.includes(kind === "stop" ? `${v}역` : `${v}m`))) ?? wrong[0])?.x ?? null }] : [];
  };
  return places.flatMap((p) => [...(p.meters ? row(p, "height", p.meters, (x) => x.m) : []), ...(p.stop ? row(p, "stop", p.stop, (x) => (x.stop ? [x.stop] : [])) : [])]);
}

// AI가 자주 틀리게 말하는 시간(wrongHours)의 분모. of 그 시설의 시간을 말한 답변, n 그 가운데 wrongHours라고 한 답변. 안내가 바뀌었을 수 있어 leadNews에는 넣지 않는다.
export const leadHours = (lead, places) => places.filter((p) => p.wrongHours).map((p) => { const all = lead.filter((x) => x.id === p.id && x.h), l = all.filter((x) => x.h === p.wrongHours); return { id: p.id, n: l.length, of: all.length, ais: new Set(l.map((x) => x.ai)).size, weeks: new Set(l.map((x) => x.week)).size }; });

// 화면에 적는 "AI 답변 n개"의 분모와 기간. genrank.json의 answers와 gyms.json의 gyms를 한 번 읽어 두고 물을 때마다 센다.
// span: { from, to, weeks, all } 첫 주, 끝 주, 주의 수, 답변 전체의 수
// named(gym) 그 지점을 이름으로 댄 답변. colors() 색 이름을 말한 답변. 모두 { n, of, ais, weeks }
// said(gym, kind, v) 그 지점을 두고 그런 말을 한 답변. 분모(of)는 그 지점을 말한 답변이고, 브랜드 전체를 두고 한 말을 함께 셌으면 그 브랜드를 말한 답변이다(brand: true).
//   v: 값이 있는 말(요일, 주기, 일일권, 난이도)은 화면에 적은 값이나 값의 목록. 없으면 모두 센다. 그런 말이 없으면 null
export function counter(answers, gyms) {
  const sole = Object.fromEntries(Object.entries(Object.groupBy(gyms, (g) => g.brand)).filter(([, l]) => l.length === 1).map(([b, [g]]) => [b, g.id])); // 서울 지점이 하나뿐이면 브랜드 이야기가 곧 지점 이야기다
  const dates = [...new Set(answers.map((a) => a.week))].sort(), size = (l) => ({ n: l.length, ais: new Set(l.map((a) => a.ai)).size, weeks: new Set(l.map((a) => a.week)).size });
  const names = (a, g) => a.brands.some((b) => b.gyms.includes(g.id) || sole[b.id] === g.id), at = (f) => f.gym ?? sole[f.brand] ?? null, wide = (f) => !at(f) || !!f.group;
  return {
    span: { from: dates[0], to: dates.at(-1), weeks: dates.length, all: answers.length },
    named: (g) => ({ ...size(answers.filter((a) => names(a, g))), of: answers.length }),
    colors: () => ({ ...size(answers.filter((a) => a.color)), of: answers.length }),
    said(g, kind, v) {
      const hit = (f) => f.kind === kind && (at(f) ? at(f) === g.id : f.brand === g.brand) && (v == null || [].concat(v).includes(f.v)), all = answers.flatMap((a) => a.facts.filter(hit).map((f) => ({ a, f }))), own = all.filter((x) => !wide(x.f));
      const use = kind === "day" ? all : kind === "pass" ? all.filter((x) => at(x.f)) : kind === "every" && !own.length ? all : own, l = [...new Set(use.map((x) => x.a))], brand = use.some((x) => wide(x.f));
      return l.length ? { ...size(l), of: answers.filter((a) => (brand ? a.brands.some((b) => b.id === g.brand) : names(a, g))).length, brand } : null;
    },
  };
}
