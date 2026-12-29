// data/ 를 읽어 dist/ 에 정적 페이지를 만든다. 의존성 없음.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readGenrank, tellErrors } from "./io.mjs";
import { convert, dataAge, colorNames, colorSpot, foil, gradeKey, mid, byNews, wallAge, setDays, cycleOf, dayNews, firstSaid, weigh } from "../src/core.js";
import { esc, lateText, link, btn, tape, josa, DAY, dayText, chips, tapes, gymRow, cite, fold, hold, facts as factList, gymFacts, convTable, scene, swapCard, meBar, mapUrl, heard, cycle, weekBoard, sinceDay, MON, sorts, rungs, countBy, ofAll, linked, dateText, place } from "../src/parts.js";
import { wallHtml, READY } from "../src/wall.js";
import { drawn } from "./man.mjs";
import { holdsSvg } from "./holds.mjs";
import { shutNews, shutWall, route, askNews, leadNews, leadHours, counter } from "../src/answers.js";
tellErrors();
const root = fileURLToPath(new URL("..", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(path.join(root, "data", f)));
const grades = J("grades.json"), G = J("gyms.json"), subway = J("subway.json"), L = J("lead.json");
const gpath = process.env.GENRANK_OUT || path.join(root, "data/genrank.json");
const gen = readGenrank(gpath);
const SITE = (process.env.SITE_URL || "").replace(/\/$/, "");
const dist = process.env.DIST || path.join(root, "dist");
fs.rmSync(dist, { recursive: true, force: true });

const GR = "https://www.genrank.com/ko-kr";
const srcUrl = (g) => G.sources[g.src] || g.src;
const graded = Object.entries(grades.brands).filter(([, b]) => b.colors.length);
const week = (w) => `${dateText(w)} 측정`;

// GenRank 답변을 화면에 쓸 모양으로 모은다
const qText = (slug) => gen.questions.find((q) => q.slug === slug)?.text ?? slug;
const weeks = gen ? new Set(gen.answers.map((a) => a.week)).size : 0;
const total = gen && { n: gen.answers.length, weeks }; countBy(total); // 근거의 수에 붙일 분모와 기간
// 서울 지점이 하나뿐인 암장은 브랜드를 두고 한 말이 곧 그 지점 이야기다
const only = Object.fromEntries(Object.entries(Object.groupBy(G.gyms, (g) => g.brand)).filter(([, l]) => l.length === 1).map(([b, [g]]) => [b, g.id]));
const facts = gen?.answers.flatMap((a) => a.facts.map((f) => ({ ...f, gym: f.gym ?? only[f.brand] ?? null, week: a.week, q: a.q, ai: a.ai }))) ?? []; // 최신 주부터
// 옮긴 말(via)과 폐점을 알려 준 말(told)을 가려 낸 자료일 때만 수를 적는다. 둘 다 없으면 가려 내기 전에 만든 자료라 수가 부풀려 있다.
const shut = gen && shutNews(gen.answers, G.closed), sure = shut?.wrong && (shut.via || shut.told), shutBrand = [...new Set(G.closed.map((c) => grades.brands[c.brand].name))].join("·");
const shutLine = sure ? `${shutBrand} 지점을 말한 AI 답변 ${shut.named}개 중 ${shut.wrong}개가 문 닫은 지점을 있다고 했어요` : "문 닫은 지점을 아직 있다고 한 AI 답변도 있어요";
const qHref = (a) => `${GR}/q/${a.q}`;
const asCite = (f) => ({ quote: f.quote, ai: f.ai, q: qText(f.q), href: qHref(f), week: week(f.week) });
const noticeOf = (g) => G.notice[g.brand] ?? (g.insta ? ["인스타그램 공지", `https://www.instagram.com/${g.insta}`] : ["공지 검색", `https://search.naver.com/search.naver?query=${encodeURIComponent(`${g.name} 세팅 일정`)}`]);
// 새 문제가 나오는 요일과 그 근거. AI 답변의 말이 먼저고, 없으면 지점 안내에서 확인한 요일을 쓴다.
const planOf = (g) => {
  const s = setDays(facts, g);
  if (!s) return g.setDay === undefined ? null : { days: [g.setDay], answers: 0, said: { ai: "지점 안내", quote: `매주 ${DAY[g.setDay]}요일 세팅`, href: srcUrl(g) } };
  const o = s.older[0];
  return { days: s.days, answers: s.answers, whole: s.whole, said: asCite(s.said), older: o ? `${week(o.week).replace(" 측정", "")} 답변은 ${DAY[o.v]}요일이라고 했어요.` : "", origin: s.said.url };
};
const setAsked = gen?.answers.filter((a) => /세팅/.test(qText(a.q))) ?? [], setAnswered = setAsked.filter((a) => a.facts.some((f) => f.kind === "day"));
const byAi = [...Map.groupBy(setAnswered, (a) => a.ai)].map(([ai, l]) => `${ai} ${l.length}개`), mute = [...new Set(setAsked.filter((a) => a.week === gen.week).map((a) => a.ai))].filter((ai) => !setAnswered.some((a) => a.ai === ai));
const speakers = `${byAi.join(", ")}예요.${mute.length ? ` ${mute.join(", ")}의 답변에는 암장 이름과 요일을 함께 말한 것이 없었어요.` : ""}`;
// 암장을 고르는 이유: 지점마다 그렇게 말한 답의 수와 대표 인용. 그 지점 이름이 든 인용을 먼저 고른다.
const WANTS = [
  { key: "learn", slug: "초보", label: "초보에게 추천", title: "초보에게 추천한 서울 암장" },
  { key: "fresh", label: "새 문제" },
  { key: "room", slug: "넓은곳", label: "넓은 곳", title: "넓고 쾌적하다고 한 서울 암장" },
  { key: "endure", slug: "지구력", label: "지구력벽·보드", title: "지구력벽, 리드, 보드가 있다고 한 서울 암장" },
  { key: "wash", slug: "샤워", label: "샤워·휴식", title: "샤워실, 세족실, 스트레칭존이 있다고 한 서울 암장" },
];
const won = (n) => `${n.toLocaleString("ko")}원`;
const why = Object.fromEntries(G.gyms.map((g) => {
  const own = facts.filter((f) => f.gym === g.id && !f.group), short = g.name.match(/\s(\S+)점$/)?.[1] ?? g.name;
  return [g.id, Object.fromEntries(WANTS.flatMap(({ key }) => {
    const l = own.filter((f) => f.kind === key);
    if (!l.length) return [];
    const f = l.find((x) => x.quote.includes(short) && !x.quote.startsWith("…")) ?? l.find((x) => x.quote.includes(short)) ?? l[0];
    return [[key, { ...weigh(l), ...asCite(f) }]];
  }))];
}));
const passOf = (g) => { const v = [...new Set(facts.filter((f) => f.kind === "pass" && f.gym === g.id).map((f) => f.v))].sort((a, b) => a - b); return v.length ? v.map(won).join(", ") : ""; };
const count = gen && counter(gen.answers, G.gyms), heardOf = (g, kind, v) => count?.said(g, kind, v) ?? {}; // 화면에 적는 수와 그 분모
for (const g of G.gyms) for (const [k, w] of Object.entries(why[g.id])) Object.assign(w, heardOf(g, k));
const age = dataAge(gen?.week);

// 모든 화면이 같이 쓰는 암장 자료. dist/data.js 하나로 나간다.
const gyms = G.gyms.map((g) => {
  const p = planOf(g), feel = facts.filter((f) => f.kind === "feel" && f.gym === g.id && !f.group), pass = facts.filter((f) => f.kind === "pass" && f.gym === g.id);
  const c = cycleOf(facts, g), seen = gen?.answers.filter((a) => a.brands.some((x) => x.gyms.includes(g.id) || (only[x.id] === g.id))).length ?? 0;
  return { id: g.id, name: g.name, brand: g.brand, key: gradeKey(g), station: g.station, addr: g.addr, aka: g.aka, days: p?.days ?? null, plan: p && { ...p, ...(p.answers && { heard: heardOf(g, "day", p.days) }) }, ...(!p && { notice: noticeOf(g)[1] }), why: why[g.id], pass: passOf(g), seen, every: c && { v: c.v, whole: c.whole, n: c.n, ...asCite(c.said), ...heardOf(g, "every", c.v) },
    feel: feel.length ? { v: feel[0].v, ...weigh(feel), ...asCite(feel[0]), ...heardOf(g, "feel", feel[0].v) } : null, paid: pass.length ? { ...weigh(pass), v: [...new Set(pass.map((f) => f.v))], ...asCite(pass[0]), ...heardOf(g, "pass") } : null };
});
const plan = gyms.filter((g) => g.days), known = (l) => l.map((g) => g.name).join(", ");
const said = ofAll;

// GenRank.com이 매주 묻는 질문. 질문마다 쪽을 하나씩 만들고, 수를 적는 자리에서 이 링크로 잇는다.
const ASK = [["초보", /초보|강습/, "초보 강습"], ["세팅", /세팅/, "문제 세팅"], ["리드", /리드/, "리드 클라이밍"], ["지점", /지점/, "지점 많은 곳"]];
const asks = (gen ? askNews(gen, G.closed) : []).map((q) => { const [to, , short] = ASK.find(([, re]) => re.test(q.text)) ?? [q.slug, , q.text], l = gen.answers.filter((a) => a.q === q.slug); return { ...q, to, short, l }; });
const askedBy = (what = "이 수를 센") => (asks.length ? `<p class="note asks">${what} GenRank.com 질문: ${asks.map((q) => link(q.href, q.short)).join(", ")}</p>` : "");

const NAV = [ // 휴대폰에서는 화면 아래에 붙는다
  ["", "오늘", "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", /^(index|day)/],
  ["find/", "암장 찾기", "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 21 21", /^(find|gym|ai|vs)/],
  ["photo/", "벽에서 켜기", "M6 14C5 9 10 8 14 9S20 14 16 18 7 19 6 14zM12 2v3M4 4l2 2M20 4l-2 2", /^(color|photo)/],
  ["crew/", "같이 가기", "M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M3 20c0-8 12-8 12 0M16 6a3 3 0 0 1 0 5.5M17 14c3 .5 4 3 4 6", /^crew/],
];
const TABS = { find: [["find/", "조건으로 찾기"], ["ai/", "AI 추천 확인하기"]], color: [["photo/", "한 문제만 켜기"], ["color/", "색 비교표"]] };
const urls = [];
// 화면의 코드가 불러오는 파일들. 하나를 받고 나서야 다음 것을 찾지 않게 처음부터 함께 받는다.
const imports = (f) => f === "data.js" ? [] : [...fs.readFileSync(path.join(root, "src", f), "utf8").matchAll(/^import .* from "\.\/(.+?)";/gm)].map((m) => m[1]);
const needs = (f, seen = new Set()) => { for (const x of imports(f)) if (!seen.has(x)) { seen.add(x); needs(x, seen); } return [...seen]; };
// 화면 틀. h1과 한 줄 설명은 늘 같은 자리. 그 위에는 메뉴 하나에 든 두 화면을 오가는 tabs나 한 단계 위로 가는 back이 온다.
function page(file, { title, desc, h1, lead, tabs, back, body, script, root: at, foot = "gyms color" }) {
  const depth = file.split("/").length - 1, up = at ?? ("../".repeat(depth) || "./"), put = (s) => s.replaceAll("{up}", up);
  const url = SITE && `${SITE}/${file.replace(/index\.html$/, "")}`;
  if (!at) urls.push(url);
  const pic = `${file.replace(/\/?index\.html$/, "").replaceAll("/", "-") || "home"}.png`, og = fs.existsSync(path.join(root, "src/og", pic)) ? `og/${encodeURIComponent(pic)}` : "og.png";
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="light dark"><meta name="theme-color" content="#f1f3f3" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#101418" media="(prefers-color-scheme:dark)">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">${SITE ? `<meta property="og:image" content="${SITE}/${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta property="og:url" content="${url}"><link rel="canonical" href="${url}">` : ""}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='%23cf2e2b' d='M0 0h16v5H0z'/%3E%3Cpath fill='%232c6fd6' d='M0 5h16v6H0z'/%3E%3Cpath fill='%2323803f' d='M0 11h16v5H0z'/%3E%3C/svg%3E">${["regular", "bold"].map((f) => `<link rel="preload" href="${up}font/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join("")}<link rel="stylesheet" href="${up}style.css">${script ? needs(script).map((f) => `<link rel="modulepreload" href="${up}${f}">`).join("") : ""}<script>${script ? 'document.documentElement.classList.add("drawing");' : ""}try{localStorage["saebyeok:me"]&&document.documentElement.classList.add("known")}catch{}</script></head><body>
<a class="skip" href="#main">본문 바로가기</a>
<header><a class="logo" href="${up}">새벽</a><nav class="menu" aria-label="메뉴">${NAV.map(([to, text, icon, hit]) => `<a href="${up}${to}"${hit.test(file) ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg>${text}</a>`).join("")}</nav><div class="me" id="me">${meBar({ name: "더클라임", color: "파랑" })}</div></header>
<main id="main" tabindex="-1">${tabs ? `<nav class="tabs" aria-label="보는 방법">${TABS[tabs].map(([to, text]) => `<a href="${up}${to}"${file.startsWith(to) ? ' aria-current="page"' : ""}>${text}</a>`).join("")}</nav>` : back ? `<p class="back"><a href="${up}${back[0]}">${back[1]}</a></p>` : ""}<div class="top${h1 ? "" : " bare"}">${h1 ? `<h1>${h1}</h1><p class="lead">${lead}</p>` : ""}${script ? `${h1 ? `<p class="wait-note" aria-hidden="true">불러오고 있어요</p>` : ""}<p class="err" id="broke" role="alert" hidden>화면을 다 받지 못해서 눌러도 반응이 없을 수 있어요.<br><a href="">다시 불러오기</a></p><p class="err" id="off" role="status" hidden>인터넷 연결이 없어요. 보던 화면은 그대로 볼 수 있어요.</p>` : ""}</div>${put(body)}</main>
<footer>${foot.includes("gyms") ? `<p>${link(`${up}gyms/`, `서울 암장 ${gyms.length}곳 모두 보기`)}</p>` : ""}<p>출처: ${link(`${GR}/c/services-fitness-climbing`, "GenRank.com")}${gen ? ` 실내 클라이밍, ${week(gen.week)}` : ""}</p><p data-late${age.late ? "" : " hidden"}>${age.late ? lateText(age) : ""}</p>${foot.includes("color") ? `<p>난이도 색: ${link(grades.source.url, "클라이머들이 채운 비교표")}, ${dateText(grades.source.checked)} 확인. 암장이 정한 환산이 아니라 대략이에요.</p>` : ""}</footer>
${script ? `<script type="module" src="${up}${script}" onerror="document.documentElement.classList.remove('drawing');document.getElementById('broke').hidden=false"></script><script type="module">document.documentElement.classList.remove("drawing")</script>` : ""}</body></html>`;
  const out = path.join(dist, file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}
const cols = (side, main, even = "") => `<div class="cols ${even}"><div class="side">${side}</div><div class="stack">${main}</div></div>`;
const start = (g) => { const l = grades.brands[g.key].colors; if (!l.length) return null; if (g.key === "theclimb") return "파랑"; const r = convert(grades, "theclimb", "파랑", g.key); return r.match ?? r.start; };
const wants = (g) => WANTS.filter((w) => g.why[w.key]);
const reasonList = (g, keys) => keys.map((k) => [g.why[k], `${WANTS.find((w) => w.key === k).label}<br><small>${heard(g.why[k])}</small>`]);
// 같은 문장이 여러 이유로 뽑혔으면 한 번만 보여 준다
const citeList = (list) => [...Map.groupBy(list, ([f]) => f.quote + f.week + f.ai)].map(([, l]) => cite(l[0][0], l.map((x) => x[1]).join("<br>")));
const cites = (list) => citeList(list).join("");
const reasons = (g, keys) => cites(reasonList(g, keys));
const dayReason = (g) => [g.plan.said, `새 문제 매주 ${dayText(g.days)}${g.plan.answers ? `<br><small>${heard(g.plan.heard)}</small>` : ""}`];
const dayCite = (g) => cites([dayReason(g)]);
const links = (list) => `<ul class="links">${list.map(([href, text]) => `<li><a href="${href}">${text}</a></li>`).join("")}</ul>`;

// 오늘
const dayPages = [1, 2, 3, 4, 5, 6, 0].map((d) => [d, plan.filter((g) => g.days.includes(d))]).filter(([, l]) => l.length);
const dayLinks = (on) => `<div class="chips">${dayPages.map(([d, l]) => `<a class="chip" href="{up}day/${DAY[d]}/"${d === on ? ' aria-current="page"' : ""}>${DAY[d]}요일 ${l.length}곳</a>`).join("")}</div>`;
// 요일을 두고 한 말이 달라졌거나, 이번 주에 처음 요일이 나온 곳
const news = dayNews(facts, G.gyms, gen?.week).map(({ id, now, was }) => {
  const who = G.gyms.find((g) => g.id === id)?.name ?? `${grades.brands[id].name} 전체`;
  return was ? `<p><b>${who}</b>: ${DAY[was.v]}요일에서 ${DAY[now.v]}요일로 말이 바뀌었어요.</p>${cite(asCite(was), "예전")}${cite(asCite(now), "이번 주")}` : `<p><b>${who}</b>: ${DAY[now.v]}요일이라는 말이 처음 나왔어요.</p>${cite(asCite(now))}`;
});
// 앞선 주에는 없다가 이번 주에 처음 나온 말
const KIND = { every: (f) => `문제가 ${cycle(f.v)} 바뀜`, pass: (f) => `일일권 ${won(f.v)}`, feel: (f) => `${f.v < 0 ? "쉬운" : "어려운"} 난이도`, ...Object.fromEntries(WANTS.filter((w) => w.slug).map((w) => [w.key, () => w.label])) };
const fresh = firstSaid(facts, G.gyms, gen?.week).filter((f) => KIND[f.kind]).map((f) => [asCite(f), `${G.gyms.find((g) => g.id === f.gym).name}: ${KIND[f.kind](f)}`]);
const first = [...plan].sort((a, b) => b.plan.answers - a.plan.answers)[0];
// 요일마다 맨 먼저 권하는 곳. 처음 온 사람(더클라임 파랑, 출발역 없음)의 첫 화면과 같은 규칙으로 줄을 세운다.
const weekly = MON.map((d) => { const [x] = plan.filter(start).map((g) => ({ g, wall: { n: sinceDay(g.days, d) } })).sort((a, b) => byNews(a.wall, b.wall) || b.g.plan.answers - a.g.plan.answers); return { d, g: x.g, n: x.wall.n }; });
const weeklyList = `<p>더클라임 파랑을 푸는 사람 기준이고, 새벽이 AI 답변 속 요일로 셈한 순서예요.</p><ul class="weekly">${weekly.map(({ d, g, n }) => `<li><b>${DAY[d]}요일</b> <span>${link(`{up}gym/${g.id}/`, g.name)}, ${tape(start(g))}표시부터 <small>${n ? `${n}일 전 새 문제` : "세팅하는 날"}</small></span></li>`).join("")}</ul>`;
// 문 닫은 지점을 있다고 한 답변 가운데, 여는 지점 이름을 하나에서 셋까지 말한 다음 문 닫은 지점을 말한 가장 최근 것. 첫 화면에서 수를 누르면 그 차례대로 오르다 떨어진다.
const slip = sure && gen.answers.map((a) => { const [w] = shutWall([a], G.closed), l = w?.is === "wrong" ? route(a, G) : [], i = l.findIndex((x) => x.shut), end = l[Math.min(i + 2, l.length - 1)]?.name, cut = w?.quote.indexOf(end, w.quote.indexOf(l[i]?.name)); return i > 0 && i < 4 && l.slice(0, i + 1).every((x) => w.quote.includes(x.name)) ? { a, w, l, i, quote: w.quote.slice(w.quote.indexOf(l[0].name), cut + end.length) } : null; }).filter(Boolean).sort((a, b) => b.a.week.localeCompare(a.a.week))[0];
const day = (w, y = true) => { const [a, b, c] = w.split("-").map(Number); return `${y ? `${a}.` : ""}${b}.${c}.`; }, asked8 = gen ? gen.answers.map((a) => a.week).sort() : [], span = gen ? `${day(asked8[0])}~${day(gen.week, asked8[0].slice(0, 4) !== gen.week.slice(0, 4))} 측정` : "";
const slipData = slip && { names: slip.l.slice(0, slip.i + 1).map((x) => x.name), quote: `${slip.quote}…`, ai: slip.a.ai, week: week(slip.a.week), href: slip.w.href, spot: G.closed.find((c) => c.id === slip.l[slip.i].id).name, why: slip.l[slip.i].why === "beside" ? `이웃한 지점은 따로 말해서 “${slip.l[slip.i].name}”를 이곳으로 봤어요.` : "", line: `그래도 있다고 한 답변이 ${shut.named}개 중 ${shut.wrong}개예요.` };
const shutFact = sure && `<p>${shutBrand} 지점을 말한 AI 답변 <a id="slip" href="{up}ai/#closed"${slipData ? ` data-slip="${esc(JSON.stringify(slipData))}"` : ""}><b>${shut.named}개 중 ${shut.wrong}개</b>가 문 닫은 지점을 있다고 했어요</a>. 새벽은 그런 곳을 빼고 골라요. 출처: GenRank.com, ${link(slip?.w.href ?? qHref(gen.answers[0]), "질문 넷 가운데 하나 보기")}, ${span}</p>`;
// 이번 주 세팅판 위에 적는 사실. 요일을 모아 놓은 까닭이다.
const dayFact = setAsked.length ? `<p class="why-days">문제를 자주 바꾸는 곳을 물었는데, 어느 서울 암장이 무슨 요일에 바꾸는지까지 말한 답은 <b>${setAsked.length}개 중 ${setAnswered.length}개뿐</b>이었어요. <small>출처: ${link(qHref(setAsked[0]), "GenRank.com에서 이 질문 보기")}, ${span}</small></p>` : "";
// 사진 화면에 적는 사실. 벽 앞에서 무엇을 풀지 짚어 준 답이 있었는지는 사람이 답변 223개를 모두 읽고 센 수다. 새 주를 받아도 저절로 바뀌지 않으니 센 기간을 함께 적는다.
const wallFact = `<p>AI는 어느 암장에 갈지 알려 줬지만, 지금 그 벽의 어느 문제를 풀지 짚어 준 답은 223개 중 하나도 없었어요. 벽 앞의 일을 물은 질문은 아니었어요. 출처: GenRank.com, ${link(`${GR}/q/fitness-climbing-best-general`, "질문 넷 가운데 하나 보기")}, 2026.11.8.~12.27. 측정</p>`;
page("index.html", {
  title: "새벽: 클라이밍 벽에서 내가 풀 길 하나만 켜기", desc: "휴대폰을 클라이밍 벽에 대고 홀드를 누르면 같은 색 홀드를 찾아 남겨요. 오늘 갈 서울 암장과 거기서 처음 풀 색도 알려 드려요.",
  body: `<section class="hero"><div class="hero-say"><h1>클라이밍 벽에서 <br>내가 풀 길 하나만 켜기</h1><p class="moment">퇴근하고 갈 암장을 고를 때, 벽 앞에 섰을 때 쓰세요.</p><p id="pick">요일마다 갈 암장과 켤 색이 달라요</p><p class="when" id="when">AI 답변 속 새 문제 나오는 요일로 골라 드려요.</p></div>${wallHtml(["파랑", "초록", "남색", "보라"], { man: drawn(READY, "ok", [-0.8, -0.8]) })}<div class="fall" id="fall" hidden></div><p class="key">표시 색은 난이도, 홀드 색은 길이에요. <br>벽은 그림이에요.</p><div class="hero-do"><a class="btn" id="try" href="{up}photo/">내 벽에 대 보기</a>${shutFact || wallFact}</div></section>
<div class="home"><div class="days" id="days" role="group" aria-label="가는 날">${dayPages.map(([d]) => `<a href="{up}day/${DAY[d]}/">${DAY[d]}<span class="sr">요일에 새 문제가 나오는 암장</span></a>`).join("")}</div>
<div class="answer" id="answer"><p class="note" data-late${age.late ? "" : " hidden"}>${age.late ? lateText(age) : ""}</p><div class="my-check" id="said" aria-live="polite" hidden></div><section class="scene" id="scene">${first ? scene(first, { up: "{up}", color: start(first), art: false }) : ""}</section>
<section class="hello" id="hello"><p><b>평소 무슨 색을 푸세요?</b><br>지금은 더클라임 파랑 기준이에요.</p><button type="button" class="btn sub">내 색 고르기</button></section></div>
<section class="board" id="board">${dayFact}<div class="head"><h2 id="board-title">이번 주 세팅판</h2><div id="sorts">${sorts([["pick", "추천 순"], ["near", "가까운 순"]], "pick")}</div></div><div class="aging"><p>사람들이 잡을수록 홀드에 흰 가루(초크)가 묻어요.</p><ul>${[["세팅한 날", 0], ["2일 뒤", 2], ["4일 뒤", 4], ["6일 뒤", 6]].map(([t, n]) => `<li>${hold("", n)}<small>${t}</small></li>`).join("")}</ul></div><p class="legend">새벽이 ${setAsked[0] ? link(qHref(setAsked[0]), "GenRank.com의 AI 답변") : "AI 답변"}으로 셈한 날짜라 <br>확인된 일정이 아니에요.</p><p id="why" hidden></p>
<div class="face week-grid all" id="week" role="grid" aria-labelledby="board-title">${weekBoard(plan.map((g) => ({ g, color: start(g) })), { up: "{up}" })}</div><button type="button" class="btn sub wide" id="all" hidden></button>
<p class="note" id="rest">나머지 ${gyms.length - plan.length}곳은 세팅 요일을 몰라요. ${gyms.filter((g) => !g.days).map((g) => link(`{up}gym/${g.id}/`, g.name)).join(", ")}</p></section></div>
<div class="more">
<section><h2>다른 방법으로 찾기</h2>${links([["{up}find/", "조건으로 찾기"], ["{up}vs/", "암장 비교하기"], ["{up}ai/", "AI 추천 확인하기"]])}</section>
<section id="log" hidden></section>

<section><h2>근거가 궁금하다면</h2>${asks.length ? links(asks.map((q) => [`{up}q/${q.to}/`, `“${esc(q.text)}” 답변 ${q.n}개`])) : ""}<div class="folds">${fold("요일마다 맨 먼저 갈 암장과 색", weeklyList)}${fold("요일은 어디서 알았나요?", gen ? `<p>${link(qHref(setAsked[0]), "GenRank.com")}이 매주 AI에게 묻는 “문제 세팅 자주 바꾸는 볼더링장 추천해 줘”의 답변에서 찾았어요.</p><p>${speakers}</p><p class="note">${week(gen.week)}까지. 확인된 일정이 아니니 암장 공지를 보세요.</p>${dayLinks()}<p>${gyms.length - plan.length}곳은 요일을 아직 몰라요. 암장 화면에서 새 문제가 나온 날을 적으면 세팅판에도 나와요.</p>` : `<p>GenRank.com 답변을 아직 받지 못해 지점 안내로 확인한 곳만 보여 드려요.</p>`)}${gen ? fold("가장 최근 측정에서 AI의 말이 달라진 곳", (news.join("") || `<p>요일 이야기는 그 앞 주와 같아요.</p>`) + (fresh.length ? `<p><b>이 측정에서 처음 나온 말</b></p>${cites(fresh)}` : "") + `<p class="note">GenRank.com은 일요일마다 새로 물어봐요. 다음 주에 다시 확인해 보세요.</p>`) : ""}</div></section></div>`, script: "home.js" });
for (const [d, l] of dayPages) page(`day/${DAY[d]}/index.html`, { title: `${DAY[d]}요일에 새 문제가 나오는 서울 암장 ${l.length}곳 | 새벽`, desc: `${known(l)}. AI 답변이 말한 ${DAY[d]}요일 세팅과 그 근거를 모았어요.`,
  back: ["", "오늘"], h1: `${DAY[d]}요일에 새 문제가 나오는 암장`, lead: "AI 답변이 말한 요일이에요. 가기 전에 공지를 보세요.",
  body: cols(`<section class="face"><div class="field"><b>다른 요일 보기</b>${dayLinks(d)}</div></section>`, `<section><ul class="list">${l.map((g) => gymRow(g, { up: "{up}", color: start(g), more: fold("왜 이 요일인가요?", dayCite(g)) })).join("")}</ul></section>`), script: "list.js" });

// 암장 찾기. 조건마다 따로 열리는 주소가 있다.
const findBody = (l, on, after = "") => cols(`<section class="face"><label class="field"><b>이름이나 역</b><input id="word" type="search" autocomplete="off" placeholder="예: 합정역, 피커스"></label><div class="field"><b>조건</b><div class="chips" id="wants">${WANTS.map((w) => `<a class="chip" role="button" data-v="${w.key}" aria-pressed="${w.key === on}" href="{up}${w.slug ? `find/${w.slug}/` : ""}">${w.label}</a>`).join("")}</div><p class="note">지구력벽은 옆으로 길게 오가는 벽, 보드는 가파른 연습벽이에요.</p></div></section>`,
  `<section id="found"><h2>암장 ${l.length}곳</h2><ul class="list">${l.map((g) => gymRow(g, { up: "{up}", color: start(g), more: (on ? `<p class="tags">${linked(g.why[on])}</p>` : "") + ((on ? [on] : wants(g).map((w) => w.key)).length ? fold("AI가 한 말 보기", reasons(g, on ? [on] : wants(g).map((w) => w.key))) : "") })).join("")}</ul></section>${after}`);
const alsoFind = `<section><h2>다른 방법으로 찾기</h2>${links([["{up}find/리드/", "로프 타는 리드벽"], ["{up}vs/", "암장 비교하기"]])}</section>`;
page("find/index.html", { title: "나한테 맞는 서울 클라이밍장 찾기 | 새벽", desc: "초보에게 추천, 넓은 곳, 지구력벽, 샤워실. 원하는 조건을 고르면 AI 답변이 그렇게 말한 서울 암장을 근거와 함께 보여 드려요.",
  h1: "어떤 암장을 찾으세요?", lead: "조건을 고르면 맞는 암장을 보여 드려요.", tabs: "find", body: findBody(gyms, null, alsoFind), script: "find.js" });
for (const w of WANTS.filter((x) => x.slug)) {
  const l = gyms.filter((g) => g.why[w.key]).sort((a, b) => b.why[w.key].n - a.why[w.key].n);
  if (l.length) page(`find/${w.slug}/index.html`, { title: `${w.title} ${l.length}곳 | 새벽`, desc: `${known(l.slice(0, 4))} 등. 최근 ${weeks}주 AI 답변이 한 말과 출처를 함께 보여 드려요.`, h1: w.title, lead: w.lead ?? `${`AI 답변이 그렇게 말한 곳이에요.`} 시설을 직접 확인한 것은 아니에요.`, tabs: "find", body: findBody(l, w.key), script: "find.js" });
}

// 리드벽: 우리 암장 25곳은 볼더링장이라, 리드벽을 물은 질문의 답변에서 자주 나온 시설을 따로 모은다. 이용 안내는 운영하는 쪽의 글에서 옮겼다.
for (const p of L.places) p.srcName = p.srcName.replaceAll(" ", "\u00a0"); // "공식 안내"가 두 줄로 갈리지 않게
const ropeAsk = gen?.questions.find((q) => /리드/.test(q.text)), ropeAll = gen?.answers.filter((a) => a.q === ropeAsk?.slug).length ?? 0;
const ropes = L.places.map((p) => { const l = gen?.lead?.filter((x) => x.id === p.id) ?? []; return { p, l, h: weigh(l) }; }).sort((a, b) => !!a.p.far - !!b.p.far || b.h.n - a.h.n);
const offHours = gen?.lead ? leadHours(gen.lead, L.places) : [];
const differ = ({ p }) => { const h = offHours.find((x) => x.id === p.id); return h?.n ? [`위는 ${p.srcName}에 나온 시간이에요.</p><p>최근 ${weeks}주 동안 시간을 말한 AI 답변 ${h.of}개\u00a0중\u00a0${h.n}개는 ${p.wrongHours.replace("금", "금 ")}라고 했어요.`] : []; };
// AI의 말과 시설 안내를 맞댄 줄. 수는 leadNews에서 읽고, 시설마다 따로 적는다. 틀린 말을 한 AI가 몇 종류인지도 같이 밝힌다.
const ELSE = { 15: "15m는 실외벽 높이예요.", 마두: "마두역으로 가면 인천이 아니라 고양시예요." };
const leadRow = (r) => {
  const p = L.places.find((x) => x.id === r.id), stop = r.kind === "stop", off = gen.lead.filter((x) => x.id === r.id && (stop ? x.stop && x.stop !== r.truth : x.m.length && !x.m.includes(r.truth))), weeksOff = new Set(off.map((x) => x.week)).size;
  return `<section class="card"><h3>${p.name}${stop ? `${josa(p.name, "은", "는")} ${r.truth}역 근처예요` : `의 실내벽은 ${r.truth}m예요`}</h3><p>최근 ${weeks}주 동안 ${stop ? "역을" : "벽 높이를"} 말한 AI 답변 ${r.said}개 중 <b>${r.wrong}개</b>가 다른 ${stop ? "역" : "높이"}${stop ? "을" : "를"} 말했어요.</p>${r.values.map((v) => ELSE[v]).filter(Boolean).map((t) => `<p>${t}</p>`).join("")}<p class="note">${r.ais.length === 1 ? `${r.wrong > 1 ? `${r.wrong}개 모두 ` : ""}${r.ais[0]} 한 종류가 ${weeksOff > 1 ? `${weeksOff}주에 걸쳐 ` : ""}한 말이에요.` : `AI ${r.ais.length}종류가 ${weeksOff}주에 걸쳐 한 말이에요.`}<br>${link(p.src, p.srcName)}, ${dateText(p.checked ?? L.checked)} 확인</p>${r.last ? cite(asCite(r.last)) : ""}</section>`;
};
const leadOff = gen?.lead ? leadNews(gen.lead, L.places).filter((r) => r.wrong).sort((a, b) => (b.kind === "stop") - (a.kind === "stop")).map(leadRow) : [];
const pick = (l) => l.find((x) => x.quote.length > 40 && !x.quote.endsWith("…") && !/혼동|추천(?:됩|되)/.test(x.quote)) ?? l.find((x) => x.quote);
if (gen?.lead) page("find/리드/index.html", { title: `로프 타는 리드벽이 있는 서울 암장 ${ropes.filter((r) => !r.p.far).length}곳 | 새벽`, desc: "AI가 가장 자주 꼽은 리드 클라이밍 시설과 공식 안내의 운영 시간, 요금, 혼자 갈 수 있는지를 함께 보여 드려요.",
  h1: "로프 타는 리드벽을 찾으세요?", lead: "로프를 몸에 묶고 높이 오르는 벽이에요. 시간과 요금은 시설 안내에서 옮겼어요.", tabs: "find",
  body: cols(`<section class="face"><h2>가기 전에</h2><ul class="group"><li><b>둘이 가세요.</b> 한 사람이 아래에서 줄을 잡아 줘요. 이 일을 확보라고 해요.</li><li><b>먼저 전화하세요.</b> 확보를 할 줄 아는지 시험하는 곳도 있어요.</li><li><b>혼자라면</b> 기계가 줄을 감아 주는 자동 확보 벽을 찾으세요.</li></ul></section>`,
    (leadOff.length ? `<section><h2>AI의 말과 안내가 달라요</h2>${leadOff.join("")}</section>` : "") + ropes.map((r) => { const { p, l, h } = r, q = pick(l.filter((x) => !(p.meters && x.m.some((m) => m !== p.meters)) && !(p.stop && x.stop && x.stop !== p.stop))), warn = differ(r); return `<section class="card"><h2>${p.name}</h2>${factList([
      ["위치", `${place(p.addr)}${p.station ? `<br><small>${p.station}역${p.way ? ` ${p.way}` : ""}</small>` : ""}`], p.station && ["가는 시간", `<span data-from="${p.station}"><button type="button" class="text">출발역 넣기</button></span>`],
      p.wall && ["벽", `${p.wall}${p.season ? `<br><small>${p.season}</small>` : ""}`], p.alone && ["혼자 가면", p.alone], ["시간", `${p.hours}${p.off ? `<br><small>쉬는 날: ${p.off}</small>` : ""}`], p.price && ["요금", p.price]]) }${warn.map((t) => `<p><b>AI 말과 달라요.</b> ${t}</p>`).join("")}<div class="acts">${btn(mapUrl(p.name), "길 찾기", "btn sub")}${btn(p.src, `${p.srcName} 보기`)}</div>${fold(`최근 ${weeks}주 AI 답변 ${ropeAll}개 중 ${h.n}개가 말했어요`, `<p class="note">AI ${h.ais}종류가 ${h.weeks}주에 걸쳐 말했어요.</p>${q ? cite(asCite(q)) : ""}`)}</section>`; }).join("") + `<p class="note">${link(qHref({ q: ropeAsk.slug }), "GenRank.com")}이 “${esc(ropeAsk.text)}”를 물은 ${weeks}주치 답변 ${ropeAll}개에서 셌어요.</p><p class="note">이름이 나온 수이고 품질 순위가 아니에요. 운영 안내는 ${dateText(L.checked)}에 확인했고 바뀔 수 있어요.</p>`), script: "lead.js", foot: "gyms" });

// GenRank.com 질문마다 한 쪽: 무엇을 물었고, 답변 몇 개에 어느 암장이 나왔는지
const askOf = ({ l, n: all, href, to }) => {
  const own = (a) => new Set(a.brands.flatMap((x) => [...x.gyms, ...(only[x.id] ? [only[x.id]] : [])])), said = gyms.map((g) => ({ g, n: l.filter((a) => own(a).has(g.id)).length })).filter((x) => x.n).sort((a, b) => b.n - a.n), n = (x) => `<p class="tags">${link(href, `이 질문의 답변 ${all}개\u00a0중\u00a0${x}개`)}</p>`;
  if (to === "리드") { const r = ropes.map(({ p, l: x }) => ({ p, n: new Set(x.map((y) => y.week + y.ai)).size })).filter((x) => x.n).sort((a, b) => b.n - a.n); return `<section><h2>답변에 나온 리드벽 시설</h2><ul class="list">${r.map(({ p, n: x }) => `<li class="gym plain"><p><b>${p.name}</b></p>${n(x)}</li>`).join("")}</ul>${links([["{up}find/리드/", "시간, 요금, 혼자 갈 수 있는지 보기"]])}</section>`; }
  const brands = to === "지점" ? `<section><h2>답변에 나온 브랜드</h2><ul class="list">${brandCount(l).map(([b, x]) => `<li class="gym plain"><p><b>${b.name}</b><br><span class="meta">새벽이 아는 서울 지점 ${b.spots}곳</span></p>${n(x)}</li>`).join("")}</ul></section>` : "";
  const row = ({ g, n: x }) => gymRow(g, { up: "{up}", color: start(g), more: n(x) });
  return `${brands}<section><h2>답변에 이름이 나온 암장</h2><ul class="list">${said.slice(0, 8).map(row).join("")}</ul>${said.length > 8 ? `<div class="folds">${fold(`${said.length - 8}곳 더 보기`, `<ul class="list">${said.slice(8).map(row).join("")}</ul>`)}</div>` : ""}</section>`;
};
const brandCount = (l) => Object.entries(grades.brands).filter(([k]) => k !== "parkjongno").map(([k, b]) => [{ name: b.name, spots: gyms.filter((g) => g.brand === k).length }, l.filter((a) => a.brands.some((x) => x.id === k)).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
// 그 질문의 답변에서 옮긴 말. 최근 주부터, AI마다 하나씩
const askSaid = ({ slug, to }) => { const off = (f) => { const p = f.m && L.places.find((x) => x.id === f.id); return p && ((p.meters && f.m.some((m) => m !== p.meters)) || (p.stop && f.stop && f.stop !== p.stop)); }, main = { 초보: ["learn"], 세팅: ["day", "every"] }[to]; // 시설 안내와 다른 말은 옮기지 않는다
  const all = [...(to === "리드" ? [] : facts), ...(gen.lead ?? [])].filter((f) => f.q === slug && !off(f) && (!main || main.includes(f.kind)) && f.quote?.length > 30 && !/^…|…$/.test(f.quote)).sort((a, b) => b.week.localeCompare(a.week)); return [...new Map(all.reverse().map((f) => [f.ai, f])).values()].reverse().slice(0, 4); };
for (const q of asks) page(`q/${q.to}/index.html`, { title: `“${q.text}” AI 답변 ${q.n}개에 나온 암장 | 새벽`, desc: `GenRank.com이 최근 ${q.weeks}주 동안 AI ${q.ais.length}종류에게 이 질문을 물었어요. 답변에 어느 암장이 몇 번 나왔는지 모았어요.`,
  back: ["", "오늘"], h1: `“${esc(q.text)}”`, lead: `${link(q.href, "GenRank.com")}이 매주 AI에게 묻는 질문이에요. 최근 ${q.weeks}주 답변 ${q.n}개를 읽었어요.`,
  body: cols(`<section class="face"><div class="field"><b>답한 AI</b><ul class="group">${q.ais.map(({ ai, n }) => `<li>${esc(ai)} <span class="meta">${n}개</span></li>`).join("")}</ul></div>${btn(q.href, "GenRank.com에서 이 질문 보기", "btn wide")}<p class="note">이름이 나온 수이고, 순위나 품질이 아니에요. ${week(gen.week)}까지예요.</p></section>`,
    `${askOf(q)}<section><h2>AI가 한 말</h2><div class="card">${cites(askSaid(q).map((f) => [asCite(f), ""]))}</div></section><section><h2>다른 질문</h2>${links(asks.filter((x) => x !== q).map((x) => [`{up}q/${x.to}/`, esc(x.text)]))}</section>`), script: "list.js" });

// 비교. 고른 암장은 주소의 #에 남아 그대로 보낼 수 있다.
page("vs/index.html", { title: "서울 클라이밍장 비교하기 | 새벽", desc: "고민되는 암장 두세 곳의 새 문제, 가는 시간, 일일권, 처음 풀 색을 나란히 놓고 볼 수 있어요.",
  back: ["find/", "암장 찾기"], h1: "어디로 갈지 고민되나요?", lead: "두세 곳을 나란히 비교해 보세요.",
  body: cols(`<section class="face"><ul id="picked" class="people" hidden></ul><form id="put" class="group"><div class="put"><label class="field"><b>비교할 암장</b><input id="gym" list="gym-list" autocomplete="off" placeholder="예: 피커스 종로점"></label><button class="btn sub">넣기</button></div><datalist id="gym-list">${gyms.map((g) => `<option value="${esc(g.name)}">`).join("")}</datalist><p class="err" role="alert"></p></form><div id="near" class="field"><b>AI 답변에 자주 나온 암장</b>${chips([...gyms].sort((a, b) => b.seen - a.seen).slice(0, 4).map((g) => [g.id, g.name]), null, "바로 넣기")}</div></section>`,
    `<section id="out" class="wait"><noscript><p>이 화면은 자바스크립트가 켜져 있어야 해요.</p></noscript></section>`), script: "vs.js" });

page("ai/index.html", { title: "AI가 추천한 암장, 가도 될까? | 새벽", desc: "AI가 추천한 암장 답변을 붙여 넣으면 문 닫은 지점을 걸러 내고 내가 풀 색을 알려 드려요.",
  h1: "AI가 추천한 암장, 가도 될까요?", lead: "챗봇 답변을 붙여 넣으면 문 닫은 지점을 골라 드려요.", tabs: "find",
  body: cols(`<form id="chk" class="face"><label class="field"><b>챗봇 답변</b><textarea id="paste" rows="6" placeholder="예: 홍대 근처라면 더클라임 연남점과 더클라임 B 홍대점을 추천해요. 서울숲클라이밍 종로점은 매주 화요일에 새 문제를 세팅해요."></textarea></label><p class="note">붙여 넣은 글은 이 탭에서만 쓰고 밖으로 보내지 않아요.</p><div class="mat"><button class="btn wide">확인하기</button></div></form>`,
    `<section id="found" class="wait"></section><section id="closed"><h2>${shut?.wrong ? shutLine : "문 닫은 지점"}</h2><p class="note">${gen ? `최근 ${weeks}주 답변에서 셌어요. ` : ""}${G.closed.length}곳이 문을 닫은 것은 확인했고, 날짜는 AI가 옮긴 ${link(G.closedSource, "더클라임 안내")}에서 봤어요.</p>${askedBy()}<ul class="list closed">${G.closed.map((c) => { const s = shut?.spots.find((x) => x.id === c.id); return `<li><b>${c.name}</b><span>문을 닫았어요<br><small>AI가 옮긴 날짜는 ${dateText(c.date)}</small>${sure && s?.n ? `<br><small>${link(s.last ? qHref(s.last) : asks[0].href, `최근 ${weeks}주 답변 ${s.of}개\u00a0중\u00a0${s.n}개`)}가 있다고 했어요</small>` : ""}</span></li>`; }).join("")}</ul>${sure ? `<div class="folds">${fold("어떻게 셌나요?", `<p>다른 글이나 순위를 옮긴 답변 ${shut.via}개는 뺐어요.</p><p>닫았다고 알려 준 답변은 ${shut.told}개였어요.</p>${shut.vague ? `<p>어느 지점인지 분명하지 않은 ${shut.vague}개도 뺐어요.</p>` : ""}${[...Map.groupBy(shut.spots.filter((s) => s.last), (s) => s.last.quote)].map(([, l]) => cite(asCite(l[0].last), `가장 최근 답변: ${l.map((s) => G.closed.find((c) => c.id === s.id).name).join(", ")}`)).join("")}`)}</div>` : ""}</section>`), script: "ai.js" });

// 색 비교표
const sign = `<p class="sign">${hold("파랑")}<span><b>시작 홀드 옆에 붙은 표시</b>가 난이도예요.<br>홀드의 색과는 상관없어요.</span></p>`; // "표시"가 벽의 무엇인지 그림으로 가리킨다
const Y = rungs(graded.map(([, b]) => b));
const climber = `<svg class="climber" viewBox="0 0 40 60" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 22 8 13 9 3M22 22l10-6 1-11M20 22v16M20 38l-10 4 1 13M20 38l9 5-2 14"/></g><circle cx="21" cy="13" r="6" fill="currentColor"/><path d="M14 33h12v6H14z" fill="var(--c,#fff)"/></svg>`;
const wall = `<p class="ends">위로 갈수록 어려운 색이에요.</p><div class="wall card" style="--rows:${Y.at(-1)}"><div class="axis" aria-hidden="true"></div>${graded.map(([k, b]) =>
  `<div class="col"><b>${{ seoulforest: "서울숲<br>클라이밍", park: "클라이밍<br>파크", parkjongno: "파크<br>종로점" }[k] ?? b.name}</b><div class="strip">${b.colors.map(([c, a, z]) =>
    `<a href="{up}color/${k}-${encodeURIComponent(c)}/" class="block" data-c="${c}" data-b="${k}" aria-label="${c}, ${b.name}" style="--a:${Y[a]};--n:${Y[z + 1] - Y[a]}">${c}</a>`).join("")}</div></div>`).join("")}<div class="band" hidden></div>${climber}</div>`;
const convRows = (k, c) => graded.filter(([t]) => t !== k).map(([t, b]) => [b.name, convert(grades, k, c, t)]);
const swapOf = (k, c) => { const t = foil(grades, k, c); return swapCard(grades.brands[k].name, c, grades.brands[t].name, convert(grades, k, c, t)); };
const noData = Object.values(grades.brands).filter((b) => !b.colors.length).map((b) => `<p><b>${b.name}</b>: ${link(b.hintUrl, b.hint)}</p>`).join("");
page("color/index.html", {
  title: "더클라임 파랑은 피커스에서 무슨 색? 암장 색 비교표 | 새벽", desc: "서울 클라이밍장의 난이도 색을 같은 높이에 맞춰 보여 드려요. 평소 푸는 색을 누르면 다른 암장에서 처음 풀 색이 나와요.",
  h1: "처음 가는 암장, 무슨 색부터 풀까요?", lead: "같은 높이의 색이 비슷한 난이도예요. 칸을 눌러 견줘 보세요.", tabs: "color",
  body: cols(`${sign}${wall}<p class="note" id="split"></p>`, `<section id="result"><h2>더클라임 ${tape("파랑")}을 푼다면</h2>${convTable(convRows("theclimb", "파랑"))}</section><section><h2>친구에게 알려 줄 색</h2><div class="card" id="swap">${swapOf("theclimb", "파랑")}</div></section><div class="folds">${fold("이 표는 어떻게 만들었나요?", `<p>${link(grades.source.url, "클라이머들이 채운 비교표")}(${dateText(grades.source.checked)} 확인)로 맞춘 대략이에요. 암장이 정한 환산이 아니에요.</p>${gen ? `<p>최근 ${weeks}주 AI 답변 ${gen.answers.length}개 가운데 색 이름을 말한 것은 ${gen.answers.filter((a) => a.color).length}개뿐이라 AI의 말로는 맞출 수 없었어요.</p>${askedBy()}` : ""}<p>손상원과 신촌담장은 색 순서 자료가 아직 부족해요.</p>${noData}`)}</div>`, "even"), script: "color.js", foot: "gyms" });
for (const [k, b] of graded) for (const c of colorNames(b)) {
  const col = colorSpot(b, c), listed = b.colors.includes(col);
  page(`color/${k}-${c}/index.html`, { title: `${b.name} ${c}${josa(c, "은", "는")} 다른 암장에서 무슨 색?`, desc: `${b.name} ${c} 문제를 푸는 사람이 서울숲, 피커스, 클라이밍파크 등에서 처음 풀어 볼 색이에요.`,
    back: ["color/", "색 비교표"], h1: `${b.name} ${tape(c)}`, lead: `${listed ? `${b.name}에서 ${b.colors.length - b.colors.indexOf(col)}번째로 쉬운 색이에요.` : "비교표에는 없고 방문 후기에만 있는 색이에요."}${listed && b.caveat ? ` ${b.caveat}` : ""}`,
    body: cols(`<section class="card" id="swap" data-b="${k}" data-c="${c}">${swapOf(k, c)}</section>`, `<section class="card"><div class="field"><b>${b.name}의 다른 색</b><div class="tapes">${colorNames(b).reverse().map((x) => `<a href="{up}color/${k}-${encodeURIComponent(x)}/"${x === c ? ' aria-current="page"' : ""}>${tape(x)}</a>`).join("")}</div></div></section><section><h2>다른 암장에서는</h2>${convTable(convRows(k, c))}</section>`), script: "shade.js" });
}
page("photo/index.html", { title: "한 문제만 켜는 카메라: 벽에서 내 문제 찾기 | 새벽", desc: "시작 홀드를 누르면 같은 색 홀드를 찾아 남겨, 섞여 있는 벽에서 한 문제만 보여 드려요. 카메라 화면과 사진은 친구에게 보낼 때만 기기 밖으로 나가요.",
  h1: "벽에서 한 문제만 켜기", lead: "한 문제는 같은 색 홀드로만 올라요. 사람이 없는 벽을 찍으면 더 잘돼요.", tabs: "color",
  body: `<section class="scene shot"><div class="pair" id="aim"><button type="button" class="btn" id="cam">카메라로 벽 비추기</button><label class="btn sub drop">벽 사진 고르기<input type="file" id="file" accept="image/*"></label></div><div class="mat said-on"><div id="verdict" aria-live="polite"><h2>연습용 벽이에요. 홀드를 눌러 보세요</h2></div><p id="route" hidden>저절로 이은 길이에요. 실제 푸는 방법은 아니에요.</p></div><div class="stage"><canvas id="cv" width="1000" height="620" tabindex="0" role="application" aria-label="벽 화면. 홀드를 누르면 같은 색 홀드를 찾아 남겨요. 키보드로는 화살표로 홀드를 옮겨 다니고 엔터를 누르세요. Shift와 화살표를 함께 누르면 조금씩 옮겨요"></canvas><canvas id="man" aria-hidden="true"></canvas><i id="dot" hidden></i></div><div class="mat"><div class="acts"><button type="button" class="btn sub" id="more" aria-pressed="false" hidden>빠진 홀드 더하기</button><button type="button" class="btn sub" id="all" hidden>처음부터 다시</button></div><button type="button" class="btn sub wide" id="send" hidden>친구에게 보내기</button><label class="field" id="width" hidden><span>비슷한 색도 켜기 (왼쪽은 적게, 오른쪽은 많이)</span><input type="range" id="wide" min="0.6" max="1.8" step="0.1" value="1"></label><p>카메라 화면과 사진은 친구에게 보낼 때만 기기 밖으로 나가요.</p></div><details class="fold where"><summary><span>지금 있는 암장 <b id="where"></b></span></summary><div><div id="here">${chips(graded.map(([k, b]) => [k, b.name]), "", "지금 있는 암장")}</div></div></details></section><p id="find"></p><section class="card level"><div class="field"><b>벽에서 본 표시는 내 수준일까요?</b><div id="palette">${tapes(colorNames(grades.brands.seoulforest), null, "난이도 표시의 색")}</div><div id="level" aria-live="polite"></div></div></section><section class="fact"><b>0<small>/223</small></b>${wallFact}</section>`, script: "photo.js" });

page("crew/index.html", { title: "실력이 달라도 같이 갈 암장 찾기 | 새벽", desc: "출발역과 푸는 색이 제각각이어도 모두 풀 문제가 있는 서울 암장을 찾아 드려요.",
  h1: "다 같이 어느 암장에 갈까요?", lead: "모두 풀 문제가 있고 덜 먼 곳을 골라 드려요.",
  body: cols(`<section class="face"><label class="field line"><b>가는 날</b><input type="date" id="date"></label><p id="day-text" class="note"></p><div class="head"><h2>같이 갈 사람</h2><span id="many" class="meta"></span></div><ul id="members" class="people" hidden></ul><button type="button" class="btn sub wide" id="more">같이 갈 사람 넣기</button>
<form id="add" class="group" hidden><div class="pair"><label class="field"><b>이름 <small>비워도 돼요</small></b><input name="who" maxlength="12" autocomplete="off" placeholder="예: 지우"></label><label class="field"><b>출발역</b><input name="station" list="st" autocomplete="off" placeholder="예: 강남"></label></div><div id="pick" class="pick"><div class="field"><b>자주 가는 암장</b>${chips(graded.map(([k, b]) => [k, b.name]), "theclimb", "자주 가는 암장")}</div><div class="field"><b>거기서 평소 푸는 색</b>${tapes(colorNames(grades.brands.theclimb), null, "평소 푸는 색")}</div></div><p class="note">넣은 이름과 역은 이 화면의 주소에만 남아요. 링크를 보내면 받은 사람도 봐요.</p><p class="err" role="alert"></p><div class="mat"><button class="btn wide">이 사람 넣기</button></div></form></section>`,
    `<section id="out" class="wait"><noscript><p>이 화면은 자바스크립트가 켜져 있어야 해요.</p></noscript></section>`), script: "crew.js" });

// 없는 주소. 어느 깊이에서 열려도 모양이 나오게 맨 위 주소부터 적는다.
page("404.html", { title: "없는 화면 | 새벽", desc: "찾는 화면이 없어요.", root: SITE ? `${new URL(SITE).pathname.replace(/\/$/, "")}/` : "/",
  h1: "이 주소에는 화면이 없어요", lead: "주소가 바뀌었거나 잘못 적혔을 수 있어요.", body: links([["{up}", "오늘 갈 암장 보기"], ["{up}gyms/", `서울 암장 ${gyms.length}곳 모두 보기`]]), foot: "" });

const brandList = Object.entries(grades.brands).filter(([k]) => k !== "parkjongno");
page("gyms/index.html", { title: `서울 클라이밍장 ${gyms.length}곳 | 새벽`, desc: "더클라임, 서울숲클라이밍, 피커스, 클라이밍파크, 손상원, 신촌담장의 서울 지점과 가까운 역.",
  back: ["find/", "암장 찾기"], h1: `서울 암장 ${gyms.length}곳`, lead: "누르면 난이도 색과 새 문제 나오는 날을 볼 수 있어요.",
  body: `<div class="halls">${links([["{up}find/", "조건으로 찾기"], ["{up}vs/", "암장 비교하기"]])}${brandList.map(([k, b]) => `<section><h2>${b.name}</h2><ul class="list">${gyms.filter((g) => g.brand === k).map((g) => gymRow(g, { up: "{up}", color: start(g) })).join("")}</ul></section>`).join("")}</div>`, script: "list.js", foot: "color" });

// 암장 정보. AI가 한 말은 SHOW개까지 펼쳐 두고 나머지는 접는다.
const SHOW = 3;
for (const g of gyms) {
  const b = grades.brands[g.key], src = G.gyms.find((x) => x.id === g.id), p = g.plan, notice = p?.origin ?? noticeOf(src)[1];
  const mine = gen?.answers.filter((a) => a.brands.some((x) => x.gyms.includes(g.id) || only[x.id] === g.id)) ?? [], read = gen?.cites?.[g.id] ?? [], told = wants(g);
  const byWeek = gen ? [...new Set(gen.answers.map((a) => a.week))].sort().map((w) => [w, mine.filter((a) => a.week === w).length]) : [], top = Math.max(1, ...byWeek.map((x) => x[1]));
  const evidence = citeList([p && dayReason(g), !p && g.every && [g.every, `문제가 ${cycle(g.every.v)} 바뀜<br><small>${heard(g.every)}</small>`], g.feel && [g.feel, `${g.feel.v < 0 ? "쉬운" : "어려운"} 난이도<br><small>${heard(g.feel)}</small>`], g.paid && [g.paid, `일일권<br><small>${heard(g.paid)}</small>`], ...reasonList(g, told.map((w) => w.key))].filter(Boolean));
  page(`gym/${g.id}/index.html`, { title: `${g.name} 난이도 색과 새 문제 나오는 날 | 새벽`, desc: `${g.name}의 난이도 색 순서, ${g.station}역에서 가는 길, 새 문제 나오는 날.`,
    back: ["find/", "암장 찾기"], h1: g.name, lead: `${g.station}역 근처${g.addr ? `, ${place(g.addr)}` : ". 자세한 주소는 지도에서 확인하세요"}. ${link(srcUrl(src), "지점 안내")}`,
    body: cols(`<section class="scene" id="sum" data-id="${g.id}"><div class="facts-on" id="facts">${gymFacts(g, { color: start(g), news: p && `매주 ${dayText(p.days)}` })}</div><div class="go">${btn(mapUrl(g.name), "길 찾기", "btn")}<div class="pair">${btn(notice, "공지 보기", "text")}<button type="button" class="text" id="cal">달력에 넣기</button>${btn(`{up}vs/#${g.id}`, "암장 비교하기", "text")}${b.colors.length ? btn(`{up}photo/#${g.id}`, "한 문제만 켜기", "text") : ""}</div></div></section>
<section class="face" id="this-week"${g.days ? "" : " hidden"}><div class="field"><b>이번 주 벽</b><ul class="week" id="week">${MON.map((w) => { const n = sinceDay(g.days, w); return `<li${n === 0 ? ' class="hot"' : ""}><small>${DAY[w]}</small>${hold(start(g), n)}</li>`; }).join("")}</ul></div><p class="note" id="week-note">${g.days ? `${p.answers ? "AI 답변" : "지점 안내"}대로라면 ${dayText(g.days)}에 새 문제가 나와요. ` : ""}흰 가루(초크)가 많을수록 오래된 문제예요.</p></section>`,
    `<section><h2>쉬운 색부터 어려운 색까지</h2><div class="card">${b.colors.length ? `${sign}<div class="tapes" id="order">${colorNames(b).reverse().map((c) => `<a href="{up}color/${g.key}-${encodeURIComponent(c)}/">${tape(c)}</a>`).join("")}</div><p class="note">테두리가 있는 색이 내가 처음 풀 색이에요. 누르면 다른 암장의 색이 나와요.${b.caveat ? `<br>${b.caveat}` : ""}</p>` : `<p>색 순서 자료가 아직 부족해요. ${link(b.hintUrl, b.hint)}</p>`}</div></section>
<section><h2>AI가 이 암장을 두고 한 말</h2>${evidence.length ? `<div class="card">${p?.older ? `<p>${p.older} 말이 바뀌었으니 공지를 확인하세요.</p>` : ""}${evidence.slice(0, SHOW).join("")}</div>` : `<p>최근 ${weeks}주 답변에서 이 지점을 설명한 말은 없었어요.</p>`}${gen ? `<div class="folds">${evidence.length > SHOW ? fold(`AI가 한 말 ${evidence.length - SHOW}개 더 보기`, evidence.slice(SHOW).join("")) : ""}${fold(`최근 ${weeks}주 AI 답변 ${gen.answers.length}개 중 ${mine.length}개에 이름이 나왔어요`, `<ul class="bars">${byWeek.map(([w, n]) => `<li><b>${n}</b><i style="--v:${n / top}"></i><small>${Number(w.slice(5, 7))}월<wbr> ${Number(w.slice(8))}일</small></li>`).join("")}</ul><p class="note">${link(`${GR}/c/${gen.category}`, "GenRank.com")}이 매주 물은 답변 ${gen.answers.length}개 가운데 이 지점 이름이 나온 수예요. 암장의 순위나 품질이 아니에요.</p>${askedBy()}`)}${read.length ? fold(`AI가 근거로 든 글 ${read.length}개`, `<p class="note">제목에 이 지점 이름이 있는 글이에요. 오래된 글일 수 있으니 날짜를 확인하세요.</p>${read.map((c) => `<p>${link(c.url, esc(c.title))}<br><small>${esc(c.ai)}, ${week(c.week)}, ${link(`${GR}/q/${c.q}`, `질문 “${esc(qText(c.q))}”`)}</small></p>`).join("")}`) : ""}</div>` : ""}</section>
<section><h2>다녀왔다면 알려 주세요</h2><div id="ask"></div><div class="card parts"><div id="visit" class="group"></div><div class="group"><label class="field"><b>새 문제가 나온 날</b><input type="date" id="set"></label><p class="note">${p ? "벽에 붙은 날짜를 적으면 이 날짜로 계산해요." : "벽에 붙은 날짜를 적으면 세팅판에도 나와요."} <span data-keeps>이 기기에만 저장돼요.</span></p></div>${b.colors.length ? `<div id="felt" class="group"></div>` : ""}</div></section>`, "even"), script: "gym.js" });
}

fs.writeFileSync(path.join(dist, "data.js"), `export const { measured, total, dayAsk, grades, gyms, subway, closed, wants } = ${JSON.stringify({ measured: gen?.week ?? null, total, dayAsk: setAsked[0] ? qHref(setAsked[0]) : null, grades: { brands: grades.brands }, gyms, subway, closed: G.closed, wants: WANTS.map(({ key, label }) => ({ key, label })) }).replace(/</g, "\\u003c")};\n`);
// 휴대폰이 받을 양을 줄이려고, 한 줄을 다 쓰는 설명과 들여쓰기는 배포본에서 뺀다. 코드는 바꾸지 않는다.
const slim = (s) => s.replace(/^\s*\/\/.*\n/gm, "").replace(/^[ \t]+/gm, "");
for (const f of ["core.js", "names.js", "strangers.js", "answers.js", "parts.js", "ui.js", "home.js", "color.js", "swap.js", "shade.js", "find.js", "list.js", "climber.js", "wall.js", "fall.js", "photo.js", "ai.js", "crew.js", "gym.js", "vs.js", "lead.js"]) fs.writeFileSync(path.join(dist, f), slim(fs.readFileSync(path.join(root, "src", f), "utf8")));
fs.writeFileSync(path.join(dist, "style.css"), fs.readFileSync(path.join(root, "src/style.css"), "utf8").replace(/\/\*[^]*?\*\/\n?/g, "").replace(/^\s+/gm, ""));
fs.cpSync(path.join(root, "src/font"), path.join(dist, "font"), { recursive: true });
fs.writeFileSync(path.join(dist, "holds.svg"), holdsSvg());
if (fs.existsSync(path.join(root, "src/og.png"))) fs.copyFileSync(path.join(root, "src/og.png"), path.join(dist, "og.png"));
if (fs.existsSync(path.join(root, "src/og"))) fs.cpSync(path.join(root, "src/og"), path.join(dist, "og"), { recursive: true });
fs.writeFileSync(path.join(dist, "robots.txt"), `User-agent: *\nAllow: /\n${SITE ? `Sitemap: ${SITE}/sitemap.xml\n` : ""}`);
if (SITE) fs.writeFileSync(path.join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${esc(encodeURI(u))}</loc></url>`).join("")}</urlset>`);
console.log(`${urls.length}쪽을 만들었습니다${gen ? ` (GenRank ${gen.week})` : " (GenRank 데이터 없음)"}`);
