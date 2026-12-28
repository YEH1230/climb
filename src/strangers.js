// AI 답변 속에서 새벽이 모르는 암장을 알아본다. AI 추천 확인 화면만 쓰므로, 모든 화면이 받는 names.js와 나눠 둔다.
import { clean } from "./answers.js";
import { CALLED, branch, norm, some, spell, stationOf } from "./names.js";
// 글에 나왔지만 새벽이 모르는 암장의 이름들. 말없이 빼지 않고 "모른다"고 알리는 데 쓴다. 이름이라고 할 만한 것만 고른다.
const NOT = /^(?:실내|스포츠|인공|자유|리드|서울|초보|볼더링?|성인|키즈|야외|실외|아이스|인도어|로프|주말|직장인|취미|신규|대형|프리미엄|전문|국내|한국|대한|톱로프|OO|이런|그런|처음|각|및|주|월|도심|톱로핑|스피드|강남|강북|강동|강서|홍대|종로|성수|신촌|잠실|연남|양재|신림|사당)$/, SHOP = /^(?:매|전문|장|단|할인|편의|음식|관|문제|시|초|강|약|거|각|지|요|분기|중요|차이|공통|체크|본|이|그|한|몇|유의|주의|참고|아쉬운|좋은)$/;
const KIND = "(?:클라이밍(?:\\s?(?:짐|센터|파크|클럽|스튜디오|스퀘어))?(?![장을를은이가의에도와과하인화])|클라임(?:[가-힣]{1,4})?|볼더(?!링|를|가|는|은|이|만|도|와|나|에)[가-힣]{2,4}|락짐|클라임웍스)(?:\\s[가-힣]{2,4}점)?", TAIL_WORD = /\s*(?:추천(?:해.*)?|좋아요?|좋대요?|어때요?|가봐요?|가자|갈래요?|근처|암장)$/;
// "○○점"이라고 쓴 말에서 지점이 아닌 것(장점, 전문점, 좋은점)과, 그 앞에 와도 암장 이름은 아닌 말
const THING = /^.$|^(?:큰|주요|최대|핵심|가장|유일한)?(?:장|단|강|약)$|(?:문제|차이|공통|유의|주의|참고|전문|할인|편의|음식|백화|의문|특이|개선|출발|시작|도착|분기|전환|판매|대리|직영|가맹|중요|체크|면세|커피|매력|기준|취약|착안|관심|합격|평균|체인|종료|개폐|OO|지|호|한|은|운|된|할|던|큰|른)$/;
const PLAIN = /^(?:추천|인기|대표|주요|신규|신상|최근|최신|특히|또는|혹은|그리고|역시|근처|인근|주변|바로|먼저|우선|가장|제일|지점|암장|매장|클라이밍장|볼더링장|초보자?|입문자?|중급자?|상급자?|서울|경기|인천|부산|대구|대전|광주|수도권|강남권|강북권|모든|이번|오늘|내일|주말|평일|요즘|후보|위치|이름|본점|정도|대형|소형|직영|난이도|세팅|주차|샤워실|예시|들어|해당|아래|브랜드|체인|계열|가운데|반면|대신|건물|지하|지상|기준|방문|이용|강습|운영|경우|실제|규모|통해|[0-9]+\S?|[가-힣]{1,3}(?:구|동|시|역)|.*(?:은|는|이|가|을|를|의|에|에서|에게|께|로|와|과|도|만|면|서|고|며|한|인|던|운|된|할|될|른|데|보다|처럼|까지|부터|나|중|쪽|등|및|다|요|죠|게|히|랑|점))$/;
const GENRE = /^(?:클라이밍(?:짐|센터|파크|클럽|스튜디오)?|볼더링(?:짐|센터)?|짐|센터|클럽|스튜디오)$/, STORE = /스타벅스|올리브영|이마트|홈플러스|롯데|신세계|현대|다이소|CGV|메가박스|백화점/i;
const SPOT = /([가-힣A-Za-z0-9]{1,12})점(?=[^가-힣]|$|(?:은|이|도|과|의|만|을|인|에|에서|에는|에도|엔|으로|이나|이랑|하고|까지|부터|보다|처럼|이고|이며|인데|이에요|이예요|입니다|이라|이라면|이요|이죠)(?![가-힣]))/g;
const NEXT = /^\s*(?:[,·/&+]|및|또는|[이]?랑|하고|과|와|은|는|의|\(|\s)*\s*$/, BESIDE = /^(?:보다|처럼|[과와]\s?(?:비교|달리|비슷|더불어|나란히|쌍벽)|에\s?(?:비해|이어))/;
// 줄마다 암장 이름이 나온 자리를 차례로 읽는다: { at, end, name(모르는 암장만), beside(견주려고 부른 이름) }
function scan(text, places) {
  const brands = some(CALLED.map((c) => c.name)), tail = new RegExp(`(${brands})(?:\\s?클라이밍)?(?:\\s?짐)?\\s*[(\\[]?\\s*$`), full = (g) => norm(`${g.name} ${g.aka ?? ""}`);
  const has = (brand, spot) => places.some((g) => norm(g.name).startsWith(norm(brand)) && branch(g).includes(spot)); let last = null, prev = null; // last: 앞에서 말한 아는 브랜드, prev: 바로 앞에 나온 이름
  return spell(text, places).split("\n").map(clean).map((line) => {
    const l = [...line.matchAll(new RegExp(brands, "g"))].map((m) => ({ at: m.index, end: m.index + m[0].length, brand: m[0] }));
    const bare = line.replace(new RegExp(`(?:${brands})(?:\\s?[가-힣]{2,4}점)?`, "g"), (m) => ",".repeat(m.length));
    // 업종이 이름에 든 암장: "볼더프렌즈", "비블럭클라이밍 송파점"
    for (const m of bare.matchAll(new RegExp(`(^|[^가-힣A-Za-z])([가-힣A-Za-z]{0,8}?)${KIND}`, "g"))) { const at = m.index + m[1].length, name = line.slice(at, m.index + m[0].length); if (!NOT.test(m[2]) && (m[2] || !/^.?클라이밍/.test(m[0]))) l.push({ at, end: at + name.length, name }); }
    for (const m of line.matchAll(SPOT)) l.push({ at: m.index, end: m.index + m[0].length, spot: m[1] });
    const out = []; if (/^(?:\d+[.)]|#+)\s/.test(line)) prev = null;
    for (const x of l.sort((a, b) => a.at - b.at || b.end - a.end)) {
      if (out.length && x.end <= out.at(-1).end) continue;
      let { at, end, name } = x, on = null;
      if (x.brand) { on = x.brand; if (BESIDE.test(line.slice(end))) { out.push({ at, end }); continue; } last = on; } // "더클라임과 더불어"는 견주려고 부른 이름이라 앞에서 말하던 암장이 그대로다
      else if (x.spot) {
        const glued = new RegExp(`^(${brands})(?=.)`).exec(x.spot)?.[1] ?? "", spot = x.spot.slice(glued.length), before = line.slice(0, at + glued.length), own = tail.exec(before), near = prev && prev.line === line && NEXT.test(line.slice(prev.end, at));
        if (own ? SHOP.test(spot) || (spot.length > 1 && !/호$/.test(spot) && THING.test(spot)) : THING.test(spot) && !(/^\d+호$/.test(spot) && /[가-힣A-Za-z]\s$/.test(before))) continue;
        const words = before.replace(/[)\]"'”’」(\[\s]+$/, "").split(/\s+/), pick = (w) => (w && /^[^가-힣A-Za-z0-9]*[가-힣A-Za-z0-9&]{2,}$/.test(w) && !PLAIN.test(w.replace(/^[^가-힣A-Za-z0-9]+/, "")) ? w.replace(/^[^가-힣A-Za-z0-9]+/, "") : "");
        const glue = /[)\]"'”’」(\[\s]$/.test(before), one = glue ? words.at(-1) : "", kind = GENRE.test(one), shop = kind ? pick(words.at(-2)) && `${pick(words.at(-2))} ${one}` : pick(one);
        if (own) { if (has(own[1], spot)) on = last = own[1]; else { name = `${own[1]} ${spot}점`; at = own.index; if (out.at(-1)?.at === at) out.pop(); } }
        else if (shop && STORE.test(shop)) continue;
        else if (spot.length > 4 && !has(last, spot)) name = `${spot}점`; // "락트리분당점"처럼 붙여 쓴 이름
        else if (shop) { name = `${shop} ${spot}점`; at = before.lastIndexOf(shop.split(" ")[0]); }
        else if (near && prev.shop && !(last && prev.shop === last && has(last, spot))) name = `${prev.shop} ${spot}점`;
        else if (last && has(last, spot)) on = last;
        else if (places.some((g) => branch(g).includes(spot))) continue; // 브랜드 없이 부른 아는 지점
        else name = `${spot}점`;
        prev = { line, end, shop: on ?? (own ? own[1] : shop || (near ? prev.shop : "")) };
      }
      if (x.brand) prev = { line, end, shop: on };
      if (name && places.some((g) => full(g).includes(norm(name)))) name = undefined;
      out.push({ at, end, name, beside: !!name && BESIDE.test(line.slice(end)) });
    }
    return { line, out };
  });
}
export function strangers(text, places, stations) {
  const t = spell(text, places), out = [], brands = some(CALLED.map((c) => c.name)), full = (g) => norm(`${g.name} ${g.aka ?? ""}`), known = (name) => places.some((g) => full(g).includes(norm(name)));
  const add = (s) => { const name = s.trim().replace(/([가-힣]{3})[은는과와을를]$/, "$1"); if (norm(name).length > 1 && !known(name) && !out.some((x) => x.includes(name) || name.includes(x))) out.push(name); };
  for (const { out: l } of scan(text, places)) for (const x of l) if (x.name) add(x.name);
  // 짧게 이름만 늘어놓은 글이면 아는 이름이 아닌 조각도 이름으로 본다: "더클 강남, 온더락"
  const bits = t.split(/[,\n·/]|이랑\s|랑\s|하고\s/).map((s) => s.trim().replace(TAIL_WORD, "").trim().replace(/점(?:은|이|도|과)$/, "점")).filter(Boolean);
  if (bits.length > 1 && !/^\s*(?:[-*•#|]|\d+[.)])/m.test(text) && bits.every((b) => b.length <= 16)) for (const b of bits) if (!new RegExp(brands).test(b) && b.split(/\s+/).length < 3 && !stations.has(stationOf(stations, b)) && !known(b)) add(b);
  return out.slice(0, 8);
}
// 모르는 암장을 두고 한 말을 뺀 글. 앞에 나온 아는 암장의 이야기로 읽히지 않게, 그 이름이 든 마디부터 다음에 아는 암장이 나올 때까지를 지운다.
export function ours(text, places) {
  let away = false;
  return scan(text, places).map(({ line, out }) => {
    let keep = "", from = away ? null : 0; // from: 아직 옮기지 않은 자리. null이면 모르는 암장의 이야기 안이다
    out.forEach((x, i) => {
      if (!x.name) { if (from === null) { from = x.at; if (keep) keep += ". "; } return; }
      if (from === null) return;
      const start = Math.max(from, out[i - 1]?.end ?? 0), part = line.slice(start, x.at), cut = [...part.matchAll(/[.!?;]\s|(?<![면은는게께에서])[,，]\s?|(?:고|며|지만|는데|은데|면서)\s/g)].at(-1);
      keep += line.slice(from, x.beside ? x.at : start + (cut ? cut.index + cut[0].length : 0)); from = x.beside ? x.end : null;
    });
    if (from !== null) keep += line.slice(from);
    if (out.length) away = from === null;
    return keep;
  }).join("\n");
}
