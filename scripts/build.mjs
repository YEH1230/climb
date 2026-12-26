// data/ 를 읽어 dist/ 에 정적 페이지를 만든다. 의존성 없음.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { convert, gradeKey, mid, setDays } from "../src/core.js";
const root = fileURLToPath(new URL("..", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(path.join(root, "data", f)));
const grades = J("grades.json"), G = J("gyms.json"), subway = J("subway.json");
const gpath = process.env.GENRANK_OUT || path.join(root, "data/genrank.json");
const gen = fs.existsSync(gpath) ? JSON.parse(fs.readFileSync(gpath)) : null;
const SITE = (process.env.SITE_URL || "").replace(/\/$/, "");
const dist = process.env.DIST || path.join(root, "dist");
fs.rmSync(dist, { recursive: true, force: true });

const GR = "https://www.genrank.com/ko-kr";
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ext = (href, text) => `<a href="${esc(href)}" rel="noopener" target="_blank">${text}</a>`;
const btn = (href, text, cls = "btn line") => ext(href, text).replace("<a ", `<a class="${cls}" `);
const tape = (c) => `<span class="tape" data-c="${c}">${c}</span>`;
const josa = (w, a, b) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? a : b);
const srcUrl = (g) => G.sources[g.src] || g.src;
const graded = Object.entries(grades.brands).filter(([, b]) => b.colors.length);
const week = (w) => { const [y, m, d] = w.split("-").map(Number); return `${y}년 ${m}월 ${d}일 측정`; };

// GenRank 답변을 화면에 쓸 모양으로 모은다
const qText = (slug) => gen.questions.find((q) => q.slug === slug)?.text ?? slug;
const qLink = (a) => ext(`${GR}/q/${a.q}`, `“${esc(qText(a.q))}”`);
const said = (a) => `${esc(a.ai)}, ${qLink(a)} <small>${week(a.week)}</small>`;
const weeks = gen ? new Set(gen.answers.map((a) => a.week)).size : 0;
const facts = gen?.answers.flatMap((a) => a.facts.map((f) => ({ ...f, week: a.week, q: a.q, ai: a.ai }))) ?? []; // 최신 주부터
const count = (list) => new Set(list.map((f) => f.week + f.q + f.ai)).size;
const closedHits = G.closed.map((c) => ({ ...c, hits: gen?.answers.filter((a) => a.week > c.date).flatMap((a) => a.closed.filter((x) => x.id === c.id && !x.aware).map((x) => ({ week: a.week, q: a.q, ai: a.ai, quote: x.quote }))) ?? [] }));
const closedAnswers = count(closedHits.flatMap((c) => c.hits));
const DAY = "일월화수목금토", dayText = (days) => days.map((d) => DAY[d]).join("·") + "요일";
const qHref = (a) => `${GR}/q/${a.q}`;
// 첫 화면과 크루 추천이 쓰는 지점별 세팅 요일
const plan = G.gyms.flatMap((g) => {
  const s = setDays(facts, g), feel = facts.filter((f) => f.kind === "feel" && f.gym === g.id);
  if (!s && g.setDay === undefined) return [];
  const notice = G.notice[g.brand] ?? (g.insta ? ["인스타그램 공지", `https://www.instagram.com/${g.insta}`] : ["세팅 공지 찾기", `https://search.naver.com/search.naver?query=${encodeURIComponent(`${g.name} 세팅 일정`)}`]);
  const base = { id: g.id, name: g.name, station: g.station, key: gradeKey(g), feel: feel.length ? { v: feel[0].v, n: count(feel), href: qHref(feel[0]) } : null };
  if (!s) return [{ ...base, days: [g.setDay], answers: 0, ai: "지점 안내", quote: `매주 ${DAY[g.setDay]}요일 세팅`, href: srcUrl(g), notice }];
  const o = s.older[0];
  return [{ ...base, days: s.days, answers: s.answers, whole: s.whole, ai: s.said.ai, quote: s.said.quote, q: qText(s.said.q), href: qHref(s.said), week: week(s.said.week), older: o ? `${week(o.week).replace(" 측정", "")} 답은 ${DAY[o.v]}요일이라고 했습니다. 가기 전에 공지를 확인하세요.` : "", notice: s.said.url ? ["AI가 읽은 공지 원문", s.said.url] : notice }];
});
const setAsked = gen?.answers.filter((a) => /세팅/.test(qText(a.q))) ?? [], setAnswered = setAsked.filter((a) => a.facts.some((f) => f.kind === "day"));
const byAi = [...Map.groupBy(setAnswered, (a) => a.ai)].map(([ai, l]) => `${ai} ${l.length}편`), mute = [...new Set(setAsked.filter((a) => a.week === gen.week).map((a) => a.ai))].filter((ai) => !setAnswered.some((a) => a.ai === ai));
const speakers = `${byAi.join(", ")}입니다.${mute.length ? ` ${mute.join(", ")}의 답에는 요일이 없었습니다.` : ""}`;
// 암장을 고르는 이유: 지점마다 그렇게 말한 답의 수와 대표 인용. 그 지점 이름이 든 인용을 먼저 고른다.
const WANTS = [
  { key: "learn", slug: "초보", label: "처음 배우기", title: "처음 배우기 좋다고 한 서울 암장", ask: "초보 강습" },
  { key: "fresh", label: "새 벽", ask: "이틀 안 세팅" },
  { key: "room", slug: "넓은곳", label: "넓은 곳", title: "넓고 쾌적하다고 한 서울 암장", ask: "공간, 규모" },
  { key: "endure", slug: "지구력", label: "지구력·보드", title: "지구력벽·리드·보드가 있다고 한 서울 암장", ask: "리드벽도 포함" },
  { key: "wash", slug: "샤워", label: "씻고 쉬기", title: "샤워실·세족실·스트레칭존이 있다고 한 서울 암장", ask: "샤워실, 세족실" },
];
const won = (n) => `${n.toLocaleString("ko")}원`;
const why = Object.fromEntries(G.gyms.map((g) => {
  const own = facts.filter((f) => f.gym === g.id), short = g.name.match(/\s(\S+)점$/)?.[1] ?? g.name;
  return [g.id, Object.fromEntries(WANTS.flatMap(({ key }) => {
    const l = own.filter((f) => f.kind === key);
    if (!l.length) return [];
    const f = l.find((x) => x.quote.includes(short) && !x.quote.startsWith("…")) ?? l.find((x) => x.quote.includes(short)) ?? l[0];
    return [[key, { n: count(l), quote: f.quote, ai: f.ai, q: qText(f.q), href: qHref(f), week: week(f.week) }]];
  }))];
}));
const passOf = (g) => { const v = [...new Set(facts.filter((f) => f.kind === "pass" && f.gym === g.id).map((f) => f.v))].sort((a, b) => a - b); return v.length ? v.map(won).join(", ") : ""; };
const age = gen ? Math.floor((Date.now() - Date.parse(`${gen.week}T00:00+09:00`)) / 864e5) : 0;

const NAV = [ // 휴대폰에서는 화면 아래에 붙는다
  ["", "오늘", "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", /^(index|day)/],
  ["find/", "암장 찾기", "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 21 21", /^(find|gym)/],
  ["color/", "색 맞추기", "M4 5h7v5H4zM13 8h7v5h-7zM4 13h7v6H4zM13 16h7v4h-7z", /^color/],
  ["photo/", "벽 찍기", "M3 8h4l2-3h6l2 3h4v11H3zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7", /^photo/],
  ["crew/", "크루", "M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M3 20c0-8 12-8 12 0M16 6a3 3 0 0 1 0 5.5M17 14c3 .5 4 3 4 6", /^crew/],
];
const urls = [];
function page(file, { title, desc, body, data, script }) {
  const depth = file.split("/").length - 1, up = "../".repeat(depth) || "./";
  const url = SITE && `${SITE}/${file.replace(/index\.html$/, "")}`;
  urls.push(url);
  const pic = `${file.replace(/\/?index\.html$/, "").replaceAll("/", "-") || "home"}.png`, og = fs.existsSync(path.join(root, "src/og", pic)) ? `og/${encodeURIComponent(pic)}` : "og.png";
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">${SITE ? `<meta property="og:image" content="${SITE}/${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta property="og:url" content="${url}"><link rel="canonical" href="${url}">` : ""}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='%23cf2e2b' d='M0 0h16v5H0z'/%3E%3Cpath fill='%232c6fd6' d='M0 5h16v6H0z'/%3E%3Cpath fill='%2323803f' d='M0 11h16v5H0z'/%3E%3C/svg%3E"><link rel="stylesheet" href="${up}style.css"></head><body>
<header><a class="logo" href="${up}">새벽</a><nav aria-label="메뉴">${NAV.map(([to, text, icon, hit]) => `<a href="${up}${to}"${hit.test(file) ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg>${text}</a>`).join("")}</nav></header>
<main>${body}</main>
<footer><p class="acts"><a class="btn line small" href="${up}gyms/">암장 ${G.gyms.length}곳 모두 보기</a><a class="btn line small" href="${up}ai/">AI 추천 답 검문하기</a></p><p>난이도: ${ext(grades.source.url, "클라이머들이 함께 채운 비교표")}, ${grades.source.checked} 확인. 암장의 공식 환산이 아니라 대략입니다.</p>
<p>출처: ${ext(GR + "/c/services-fitness-climbing", "GenRank.com")}${gen ? ` 실내 클라이밍, ${week(gen.week)}${age > 9 ? `. 새 주를 아직 받지 못해 ${age}일 전 자료입니다` : ""}` : ""}</p></footer>
${data ? `<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>` : ""}${script ? `<script type="module" src="${up}${script}"></script>` : ""}</body></html>`;
  const out = path.join(dist, file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}

// 벽: 같은 높이 = 같은 난이도
const ROWS = 32;
const wall = (up) => `<div class="wall" style="--rows:${ROWS}"><div class="axis">${grades.axis.map(([v, r]) => `<i style="--r:${r}">${v}</i>`).join("")}</div>${graded.map(([k, b]) =>
  `<div class="col" data-b="${k}"><b>${b.name.replace("클라이밍파크 종로점", "클팍 종로").replace("서울숲클라이밍", "서울숲").replace("클라이밍파크", "클팍")}</b><div class="strip">${b.colors.map(([c, a, z]) =>
    `<a href="${up}color/${k}-${encodeURIComponent(c)}/" class="hold${z === a ? " thin" : ""}" data-c="${c}" data-b="${k}" style="--a:${a};--n:${z - a + 1}"><span>${c}</span></a>`).join("")}</div></div>`).join("")}<div class="band" hidden></div></div>`;
const climber = `<svg class="climber" viewBox="0 0 40 60" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 22 8 13 9 3M22 22l10-6 1-11M20 22v16M20 38l-10 4 1 13M20 38l9 5-2 14"/></g><circle cx="21" cy="13" r="6" fill="currentColor"/><path d="M14 33h12v6H14z" fill="var(--c,#fff)"/></svg>`;
const convRows = (k, c) => graded.filter(([t]) => t !== k).map(([t, b]) => {
  const r = convert(grades, k, c, t);
  const main = r.match ? `${tape(r.match)}${r.also.map((x) => `<small>또는</small>${tape(x)}`).join("")}`
    : r.beyond === "hard" ? `<span>가장 어려운 색보다 위입니다</span>` : `<span>가장 쉬운 ${tape(r.start)}부터</span>`;
  return `<tr><th scope="row">${b.name}</th><td>${main}</td><td>${r.warmup ? tape(r.warmup) : "–"}</td><td>${r.project ? tape(r.project) : "–"}</td></tr>`;
}).join("");
const convTable = (k, c) => `<table class="conv"><thead><tr><th></th><th>첫 시도</th><th>몸풀기</th><th>도전</th></tr></thead><tbody>${convRows(k, c)}</tbody></table>`;
const noData = Object.values(grades.brands).filter((b) => !b.colors.length).map((b) => `<li><b>${b.name}</b> 색 순서 자료가 아직 부족합니다. ${ext(b.hintUrl, b.hint)}</li>`).join("");

const colorPick = (id) => `<select id="${id}">${graded.map(([k, b]) => `<optgroup label="${b.name}">${[...b.colors].reverse().map(([c]) => `<option value="${k}:${c}"${k === "theclimb" && c === "파랑" ? " selected" : ""}>${b.name} ${c}</option>`).join("")}</optgroup>`).join("")}</select>`;
const homeData = { grades };
const meForm = `<form id="me" class="panel"><label>평소 푸는 색${colorPick("mine")}</label><label class="side">출발역<input id="from" list="st" autocomplete="off" placeholder="예: 강남 (비워도 됩니다)"></label><datalist id="st"></datalist><p id="from-err" role="alert"></p></form>`;
const dayPages = [1, 2, 3, 4, 5, 6, 0].map((d) => [d, plan.filter((g) => g.days.includes(d))]).filter(([, l]) => l.length);
// 같은 암장을 두고 주마다 요일이 달라졌거나, 이번 주에 처음 요일이 나온 곳
const news = [...Map.groupBy(facts.filter((f) => f.kind === "day"), (f) => f.gym ?? f.brand)].flatMap(([id, l]) => {
  const who = G.gyms.find((g) => g.id === id)?.name ?? grades.brands[id].name, cur = l.filter((f) => f.week === gen.week), old = l.filter((f) => f.week < gen.week);
  if (!cur.length) return [];
  const was = old.find((f) => !cur.some((c) => c.v === f.v));
  return was ? [`<li><b>${who}</b> ${DAY[was.v]}요일에서 ${DAY[cur[0].v]}요일로 말이 바뀌었습니다.<br><small>예전: ${said(was)}<br>이번 주: ${said(cur[0])}</small></li>`] : old.length ? [] : [`<li><b>${who}</b> ${DAY[cur[0].v]}요일이라는 말이 처음 나왔습니다.<br><small>${said(cur[0])}</small></li>`];
});
const lane = (g) => `<li><b><a href="{up}gym/${g.id}/">${g.name}</a></b> 매주 ${dayText(g.days)}${g.whole ? " (브랜드 전체를 두고 한 말)" : ""}<br><q>${esc(g.quote)}</q> ${esc(g.ai)}, ${ext(g.href, g.q ? `“${esc(g.q)}”` : "안내 보기")} <small>${g.week ?? ""}</small></li>`;
page("index.html", {
  title: "새벽: 오늘 벽이 새것인 서울 클라이밍장", desc: "오늘 가면 어느 암장 벽이 가장 새것일까요? AI 답변에서 세팅 요일을 모아 새 문제가 나온 암장과 내가 처음 붙을 색을 알려 줍니다.",
  body: `<h1>오늘 가면 어디 벽이 새것일까</h1><p class="lead">새 문제가 나온 지 얼마 안 된 서울 암장부터 보여 줍니다.</p>
${meForm}
<div class="split"><div id="board"><ul class="plain">${plan.map(lane).join("").replaceAll("{up}", "./")}</ul></div><section id="pick"></section></div>
<h2>다른 이유로 고르기</h2><ul class="links">${WANTS.filter((w) => w.slug).map((w) => `<li><a href="./find/${w.slug}/"><b>${w.label}</b><span>${w.ask}</span></a></li>`).join("")}</ul>
${gen ? `<h2>이번 주 AI의 말이 달라진 곳</h2>${news.length ? `<ul class="plain">${news.join("")}</ul>` : `<p>지난주와 같습니다. <small>${week(gen.week)}</small></p>`}<p class="note">GenRank.com이 일요일마다 새로 물어봅니다. 다음 주에 다시 보세요.</p>
<h2>요일을 말한 답은 드뭅니다</h2><p>“문제 세팅 자주 바꾸는 볼더링장”을 물은 답 ${setAsked.length}편 가운데 ${setAnswered.length}편만 요일까지 말했습니다. ${speakers} <small>${ext(qHref(setAsked[0]), "GenRank.com")} ${weeks}주치, ${week(gen.week)}까지</small></p>` : `<p class="note">GenRank.com 답변을 아직 받지 못해 지점 안내로 확인한 곳만 보여 줍니다.</p>`}
<h2>요일로 보기</h2><p class="acts">${dayPages.map(([d, l]) => `<a class="btn line" href="./day/${DAY[d]}/">${DAY[d]}요일 ${l.length}곳</a>`).join("")}</p>
<p class="note">목록에 없는 암장은 <a href="./gyms/">암장 목록</a>에서 골라 마지막 세팅일을 적어 두면 며칠째인지 세어 줍니다.</p>`, data: { grades, plan, subway }, script: "home.js" });

// 찾기: 조건을 골라 겹쳐 보는 화면. 조건마다 따로 열리는 주소가 있다.
const findData = (picked) => ({ grades, wants: WANTS.map(({ key, label }) => ({ key, label })), picked, subway, gyms: G.gyms.map((g) => { const p = plan.find((x) => x.id === g.id); return { id: g.id, name: g.name, station: g.station, key: gradeKey(g), why: why[g.id], pass: passOf(g), days: p?.days, src: p && { href: p.href, by: p.answers ? `${p.ai}의 말` : p.ai, week: p.week ?? "" } }; }) });
const wantBar = (up, on) => `<div id="wants" class="wants" role="group" aria-label="조건">${WANTS.map((w) => `<a href="${w.slug ? `${up}find/${w.slug}/` : up}" role="button" data-k="${w.key}"${w.key === on ? ' class="on"' : ""}><b>${w.label}</b><small>${w.ask}</small></a>`).join("")}</div>`;
const reason = (f) => `<q>${esc(f.quote)}</q><small>${esc(f.ai)}, ${ext(f.href, `“${esc(f.q)}”`)} ${f.week}</small>`;
const place = (g, up, keys) => `<li class="place"><h3><a href="${up}gym/${g.id}/">${g.name}</a></h3><p class="meta">${g.station}역${passOf(g) ? ` · 일일권 ${passOf(g)}` : ""}</p><ul class="why">${keys.map((k) => `<li><b>${WANTS.find((w) => w.key === k).label}, 답 ${why[g.id][k].n}편</b>${reason(why[g.id][k])}</li>`).join("")}</ul></li>`;
const having = (k) => G.gyms.filter((g) => why[g.id][k]).sort((a, b) => why[b.id][k].n - why[a.id][k].n);
page("find/index.html", { title: "나한테 맞는 서울 클라이밍장 찾기 | 새벽", desc: "처음 배우기, 넓은 곳, 지구력벽, 샤워실. 원하는 조건을 고르면 AI 답변이 그렇게 말한 서울 암장을 근거와 함께 보여 줍니다.",
  body: `<h1>어떤 암장을 찾으세요?</h1><p class="lead">여러 개를 골라도 됩니다. AI가 실제로 한 말을 근거로 보여 줍니다.</p>${wantBar("../")}${meForm}<section id="found" aria-live="polite"><ul class="rows">${G.gyms.map((g) => place(g, "../", Object.keys(why[g.id]))).join("")}</ul></section>`, data: findData([]), script: "find.js" });
for (const w of WANTS.filter((x) => x.slug)) { const l = having(w.key); if (l.length) page(`find/${w.slug}/index.html`, { title: `${w.title} ${l.length}곳 | 새벽`, desc: `${l.slice(0, 4).map((g) => g.name).join(", ")} 등. 최근 ${weeks}주 AI 답변이 한 말과 출처를 함께 봅니다.`,
  body: `<h1>${w.title}</h1><p class="lead">조건을 더 골라 겹쳐 볼 수 있습니다.</p>${wantBar("../../", w.key)}${meForm}<section id="found" aria-live="polite"><ul class="rows">${l.map((g) => place(g, "../../", [w.key])).join("")}</ul></section>`, data: findData([w.key]), script: "find.js" }); }

for (const [d, l] of dayPages) page(`day/${DAY[d]}/index.html`, { title: `${DAY[d]}요일에 새 문제가 나오는 서울 암장 ${l.length}곳 | 새벽`, desc: `${l.map((g) => g.name).join(", ")}. AI 답변이 말한 ${DAY[d]}요일 세팅과 그 근거를 모았습니다.`,
  body: `<h1>${DAY[d]}요일에 새 문제가 나오는 암장</h1><p class="lead">AI 답변이 말한 요일입니다. 가기 전에 암장 공지를 확인하세요.</p><ul class="plain">${l.map(lane).join("").replaceAll("{up}", "../../")}</ul><p class="next"><a class="btn" href="../../">오늘 갈 곳 보기</a></p>` });

page("color/index.html", {
  title: "더클라임 파랑은 서울숲에서 무슨 색? 암장 색 맞추기 | 새벽", desc: "서울 클라이밍장의 난이도 색을 같은 높이에 맞춰 보여 줍니다. 평소 푸는 색을 누르면 다른 암장에서 처음 붙을 색이 나옵니다.",
  body: `<h1>처음 가는 암장, 무슨 색부터 풀까</h1><p class="lead">아래 색 가운데 평소 푸는 것을 누르세요. 같은 높이면 비슷한 난이도입니다.</p>${wall("../").replace(/<\/div>$/, `${climber}</div>`)}
<section aria-live="polite" id="result"><h2>${tape("파랑")} 더클라임 파랑을 푼다면</h2>${convTable("theclimb", "파랑")}</section>
<section><h2>다녀온 뒤에 맞추기</h2><p>비교표와 내 체감은 다릅니다. 느낌을 남기면 이 휴대폰에서만 내 기준으로 옮겨 줍니다.</p><form id="felt" class="panel"><label>다녀온 암장<select id="felt-gym"></select></label><p id="felt-now" aria-live="polite"></p><div class="three"><button type="button" class="btn line" data-s="1">더 어려웠다</button><button type="button" class="btn line" data-s="0">표가 맞았다</button><button type="button" class="btn line" data-s="-1">더 쉬웠다</button></div></form></section>
<ul class="plain">${noData}</ul>`, data: homeData, script: "color.js" });

page("photo/index.html", { title: "벽 찍어 보기: 이 색, 내가 풀 수 있을까 | 새벽", desc: "암장 벽을 찍고 문제 색을 누르면 평소 푸는 암장의 무슨 색과 비슷한지 알려 줍니다.",
  body: `<h1>이 색, 내가 풀 수 있을까</h1><p class="lead">벽을 찍고 문제의 색 테이프를 누르세요. 사진은 이 휴대폰을 떠나지 않습니다.</p>
<form id="pf" class="panel"><label>지금 있는 암장<select id="here">${graded.map(([k, b]) => `<option value="${k}"${k === "seoulforest" ? " selected" : ""}>${b.name}</option>`).join("")}</select></label><label>평소 푸는 색${colorPick("mine")}</label><label class="btn shot">벽 찍기<input type="file" id="file" accept="image/*" capture="environment"></label></form>
<div id="stage"><canvas id="cv"></canvas><i id="dot" hidden></i></div><section id="verdict" aria-live="polite"><p>위는 연습용 벽입니다. 홀드를 눌러 보세요.</p></section><div id="palette"></div>`, data: homeData, script: "photo.js" });

for (const [k, b] of graded) for (const col of b.colors) {
  const c = col[0], v = grades.axis.reduce((x, y) => Math.abs(y[1] - mid(col)) < Math.abs(x[1] - mid(col)) ? y : x)[0];
  page(`color/${k}-${c}/index.html`, { title: `${b.name} ${c}${josa(c, "은", "는")} 다른 암장에서 무슨 색?`, desc: `${b.name} ${c}(대략 ${v})을 푸는 사람이 서울숲, 피커스, 클라이밍파크 등에서 처음 붙어 볼 색입니다.`,
    body: `<h1>${b.name} ${tape(c)}</h1><p class="lead">비교표에서 대략 ${v} 근처입니다.</p>${convTable(k, c)}${b.caveat ? `<p class="note">${b.caveat}</p>` : ""}<p class="next"><a class="btn" href="../../crew/">크루가 같이 풀 암장 찾기</a></p>` });
}

page("crew/index.html", { title: "크루가 같이 풀 암장 찾기 | 새벽", desc: "출발역과 푸는 색이 제각각인 크루가 모두 풀 문제가 있는 서울 암장을 찾습니다.",
  body: `<h1>실력이 달라도 같이 풀 암장</h1><p class="lead">각자 출발역과 평소 푸는 색을 넣으세요. 모두에게 풀 색이 있고, 덜 멀고, 벽이 새것인 암장부터 보여 줍니다.</p>
<form id="add" class="panel"><label>이름<input name="name" maxlength="12" required autocomplete="off"></label><label>출발역<input name="station" list="st" required autocomplete="off" placeholder="예: 강남"></label><label>자주 가는 암장<select name="brand">${graded.map(([k, b]) => `<option value="${k}">${b.name}</option>`).join("")}</select></label><fieldset><legend>평소 푸는 색</legend><div id="colors"></div></fieldset><button class="btn full">크루에 넣기</button><p id="err" role="alert"></p></form>
<datalist id="st"></datalist><ul id="members" class="plain"></ul><label class="when">가는 날<input type="date" id="date"></label><p id="ai-err" class="note" hidden>AI가 말한 세팅 주기를 불러오지 못했습니다. 추천은 그대로 쓸 수 있습니다. <button type="button" class="btn line small">다시 부르기</button></p><section id="out" aria-live="polite"><p class="note">두 명부터 결과가 나옵니다.</p></section><noscript><p>이 기능은 자바스크립트가 필요합니다.</p></noscript>`,
  data: { grades, gyms: G.gyms, subway }, script: "crew.js" });

const byBrand = Object.entries(grades.brands).filter(([k]) => k !== "parkjongno");
page("gyms/index.html", { title: `서울 클라이밍장 ${G.gyms.length}곳 | 새벽`, desc: "더클라임, 서울숲클라이밍, 피커스, 클라이밍파크, 손상원, 신촌담장의 서울 지점과 가까운 역.",
  body: `<h1>암장 ${G.gyms.length}곳</h1><p class="lead">${gen ? `이름표는 최근 ${weeks}주 AI 답변에 그런 말이 있었다는 뜻입니다.` : "GenRank.com 답변을 아직 받지 못했습니다."}</p><p class="acts"><a class="btn" href="../find/">조건으로 찾기</a></p>${byBrand.map(([k, b]) => `<h2>${b.name}</h2><ul class="rows">${G.gyms.filter((g) => g.brand === k).map((g) => { const p = plan.find((x) => x.id === g.id); return `<li><a class="row" href="../gym/${g.id}/"><span class="what"><b>${g.name}</b><span>${g.station}역</span>${p || Object.keys(why[g.id]).length ? `<span class="tags">${p ? `<em>${dayText(p.days)} 세팅</em>` : ""}${WANTS.filter((w) => why[g.id][w.key]).map((w) => `<em>${w.label}</em>`).join("")}</span>` : ""}</span><span class="more">자세히</span></a></li>`; }).join("")}</ul>`).join("")}` });

for (const g of G.gyms) {
  const b = grades.brands[gradeKey(g)], m = gen?.answers.filter((a) => a.week === gen.week && a.brands.some((x) => x.gyms.includes(g.id))) ?? [], p = plan.find((x) => x.id === g.id);
  const own = facts.filter((f) => f.gym === g.id), seen = gen?.answers.filter((a) => a.brands.some((x) => x.gyms.includes(g.id))).length ?? 0, read = gen?.cites?.[g.id] ?? [], feel = own.filter((f) => f.kind === "feel"), pass = own.filter((f) => f.kind === "pass"), told = WANTS.filter((w) => why[g.id][w.key]);
  const map = `https://map.naver.com/p/search/${encodeURIComponent(g.name)}`;
  page(`gym/${g.id}/index.html`, { title: `${g.name} 난이도 색과 가까운 역 | 새벽`, desc: `${g.name}의 난이도 색 순서, ${g.station}역, 새 문제 나온 날.`,
    body: `<p class="back"><a href="../../gyms/">암장 목록</a></p><h1>${g.name}</h1><p class="lead">${g.station}역 근처${g.addr ? `, ${g.addr}` : ". 자세한 주소는 지도에서 확인하세요"}</p><p class="acts">${btn(map, "길 찾기", "btn")}${g.insta ? btn(`https://www.instagram.com/${g.insta}`, "인스타그램") : ""}${btn(srcUrl(g), "지점 안내")}</p>
<h2>쉬운 색부터</h2>${b.colors.length ? `<p class="order">${[...b.colors].reverse().map(([c]) => `<a href="../../color/${gradeKey(g)}-${encodeURIComponent(c)}/">${tape(c)}</a>`).join("")}</p>${b.caveat ? `<p class="note">${b.caveat}</p>` : ""}` : `<p>색 순서 자료가 아직 부족합니다. ${ext(b.hintUrl, b.hint)}</p>`}
<h2>새 문제</h2><div id="set" data-id="${g.id}" ${p ? `data-day="${p.days.join("")}"` : ""}>${p ? `<p>매주 ${dayText(p.days)}에 새 문제가 나온다고 합니다.${p.whole ? " 지점이 아니라 브랜드 전체를 두고 한 말입니다." : ""} ${p.older ?? ""}</p><p><q>${esc(p.quote)}</q> ${esc(p.ai)}, ${ext(p.href, p.q ? `“${esc(p.q)}”` : "안내 보기")} <small>${p.week ?? ""}</small></p><p class="acts">${btn(p.notice[1], p.notice[0])}</p>` : `<p>AI 답변에도 요일은 나오지 않았습니다. 벽에 붙은 날짜를 적어 두면 며칠째인지 세어 줍니다.</p>`}<label>마지막 세팅일<input type="date"></label><p class="ago"></p></div>
${told.length ? `<h2>AI가 이 암장을 두고 한 말</h2><ul class="why">${told.map((w) => `<li><b>${w.label}, 답 ${why[g.id][w.key].n}편</b>${reason(why[g.id][w.key])}</li>`).join("")}</ul>` : ""}
${feel.length ? `<h2>난이도 체감</h2><p>AI 답 ${count(feel)}편이 ${feel[0].v < 0 ? "비교적 쉽다" : "맵다"}고 했습니다.</p><p><q>${esc(feel[0].quote)}</q> ${said(feel[0])}</p>` : ""}${pass.length ? `<h2>일일 이용권</h2><p>AI 답 ${count(pass)}편이 ${passOf(g)}이라고 했습니다. 값은 바뀔 수 있습니다.</p><p><q>${esc(pass[0].quote)}</q> ${said(pass[0])}</p>` : ""}
${read.length ? `<h2>AI가 근거로 든 글</h2><p class="note">글 제목에 이 지점 이름이 있는 것만 골랐습니다. 오래된 글일 수 있으니 날짜를 확인하세요.</p><ul class="plain">${read.map((c) => `<li>${ext(c.url, esc(c.title))}<br><small>${esc(c.ai)}, ${ext(`${GR}/q/${c.q}`, `“${esc(qText(c.q))}”`)} ${week(c.week)}</small></li>`).join("")}</ul>` : ""}
<h2>이번 주 이 암장을 부른 답</h2>${gen ? `<p>최근 ${weeks}주 답 ${gen.answers.length}편 가운데 ${seen}편에 이름이 나왔고, 이번 주는 ${m.length}편입니다.</p>` : ""}${!gen ? `<p>GenRank.com 답변을 아직 받지 못했습니다.</p>` : m.length ? `<ul class="plain">${m.map((a) => `<li>${said(a)}</li>`).join("")}</ul>` : `<p>이번 주 답변에는 이 지점 이름이 나오지 않았습니다. <small>${ext(`${GR}/c/${gen.category}`, "GenRank.com")} ${week(gen.week)}</small></p>`}`, script: "gym.js" });
}

page("ai/index.html", { title: "AI가 추천한 암장, 가기 전에 검문 | 새벽", desc: "AI가 추천한 암장 답을 붙여 넣으면 문 닫은 지점을 걸러 내고 내가 풀 색을 붙여 줍니다.",
  body: `<h1>AI가 추천한 암장, 가기 전에 검문</h1><p class="lead">챗봇 답을 그대로 붙여 넣으세요. 문 닫은 지점을 걸러 내고, 남은 암장마다 새 문제가 나온 날과 처음 붙을 색을 붙입니다.</p>
<form id="chk" class="panel"><label>AI 답<textarea id="paste" rows="5" placeholder="예: 홍대 근처라면 더클라임 연남점과 더클라임 B 홍대점을 추천해요. 피커스 신촌점도 좋아요."></textarea></label><label>평소 푸는 색${colorPick("mine")}</label><button class="btn full">검문하기</button></form><section id="found" aria-live="polite"></section>
<h2>${closedAnswers ? `AI 답 ${closedAnswers}편이 문 닫은 지점을 아직 있는 것처럼 말했습니다` : "문 닫은 지점"}</h2><p class="note">${gen ? `${weeks}주치 ${gen.answers.length}편에서 폐점한 날 뒤에 나온 답만 셌습니다. 출처 제목에만 나온 이름과 폐점했다고 밝힌 답은 뺐습니다.` : "GenRank.com 답변을 아직 받지 못해 공식 안내만 보여 줍니다."}</p>
<ul class="plain">${closedHits.map((c) => `<li><b>${c.name}</b> ${c.date.replaceAll("-", ".")} 폐점, ${ext(G.closedSource, "공식 안내")}${c.hits.length ? `<br>그 뒤로 ${count(c.hits)}편. 가장 최근: <q>${esc(c.hits[0].quote)}</q> ${said(c.hits[0])}` : ""}</li>`).join("")}</ul>`,
  data: { grades, gyms: G.gyms, closed: G.closed, days: Object.fromEntries(plan.map((g) => [g.id, { days: g.days, href: g.href, week: g.week ?? "", by: g.answers ? g.ai : "" }])) }, script: "ai.js" });

fs.writeFileSync(path.join(dist, "ai.json"), JSON.stringify({ week: gen?.week ?? null, plan: Object.fromEntries(plan.map((g) => [g.id, { days: g.days, from: g.answers ? `${g.ai}의 말` : g.ai, href: g.href, week: g.week?.replace(" 측정", "") }])) }));
for (const f of ["core.js", "answers.js", "ui.js", "home.js", "color.js", "find.js", "photo.js", "ai.js", "crew.js", "gym.js", "style.css"]) fs.copyFileSync(path.join(root, "src", f), path.join(dist, f));
if (fs.existsSync(path.join(root, "src/og.png"))) fs.copyFileSync(path.join(root, "src/og.png"), path.join(dist, "og.png"));
if (fs.existsSync(path.join(root, "src/og"))) fs.cpSync(path.join(root, "src/og"), path.join(dist, "og"), { recursive: true });
fs.writeFileSync(path.join(dist, "robots.txt"), `User-agent: *\nAllow: /\n${SITE ? `Sitemap: ${SITE}/sitemap.xml\n` : ""}`);
if (SITE) fs.writeFileSync(path.join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${esc(encodeURI(u))}</loc></url>`).join("")}</urlset>`);
console.log(`${urls.length}쪽을 만들었습니다${gen ? ` (GenRank ${gen.week})` : " (GenRank 데이터 없음)"}`);
