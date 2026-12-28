// 색 환산, 지하철 시간, 크루 추천. 브라우저와 테스트가 같이 씁니다.
export const mid = ([, a, b]) => (a + b) / 2;
export const gradeKey = (gym) => gym.grade || gym.brand;

// 다른 암장에서 같은 난이도 위치에 걸치는 색을 겹치는 폭이 큰 순서로 돌려준다.
// shift: 내 체감 보정. 양수면 비교표보다 어렵게 느꼈다는 뜻이라 더 쉬운 쪽에서 찾는다.
// 비교표와 후기(alt)의 말이 갈리는 브랜드는 둘 다 셈해 더 쉬운 색을 match로 주고, split에 양쪽의 답을 남긴다. 어려운 색부터 권하는 실수가 더 해롭다.
export function convert(grades, fromKey, colorName, toKey, shift = 0) {
  const from = grades.brands[fromKey], to = grades.brands[toKey], table = place(from?.colors, colorName, to?.colors, shift);
  // 비교표에 없고 후기에만 있는 색은 후기의 자리에서 출발한다
  if (!table && from?.alt && !from.colors.some((c) => c[0] === colorName)) { const r = place(from.alt.colors, colorName, to?.colors, shift); return r && { ...r, only: "review" }; }
  if (!table?.match || (!from.alt && !to.alt)) return table;
  const review = place((from.alt ?? from).colors, colorName, (to.alt ?? to).colors, shift);
  if (!review?.match || review.match === table.match) return table;
  const order = colorNames(to);
  return { ...(order.indexOf(review.match) > order.indexOf(table.match) ? review : table), split: { table: table.match, review: review.match } };
}
// 그 브랜드의 색 이름을 어려운 색부터. 비교표에 없고 후기에만 있는 색(서울숲 초록)도 든다.
// 색 카드에 먼저 보여 줄 상대: 자료가 갈리지 않고 색 이름이 달라지는 첫 브랜드. 없으면 첫 브랜드.
export const foil = (grades, from, color) => { const l = Object.keys(grades.brands).filter((k) => k !== from && grades.brands[k].colors.length); return l.find((k) => { const r = convert(grades, from, color, k); return r.match && r.match !== color && !r.split; }) ?? l[0]; };
export const colorNames = ({ colors, alt }) => { const l = alt?.colors.map((c) => c[0]) ?? []; return [...colors.map((c) => c[0]).filter((c) => !l.includes(c)), ...l]; };
// 측정한 주에서 며칠 지났는지. 새 주는 이레마다 나오므로 열흘째부터는 새 주를 받지 못한 것으로 본다.
export function dataAge(week, now = new Date()) {
  const days = week ? Math.max(0, Math.floor((now - Date.parse(`${week}T00:00+09:00`)) / 864e5)) : 0;
  return { days, late: days > 9 };
}
// 색의 자리 [색, 시작, 끝]. 비교표에 없으면 후기의 자리.
export const colorSpot = ({ colors, alt }, name) => [colors, alt?.colors ?? []].flat().find((c) => c[0] === name);
function place(fromColors, colorName, to = [], shift) {
  const base = fromColors?.find((c) => c[0] === colorName);
  const from = base && [base[0], base[1] + shift, base[2] + shift];
  if (!from || !to.length) return null;
  const hits = to
    .map((c, i) => ({ color: c[0], i, overlap: Math.min(from[2], c[2]) - Math.max(from[1], c[1]) + 1 }))
    .filter((h) => h.overlap > 0)
    .sort((x, y) => y.overlap - x.overlap || Math.abs(mid(to[x.i]) - mid(from)) - Math.abs(mid(to[y.i]) - mid(from)));
  if (!hits.length) {
    const easier = mid(from) > mid(to[to.length - 1]);
    return { match: null, beyond: easier ? "easy" : "hard", start: easier ? to[to.length - 1][0] : null };
  }
  const best = hits[0];
  return {
    match: best.color,
    also: hits.slice(1).filter((h) => h.overlap >= 2).map((h) => h.color),
    warmup: to[best.i + 1]?.[0] ?? null,
    project: to[best.i - 1]?.[0] ?? null,
  };
}

const STOP = 2, TRANSFER = 5;
export function buildGraph(lines) {
  const g = new Map();
  const link = (a, b, w) => {
    if (!g.has(a)) g.set(a, []);
    if (!g.has(b)) g.set(b, []);
    g.get(a).push([b, w]); g.get(b).push([a, w]);
  };
  const seen = new Map();
  for (const [line, stops] of Object.entries(lines)) {
    stops.forEach((s, i) => {
      const node = `${s}|${line}`;
      if (i) link(`${stops[i - 1]}|${line}`, node, STOP);
      if (!seen.has(s)) seen.set(s, new Set());
      seen.get(s).add(line);
    });
  }
  for (const [s, ls] of seen) {
    const arr = [...ls];
    arr.forEach((a, i) => arr.slice(i + 1).forEach((b) => link(`${s}|${a}`, `${s}|${b}`, a[0] === b[0] && /\d/.test(a[0]) ? 2 : TRANSFER)));
  }
  return { g, stations: seen };
}
export function minutesFrom(graph, station) {
  const out = new Map(), dist = new Map(), done = new Set();
  if (!graph.stations.has(station)) return out;
  for (const l of graph.stations.get(station)) dist.set(`${station}|${l}`, 0);
  while (true) {
    let u = null, d = Infinity;
    for (const [k, v] of dist) if (!done.has(k) && v < d) { u = k; d = v; }
    if (u === null) break;
    done.add(u);
    const s = u.split("|")[0];
    if (!out.has(s)) out.set(s, d);
    for (const [v, w] of graph.g.get(u) ?? []) if (d + w < (dist.get(v) ?? Infinity)) dist.set(v, d + w);
  }
  return out;
}

// 그 역에서 15분 안에 닿는 암장(id → 분). 없으면 가장 가까운 다섯 곳
export function nearby(graph, gyms, from, within = 15) {
  const t = minutesFrom(graph, from), l = gyms.map((g) => [g.id, t.get(g.station)]).filter(([, m]) => m != null).sort((a, b) => a[1] - b[1]), close = l.filter(([, m]) => m <= within);
  return new Map(close.length ? close : l.slice(0, 5));
}
export function recommend({ gyms, grades, graph, members }) {
  const times = members.map((m) => minutesFrom(graph, m.station));
  const ranked = [], unknown = [];
  for (const gym of gyms) {
    const minutes = times.map((t) => t.get(gym.station) ?? null);
    if (minutes.includes(null)) continue;
    const key = gradeKey(gym);
    const row = { gym, minutes, max: Math.max(...minutes), total: minutes.reduce((a, b) => a + b, 0) };
    if (!grades.brands[key].colors.length) { unknown.push(row); continue; }
    row.fits = members.map((m) => convert(grades, m.brand, m.color, key));
    // 몸풀기, 딱 맞는 색, 도전할 색이 모두 있어야 그 사람에게 충분하다.
    row.choices = row.fits.map((f) => (f?.match ? 1 + !!f.warmup + !!f.project : 0));
    row.short = members.filter((_, i) => row.choices[i] < 3).map((m) => m.name);
    row.score = row.max + row.total / members.length / 4 + row.choices.reduce((a, c) => a + (3 - c) * 12, 0);
    ranked.push(row);
  }
  const by = (k) => (a, b) => a[k] - b[k];
  return { ranked: ranked.sort(by("score")), unknown: unknown.sort(by("max")) };
}

export const norm = (s) => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, "");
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
const NICK = { 서울: "서울역", 구디: "구로디지털단지", 가디: "가산디지털단지", 고터: "고속터미널", 디엠씨: "디지털미디어시티", dmc: "디지털미디어시티", 동역사: "동대문역사문화공원" };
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
// 암장을 찾는 말을 읽는다. 줄여 쓴 이름("더클", "클팍"), 띄어쓰기, 앞뒤가 바뀐 말("강남 더클라임"), 영문 이름, 한글로 바꾸지 않고 친 말을 받는다.
// { hit(암장): 이름, 역, 주소에 맞는지, exact(암장): 이름에 맞는지, mine(암장): 말한 브랜드인지, at: 말에 든 역(가까운 곳을 찾는 데 쓴다), brand: 브랜드 이름이 들어 있는지 }
const CALLED = [["theclimb", /더\s*클(?:라(?:임|이밍))?|더\s*크라임|the\s*climb/gi], ["park", /클라이밍\s*파크|클라임\s*파크|클\s*팍|climbing\s*park/gi], ["seoulforest", /서울\s*숲(?!\s*역)(?:\s*클라이밍)?|seoul\s*forest/gi], ["peakers", /피커[스즈]?|peakers?/gi], ["son", /손상원(?:\s*클라이밍)?(?:\s*짐)?/gi], ["damjang", /(?:신촌\s*)?담장/gi]];
export function seek(typed, stations) {
  const raw = typed.trim(), flip = unkey(raw), read = (s) => { const brands = []; let rest = s; for (const [id, re] of CALLED) rest = rest.replace(re, () => { brands.push(id); return " "; }); return { brands, words: rest.split(/[\s,]+/).map((w) => norm(w)).filter((w) => w && !/^(?:점|지점|근처|암장|클라이밍장?|볼더링장?)$/.test(w)) }; };
  const a = read(raw), { brands, words } = flip && !a.brands.length ? read(flip) : a, place = words.join(""), st = stationOf(stations, place), at = place && stations.has(st) ? st : null;
  const named = (g, w) => norm(`${g.name} ${g.aka ?? ""}`).includes(w), bare = (w) => (w.length > 2 ? w.replace(/[역점동]$/, "") : w);
  const has = (g, w) => named(g, w) || norm(g.station ?? "").includes(w) || norm(g.addr ?? "").includes(w) || (/역$/.test(w) ? norm(g.station ?? "").includes(bare(w)) : bare(w) !== w && (named(g, bare(w)) || norm(g.station ?? "").includes(bare(w))));
  const mine = (g) => !brands.length || brands.includes(g.brand);
  if (raw.length > 1 && !norm(raw) && !brands.length && !words.length) return { empty: false, at: null, brand: false, mine: () => true, hit: () => false, exact: () => false }; // "ㅋㅋ"처럼 읽을 글자가 없는 말. 한 글자는 아직 치는 중일 수 있다
  return { empty: !raw, at, brand: brands.length > 0, mine, hit: (g) => mine(g) && words.every((w) => has(g, w)), exact: (g) => mine(g) && words.every((w) => named(g, w) || named(g, bare(w))) };
}
export const encodeCrew = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export function decodeCrew(s) {
  try {
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
    return Array.isArray(o.m) ? o : null;
  } catch { return null; }
}

// 브랜드 전체나 여러 지점을 묶어 한 말인지, 그 말이 이 지점까지 가리키는지
const wide = (f) => !f.gym || !!f.group;
const covers = (f, gym) => (f.gym ? f.gym === gym.id : f.brand === gym.brand);
// AI 답변에서 이 지점의 세팅 요일을 고른다. 지점을 콕 집은 말이 묶어 한 말보다 먼저고,
// 주마다 말이 다르면 가장 최근 주를 쓰되 예전 말도 older로 남긴다. whole: 묶어 한 말만 있음. answers: 같은 요일을 말한 답의 수(묶어 한 말도 센다)
export function setDays(facts, gym) {
  const all = facts.filter((f) => f.kind === "day" && covers(f, gym)), own = all.filter((f) => !wide(f)), use = own.length ? own : all;
  if (!use.length) return null;
  const latest = use.map((f) => f.week).sort().at(-1), now = use.filter((f) => f.week === latest);
  const days = [...new Set(now.map((f) => f.v))].sort(), same = use.filter((f) => days.includes(f.v));
  return { days, whole: !own.length, answers: weigh(all.filter((f) => days.includes(f.v))).n, said: same.find((f) => f.url) ?? now[0], older: use.filter((f) => !days.includes(f.v)) };
}
// 이번 주에 요일을 두고 한 말이 바로 앞에 요일을 말한 주와 달라졌거나(was) 처음 나온 것(was: null). 묶어 한 말은 브랜드마다 한 번만, 앞선 말은 묶어 한 말까지 견준다.
export function dayNews(facts, gyms, week) {
  const day = facts.filter((f) => f.kind === "day"), now = day.filter((f) => f.week === week);
  return [...Map.groupBy(now, (f) => (wide(f) ? f.brand : f.gym))].flatMap(([id, cur]) => {
    const gym = gyms.find((g) => g.id === id), old = day.filter((f) => f.week < week && (gym ? covers(f, gym) : f.brand === id && wide(f)));
    if (!old.length) return [{ id, now: cur[0], was: null }];
    const last = old.map((f) => f.week).sort().at(-1), before = old.filter((f) => f.week === last);
    return before.some((f) => cur.some((c) => c.v === f.v)) ? [] : [{ id, now: cur[0], was: before[0] }];
  });
}
// 이번 주에 처음 나온, 지점을 콕 집은 말. 앞선 주에 묶어서라도 같은 말을 했으면 처음이 아니다.
export const firstSaid = (facts, gyms, week) => [...Map.groupBy(facts.filter((f) => f.week === week && !wide(f)), (f) => `${f.gym}|${f.kind}|${f.v}`).values()].map((l) => l[0])
  .filter((f) => !facts.some((x) => x.week < week && x.kind === f.kind && x.v === f.v && covers(x, gyms.find((g) => g.id === f.gym))));
// 가장 최근 세팅일부터 며칠 지났는지. 세팅한 날이 0이다.
export const wallAge = (weekday, days) => (days?.length ? Math.min(...days.map((d) => (weekday - d + 7) % 7)) : null);
// 이 지점의 문제가 몇 주마다 바뀐다고 했는지. 지점을 콕 집은 말이 먼저고, 말이 갈리면 가장 많이 나온 쪽(같으면 최근)을 쓴다.
export function cycleOf(facts, gym) {
  const all = facts.filter((f) => f.kind === "every" && covers(f, gym)), own = all.filter((f) => !wide(f)), use = own.length ? own : all;
  if (!use.length) return null;
  const answers = (v) => new Set(use.filter((f) => f.v === v).map((f) => f.week + f.q + f.ai)).size, latest = [...use].sort((a, b) => b.week.localeCompare(a.week));
  const v = [...new Set(latest.map((f) => f.v))].sort((a, b) => answers(b) - answers(a))[0];
  return { v, whole: !own.length, n: answers(v), said: latest.find((f) => f.v === v) };
}
// 같은 말을 한 답의 수, AI 종류, 나온 주의 수. 한 번 나온 말과 여러 AI가 되풀이한 말을 구별한다.
export const weigh = (list) => ({ n: new Set(list.map((f) => f.week + f.q + f.ai)).size, ais: new Set(list.map((f) => f.ai)).size, weeks: new Set(list.map((f) => f.week)).size });

const noon = (d) => new Date(new Date(typeof d === "string" ? `${d}T12:00` : d).setHours(12, 0, 0, 0));
export const daysBetween = (a, b) => Math.round((noon(b) - noon(a)) / 864e5);
// 그날 가면 며칠 된 문제인지. last는 내가 적은 새 문제 날짜("2026-12-22")이고 AI가 말한 요일보다 먼저 쓴다.
// 일주일이 지나면, 매주(또는 every주마다) 바뀐다고 알려진 암장만 그만큼 뒤에 또 바뀌었다고 본다.
export function wallOn(when, days, last, every) {
  const since = last ? daysBetween(last, when) : -1, turn = days ? 7 : every ? every * 7 : 0;
  if (since >= 0) return { n: turn ? since % turn : since, days: turn === 7 ? [noon(last).getDay()] : null, mine: true };
  return days ? { n: wallAge(new Date(when).getDay(), days), days, mine: false } : null;
}
// 다녀온 뒤로 새 문제가 몇 번 나왔는지. 다녀온 날 나온 것은 세지 않는다. 날짜를 모르고 주기만 알면 about: true, 아무것도 모르면 null.
export function setsSince(visit, now, days, last, every) {
  const gone = daysBetween(visit, now), turn = days ? 7 : every ? every * 7 : 0;
  if (gone < 0) return null;
  let n = 0;
  if (last && (turn || last > visit)) { for (let d = daysBetween(last, now); d >= 0; d -= turn) { if (d < gone) n++; if (!turn) break; } return { n, gone, about: false }; }
  if (days) { for (let i = 0; i < gone; i++) if (days.includes(new Date(noon(now).getTime() - i * 864e5).getDay())) n++; return { n, gone, about: false }; }
  return turn ? { n: Math.floor(gone / turn), gone, about: true } : null;
}
// 줄을 세우는 규칙은 하나다. 새 문제 순과 추천 순 모두 차례가 먼저이고, 가까운 순은 거리만 본다.
// 차례: 0 언제 바뀌었는지 아는 곳, 1 그날 세팅하는 곳(벽을 못 쓸 수 있다), 2 언제 바뀌었는지 모르는 곳
export const settingDay = (wall) => wall?.n === 0;
export const turnOf = (wall) => (!wall ? 2 : settingDay(wall) ? 1 : 0);
export const byNews = (a, b) => turnOf(a) - turnOf(b) || (a && b ? a.n - b.n : 0);
// 추천 순. 같은 차례 안에서 가는 시간 1분과 문제가 하루 묵은 것을 1:3으로 견준다. 다녀온 뒤로 바뀐 것이 없으면 뒤로 보낸다. 작을수록 좋다.
export const pickScore = ({ min, wall, every, since }) => (min ?? 30) + (wall ? Math.min(wall.n, 10) * 3 : every ? every * 14 : 28) + (since && !since.n ? (since.about ? 10 : 20) : 0);
export const byPick = (a, b) => turnOf(a.wall) - turnOf(b.wall) || pickScore(a) - pickScore(b);
// 사람이 적은 날짜가 쓸 만한지: "" 괜찮음, "none" 비었거나 날짜가 아님, "late" max보다 뒤, "early" min보다 앞
export const dateSlip = (d, min, max) => (!/^\d{4}-\d\d-\d\d$/.test(d ?? "") || Number.isNaN(noon(d).getTime()) ? "none" : d > max ? "late" : d < min ? "early" : "");

// AI가 말한 요일이 맞았는지 남긴 답: [{ g: 암장, d: 새 문제가 나왔다고 한 날, v: 1 맞음 | -1 다름, days: 그때 AI가 말한 요일 }]
// 예전에는 암장마다 하나씩 날짜 없이 { 암장: { v, days } }로 남겼다. 그것은 d가 null인 답 하나로 읽는다.
export function readSaid(kept) {
  const l = Array.isArray(kept) ? kept : Object.entries(kept && typeof kept === "object" ? kept : {}).map(([g, c]) => ({ ...c, g, d: null }));
  return l.filter((c) => c && typeof c.g === "string" && (c.v === 1 || c.v === -1) && Array.isArray(c.days) && (c.d === null || /^\d{4}-\d\d-\d\d$/.test(c.d)));
}
const sameDays = (c, g) => c.g === g.id && !!g.days && String(c.days) === String(g.days);
// 그 요일을 두고 가장 나중 날에 남긴 답. AI의 말이 바뀌면 예전 답은 새 요일에 쓰지 않는다. d를 주면 그 날의 답만 본다.
export const saidOf = (list, g, d) => (d ? list.find((c) => c.g === g.id && c.d === d) : list.filter((c) => sameDays(c, g)).sort((a, b) => (b.d ?? "").localeCompare(a.d ?? ""))[0]) ?? null;
// 한 암장의 같은 날은 한 번만 남고, v가 0이면 지운다. 날짜 없는 예전 답은 언제 것인지 몰라, 같은 요일에 새로 답하면 그 답으로 바꾼다.
export function answerSaid(list, g, d, v) {
  const rest = list.filter((c) => !(c.g === g.id && c.d === d) && !(c.d === null && sameDays(c, g)));
  return v ? [...rest, { g: g.id, d, v, days: g.days }] : rest;
}
export const dayOf = (when) => { const d = noon(when); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
// when이나 그 앞에서 가장 가까운 세팅 날(step -1), 그 뒤로 가장 가까운 세팅 날(step 1)
export function turnDay(days, when, step = -1) {
  const d = noon(when); if (step > 0) d.setDate(d.getDate() + 1);
  while (!days.includes(d.getDay())) d.setDate(d.getDate() + step);
  return dayOf(d);
}
// 확인한 횟수 n, 맞은 횟수 ok, 다음에 확인할 곳 next { g, day }. 다르다고 한 요일은 다시 묻지 않는다. 다녀온 곳, 이른 날, 가까운 곳, 말한 답변이 많은 곳 순서.
export function scoreSaid(list, gyms, now, { been = () => false, far = () => 0 } = {}) {
  const mine = list.filter((c) => gyms.some((g) => g.id === c.g));
  const next = gyms.filter((g) => g.days?.length && g.plan?.answers && !(saidOf(list, g)?.v < 0)).map((g) => ({ g, day: turnDay(g.days, now, 1) }))
    .sort((a, b) => been(b.g) - been(a.g) || a.day.localeCompare(b.day) || far(a.g) - far(b.g) || b.g.plan.answers - a.g.plan.answers)[0] ?? null;
  return { n: mine.length, ok: mine.filter((c) => c.v > 0).length, next };
}

function lab(rgb) {
  const [r, g, b] = rgb.map((v) => ((v /= 255) > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92));
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
// 벽에서 한 문제만 켜기. 한 문제는 같은 색 홀드로만 오르고 난이도는 홀드에 붙은 테이프 색이라, 색 이름이 아니라 누른 홀드의 실제 색을 기준으로 삼는다.
// 밝기가 변하면 Lab의 a, b, L+16이 같은 비율로 변한다. 그래서 a와 b는 L+16으로 나누고 밝기는 로그로 바꿔, 어두운 곳에서도 색 사이의 거리가 그대로이게 한다.
export function tone(rgb) { const [l, a, b] = lab(rgb); return [50 * Math.log(l + 16), (a * 90) / (l + 16), (b * 90) / (l + 16)]; }
const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
// 색을 채널마다 64단계로 줄여, 그림에 나온 색만 한 번씩 셈해 둔다
const tones = new Float32Array(3 << 18), known = new Uint8Array(1 << 18), cell = (r, g, b) => ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
const toneAt = (c) => { if (!known[c]) { known[c] = 1; tones.set(tone([((c >> 12) << 2) + 2, (((c >> 6) & 63) << 2) + 2, ((c & 63) << 2) + 2]), c * 3); } return c * 3; }; // tones에서 이 색이 놓인 자리
// 그림에 넓게 깔린 색들 [r, g, b, 넓이(0~1)], 넓은 것부터. 벽은 조명과 초크 때문에 한 색이 아니라, 비슷한 색끼리 묶어 여러 개로 둔다. 큰 홀드의 색도 든다.
export function mainColors(data) {
  const t = tones, bins = new Map(), out = []; let n = 0;
  for (let i = 0; i < data.length; i += 52) {
    const c = toneAt(cell(data[i], data[i + 1], data[i + 2])), k = (Math.round(t[c] / 6) + 32) * 16384 + (Math.round(t[c + 1] / 6) + 64) * 128 + Math.round(t[c + 2] / 6) + 64, b = bins.get(k) ?? [0, 0, 0, 0];
    b[0]++; b[1] += data[i]; b[2] += data[i + 1]; b[3] += data[i + 2]; bins.set(k, b); n++;
  }
  for (const [m, r, g, b] of [...bins.values()].sort((a, b) => b[0] - a[0])) {
    const rgb = [r / m, g / m, b / m], p = tone(rgb), near = out.find((o) => gap(o.p, p) < 9);
    if (near) near.m += m; else out.push({ rgb, p, m });
  }
  return out.filter((o) => o.m > n * 0.006).slice(0, 40).map((o) => [...o.rgb, o.m / n]);
}
// 누른 홀드의 색 p에서 얼마나 먼가. 뚜렷한 색은 색상만 엄하게 보고, 그늘(밝기)과 초크(옅어짐)로 생긴 차이는 줄여 본다. 흰색, 회색, 검정은 밝기로 가른다. 영상에서 수십만 번 부르므로 제곱으로 돌려준다.
function ruler(p) {
  const s = Math.hypot(p[1], p[2]), k = Math.min(1, Math.max(0, (s - 12) / 16)), light = 0.8 - 0.45 * k, pale = 1 - 0.6 * k, x = s ? p[1] / s : 0, y = s ? p[2] / s : 0;
  return (l, a, b, q) => { const u = a - q[1], v = b - q[2]; const e = (l - q[0]) * light, f = (u * x + v * y) * pale, g = u * y - v * x; return e * e + f * f + g * g; };
}
// 켤 색을 가르는 함수를 만든다. 색 칸(cell)을 주면 켤지 답하고, 한 번 답한 칸은 기억한다. refs는 누른 홀드들의 색, others는 mainColors(이 중 누른 색과 아주 가까운 것은 같은 홀드의 그늘로 본다. 벽만큼 넓으면 더 엄하게), wide는 비슷한 색을 받아들이는 폭(1이 보통). 벽이나 다른 홀드의 색에 훨씬 가까우면 끈다.
// 폭들은 네 브랜드의 풀이 영상 화면 네 장에서 정하고 다른 네 장으로 확인했다.
export function picker(refs, others, wide = 1) {
  const seen = new Uint8Array(1 << 18), marks = refs.map((r) => { const p = tone(r); return { p, far: ruler(p) }; }); // seen: 0 아직, 1 끔, 2 켬
  const rest = others.map((o) => [...tone(o), o[3]]).filter((q) => marks.every(({ p, far }) => far(q[0], q[1], q[2], p) > (q[3] > 0.1 ? 9 : 16) ** 2));
  const ask = (c) => { const j = toneAt(c), l = tones[j], a = tones[j + 1], b = tones[j + 2]; return marks.some(({ p, far }) => { const d = far(l, a, b, p); return d < (24 * wide) ** 2 && rest.every((q) => far(l, a, b, q) > d * 0.49); }); };
  return (c) => (seen[c] ||= ask(c) ? 2 : 1) === 2;
}
// 카메라는 비추는 곳마다 노출을 바꾼다. 누를 때 가장 넓던 색(was)이 지금 얼마나 밝은지 보고 기준색도 그만큼 옮긴다. 그 색이 안 보이면 옮기지 않는다(null).
export function relight(first, was, now) {
  const a = was && tone(was), hit = a && now.find((c) => { const b = tone(c); return Math.hypot(a[1] - b[1], a[2] - b[2]) < 9; });
  return hit ? first.map((v, i) => Math.min(255, (v * hit[i]) / Math.max(1, was[i]))) : null;
}
// 고른 색만 남기고 나머지는 회색으로 가라앉힌다(data를 바로 고친다). 켜진 홀드 덩어리의 수와 켜진 넓이(area, 0~1)를 돌려준다.
// draw를 끄면 data는 두고 가르기만 한다. 잡음에 속지 않게 점이 아니라 4x4 칸의 평균색으로 가른다.
// out은 사람이 뺀 자리 { x, y }들이다. 그 자리가 든 덩어리는 끄고 cuts에 칸 번호로 돌려준다. keep은 칸마다 0 꺼짐, 2 켜짐, 3 사람이 뺌.
export function lightUp(data, w, h, on, out = [], draw = true) {
  const S = 4, cw = Math.ceil(w / S), ch = Math.ceil(h / S), avg = new Float32Array(cw * ch * 4), keep = new Uint8Array(cw * ch);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const c = ((y >> 2) * cw + (x >> 2)) * 4; avg[c] += data[i]; avg[c + 1] += data[i + 1]; avg[c + 2] += data[i + 2]; avg[c + 3]++; }
  for (let c = 0, i = 0; c < keep.length; c++, i += 4) { const n = avg[i + 3]; keep[c] = on(cell(avg[i] / n, avg[i + 1] / n, avg[i + 2] / n)) ? 1 : 0; }
  const least = Math.max(6, keep.length / 2500), stack = [], cuts = [], gone = new Set(out.map((p) => (p.y >> 2) * cw + (p.x >> 2))); let count = 0;
  for (let s = 0; s < keep.length; s++) if (keep[s] === 1) { // 이어진 칸을 한 덩어리로 묶고, 홀드로 보기에 작은 것은 끈다
    const blob = [s]; keep[s] = 2; stack.push(s);
    while (stack.length) { const c = stack.pop(), x = c % cw; for (const q of [x ? c - 1 : -1, x < cw - 1 ? c + 1 : -1, c - cw, c + cw]) if (keep[q] === 1) { keep[q] = 2; blob.push(q); stack.push(q); } }
    if (blob.length < least) for (const c of blob) keep[c] = 0;
    else if (gone.size && blob.some((c) => gone.has(c))) { for (const c of blob) keep[c] = 3; cuts.push(blob); } else count++;
  }
  const done = { count, area: keep.reduce((n, v) => n + !!v, 0) / keep.length, keep, cw, cuts };
  if (!draw) return done;
  const lit = (x, y) => (keep[Math.min(ch - 1, Math.max(0, y)) * cw + Math.min(cw - 1, Math.max(0, x))] === 2 ? 1 : 0);
  for (let y = 0, i = 0; y < h; y++) {
    const v = (y + 0.5) / S - 0.5, y0 = Math.floor(v), fy = v - y0;
    for (let x = 0; x < w; ) { // 둘레의 네 칸이 같은 네 점씩 한 번에. 칸 모서리가 각지지 않게 가장자리만 섞는다
      const x0 = Math.floor((x + 0.5) / S - 0.5), end = Math.min(w, (x0 + 1) * S + S / 2), p = lit(x0, y0), q = lit(x0 + 1, y0), r = lit(x0, y0 + 1), s = lit(x0 + 1, y0 + 1), sum = p + q + r + s;
      if (sum === 4) { i += (end - x) * 4; x = end; continue; }
      for (; x < end; x++, i += 4) {
        const g = 18 + (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) * 0.42;
        if (!sum) { data[i] = data[i + 1] = data[i + 2] = g; continue; }
        const fx = (x + 0.5) / S - 0.5 - x0, m = Math.min(1, ((p * (1 - fx) + q * fx) * (1 - fy) + (r * (1 - fx) + s * fx) * fy) * 1.6), dark = g * (1 - m);
        data[i] = data[i] * m + dark; data[i + 1] = data[i + 1] * m + dark; data[i + 2] = data[i + 2] * m + dark;
      }
    }
  }
  return done;
}
