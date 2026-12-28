// 사람이 적은 암장과 역의 이름을 읽는 곳은 여기 하나다. 찾기, 비교, AI 추천 확인, 역 넣기가 모두 이 파일을 쓴다.
// 줄임말을 더하려면 CALLED에만 적는다: [브랜드, 자료에 적힌 이름, 사람들이 부르는 이름들]
export const CALLED = [
  ["theclimb", "더클라임", "더\\s?클라임|더\\s?클라이밍|더\\s?크라임|더\\s?클(?![가-힣])|더클(?=[가-힣]{2,4}(?:점|역|$|\\s))(?!래|라|로|린|릭)|the\\s?climb(?!ing)"],
  ["park", "클라이밍파크", "클라이밍\\s?파크|클라임\\s?파크|클\\s?팍|클파|climbing\\s?park"],
  ["seoulforest", "서울숲클라이밍", "서울\\s?숲\\s?클라이밍|seoul\\s?forest"],
  ["peakers", "피커스", "피커[스즈](?:\\s?클라이밍)?|피커(?![가-힣])|pea?e?kers?|피크스"],
  ["son", "손상원클라이밍짐", "손상원(?:\\s?클라이밍)?(?:\\s?짐)?|손짐(?![가-힣])"],
  ["damjang", "신촌담장", "신촌\\s?담장(?:\\s?클라이밍)?|담장\\s?클라이밍|담장(?![가-힣]{2})"],
].map(([id, name, said]) => ({ id, name, re: new RegExp(said, "gi"), full: new RegExp(name, "g") }));
export const norm = (s) => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, "");
export const branch = (g) => [/\s(\S+)점$/.exec(g.name)?.[1], g.aka?.replace(/점$/, "")], END = "(?=[^가-힣]|(?:이랑|랑|이나|하고|은|이|과|와|도|에)(?![가-힣])|$)";
export const some = (l) => [...new Set(l.filter(Boolean))].join("|") || "$^";
// 줄여 쓴 이름을 자료에 적힌 이름으로 푼다: "더클 강남 추천" → "더클라임 강남점 추천". places: 지금 있는 지점과 닫은 지점
// "서울숲"은 공원과 역의 이름이기도 해서, 그것만 적었거나 지점 이름이 붙었을 때만 암장으로 본다.
export function spell(s, places) {
  const forest = some(places.filter((g) => g.brand === "seoulforest").flatMap(branch)); let t = s;
  t = t.replace(/^\s*서울\s?숲\s*$/, "서울숲클라이밍").replace(new RegExp(`서울\\s?숲(?=\\s?(?:${forest})(?:점|${END}))`, "g"), "서울숲클라이밍").replace(new RegExp(`^\\s*((?:${forest})점?)\\s+서울\\s?숲\\s*$`), "$1 서울숲클라이밍");
  for (const { name, re } of CALLED) t = t.replace(re, (m) => (m.startsWith(name) ? m : name)); // 이미 바른 이름은 그대로 둔다
  return t.replace(new RegExp(`(${some(CALLED.map((c) => c.name))})(\\s*)(${some(places.flatMap(branch))})${END}`, "g"), "$1$2$3점");
}

// 한글로 바꾸지 않고 친 말을 두벌식 자판대로 되돌린다: "rkdska" → "강남". 영문 글자가 아니거나 한글이 되지 않으면 빈 글.
const KEYS = { r: "ㄱ", R: "ㄲ", s: "ㄴ", e: "ㄷ", E: "ㄸ", f: "ㄹ", a: "ㅁ", q: "ㅂ", Q: "ㅃ", t: "ㅅ", T: "ㅆ", d: "ㅇ", w: "ㅈ", W: "ㅉ", c: "ㅊ", z: "ㅋ", x: "ㅌ", v: "ㅍ", g: "ㅎ", k: "ㅏ", o: "ㅐ", i: "ㅑ", O: "ㅒ", j: "ㅓ", p: "ㅔ", u: "ㅕ", P: "ㅖ", h: "ㅗ", y: "ㅛ", n: "ㅜ", b: "ㅠ", m: "ㅡ", l: "ㅣ" };
const LEAD = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"], VOWEL = [..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"], TAIL = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
const PAIR = { ㅗㅏ: "ㅘ", ㅗㅐ: "ㅙ", ㅗㅣ: "ㅚ", ㅜㅓ: "ㅝ", ㅜㅔ: "ㅞ", ㅜㅣ: "ㅟ", ㅡㅣ: "ㅢ", ㄱㅅ: "ㄳ", ㄴㅈ: "ㄵ", ㄴㅎ: "ㄶ", ㄹㄱ: "ㄺ", ㄹㅁ: "ㄻ", ㄹㅂ: "ㄼ", ㄹㅅ: "ㄽ", ㄹㅌ: "ㄾ", ㄹㅍ: "ㄿ", ㄹㅎ: "ㅀ", ㅂㅅ: "ㅄ" };
export function unkey(s) {
  if (!/^[a-z\s0-9]+$/i.test(s)) return "";
  const j = [...s].map((c) => KEYS[c] ?? KEYS[c.toLowerCase()] ?? c), isV = (c) => VOWEL.includes(c); let out = "", i = 0;
  while (i < j.length) {
    if (!LEAD.includes(j[i])) { if (isV(j[i])) return ""; out += j[i++]; continue; }
    if (!isV(j[i + 1])) return "";
    const lead = j[i]; let v = j[i + 1], t = ""; i += 2;
    if (PAIR[v + j[i]] && isV(j[i])) v = PAIR[v + j[i++]];
    if (TAIL.includes(j[i]) && !isV(j[i + 1])) { t = j[i++]; if (PAIR[t + j[i]] && !isV(j[i + 1])) t = PAIR[t + j[i++]]; }
    out += String.fromCharCode(0xac00 + (LEAD.indexOf(lead) * 21 + VOWEL.indexOf(v)) * 28 + TAIL.indexOf(t));
  }
  return out;
}
// 사람이 적은 역 이름을 노선도의 이름으로. "홍대"처럼 앞부분만 적어도 하나로 정해지면 받는다. 모르는 이름은 적은 그대로 돌려준다.
const NICK = { 서울: "서울역", 구디: "구로디지털단지", 가디: "가산디지털단지", 고터: "고속터미널", 디엠씨: "디지털미디어시티", dmc: "디지털미디어시티", 동역사: "동대문역사문화공원", 서울대: "서울대입구", 설입: "서울대입구", 고대: "고려대", 건입: "건대입구", 홍입: "홍대입구" };
export function stationOf(stations, s) {
  const all = [...stations.keys()];
  for (const t of [s, unkey(s)]) {
    const v = t.replace(/\s/g, ""), cut = v.replace(/역$/, ""); if (!v) continue;
    for (const x of [NICK[cut.toLowerCase()], v, cut]) if (stations.has(x)) return x;
    const near = cut.length > 1 && !/구$/.test(cut) ? all.filter((x) => x.startsWith(cut)) : [];
    if (near.length === 1) return near[0];
  }
  return s.trim();
}
// 암장을 찾는 말을 읽는다. 줄여 쓴 이름, 띄어쓰기, 앞뒤가 바뀐 말("강남 더클라임"), 영문 이름, 한글로 바꾸지 않고 친 말을 받는다.
// { hit(암장): 이름, 역, 주소에 맞는지, exact(암장): 이름에 맞는지, mine(암장): 말한 브랜드인지, at: 말에 든 역(가까운 곳을 찾는 데 쓴다), brand: 브랜드 이름이 들어 있는지 }
export function seek(typed, stations, places) {
  const raw = typed.trim(), flip = unkey(raw), read = (s) => {
    const brands = []; let rest = spell(s, places); for (const c of CALLED) rest = rest.replace(c.full, () => { brands.push(c.id); return " "; });
    return { brands, words: rest.split(/[\s,]+/).map((w) => norm(w)).filter((w) => w && !/^(?:점|지점|근처|암장|클라이밍장?|볼더링장?|추천)$/.test(w)) };
  };
  const a = read(raw), { brands, words } = flip && !a.brands.length ? read(flip) : a, place = words.join(""), st = stationOf(stations, place), at = place && stations.has(st) ? st : null;
  const named = (g, w) => norm(`${g.name} ${g.aka ?? ""}`).includes(w), bare = (w) => (w.length > 2 ? w.replace(/[역점동]$/, "") : w);
  const has = (g, w) => named(g, w) || norm(g.station ?? "").includes(w) || norm(g.addr ?? "").includes(w) || (/역$/.test(w) ? norm(g.station ?? "").includes(bare(w)) : bare(w) !== w && (named(g, bare(w)) || norm(g.station ?? "").includes(bare(w))));
  const mine = (g) => !brands.length || brands.includes(g.brand);
  if (raw.length > 1 && !norm(raw) && !brands.length && !words.length) return { empty: false, at: null, brand: false, mine: () => true, hit: () => false, exact: () => false }; // "ㅋㅋ"처럼 읽을 글자가 없는 말. 한 글자는 아직 치는 중일 수 있다
  return { empty: !raw, at, brand: brands.length > 0, mine, hit: (g) => mine(g) && words.every((w) => has(g, w)), exact: (g) => mine(g) && words.every((w) => named(g, w) || named(g, bare(w))) };
}
