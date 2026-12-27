// 색 환산, 지하철 시간, 크루 추천. 브라우저와 테스트가 같이 씁니다.
export const mid = ([, a, b]) => (a + b) / 2;
export const gradeKey = (gym) => gym.grade || gym.brand;

// 다른 암장에서 같은 난이도 위치에 걸치는 색을 겹치는 폭이 큰 순서로 돌려준다.
// shift: 내 체감 보정. 양수면 비교표보다 어렵게 느꼈다는 뜻이라 더 쉬운 쪽에서 찾는다.
export function convert(grades, fromKey, colorName, toKey, shift = 0) {
  const base = grades.brands[fromKey]?.colors.find((c) => c[0] === colorName);
  const from = base && [base[0], base[1] + shift, base[2] + shift];
  const to = grades.brands[toKey]?.colors ?? [];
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
  if (since >= 0) return { n: turn ? since % turn : since, days: turn === 7 || (!turn && since < 7) ? [noon(last).getDay()] : null, mine: true };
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
// 추천 순서. 가는 시간 1분과 문제가 하루 묵은 것을 1:3으로 견준다. 요일을 모르면 확실한 곳이 앞서도록 주기의 뒤쪽으로 본다.
// 다녀온 뒤로 바뀐 것이 없으면 뒤로 보낸다. 작을수록 좋다.
// 세팅하는 날은 문제를 아직 붙이는 중이라, 순서에서는 하루 된 문제와 이틀 된 문제 사이로 본다. 요일을 모르면 99.
export const settingDay = (wall) => wall?.n === 0;
export const newsAge = (wall) => (!wall ? 99 : settingDay(wall) ? 1.5 : wall.n);
export const pickScore = ({ min, wall, every, since }) => (min ?? 30) + (wall ? Math.min(newsAge(wall), 10) * 3 : every ? every * 14 : 28) + (since && !since.n ? (since.about ? 10 : 20) : 0);

// 사진에서 읽은 색을 그 암장이 쓰는 색 이름 중 가까운 순서로 돌려준다(Lab 거리, 밝기는 조명을 타서 덜 본다).
const REF = { 흰색: [[238, 238, 234]], 노랑: [[242, 206, 40], [200, 165, 30]], 주황: [[236, 126, 34], [200, 100, 30]], 초록: [[40, 140, 72], [110, 185, 60], [20, 85, 45]], 파랑: [[44, 110, 212], [70, 150, 225], [30, 80, 160]], 남색: [[28, 48, 112], [35, 45, 80]], 빨강: [[206, 42, 42], [150, 25, 30]], 핑크: [[226, 84, 150], [240, 150, 190]], 보라: [[118, 64, 178], [80, 45, 120]], 회색: [[140, 143, 143], [95, 97, 98]], 갈색: [[116, 74, 42], [85, 55, 35]], 검정: [[26, 26, 28], [50, 50, 52]] };
function lab(rgb) {
  const [r, g, b] = rgb.map((v) => ((v /= 255) > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92));
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export function nearestColors(rgb, names) {
  const p = lab(rgb), d = (q) => Math.hypot((p[0] - q[0]) * 0.6, p[1] - q[1], p[2] - q[2]);
  return names.map((n) => [n, Math.min(...REF[n].map((r) => d(lab(r))))]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
}
