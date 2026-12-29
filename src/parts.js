// 화면 조각. 만드는 쪽(scripts/build.mjs)과 브라우저가 같은 함수를 써서 모든 화면이 같은 모양이 된다.
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const DAY = "일월화수목금토";
export const dayText = (days) => days.map((d) => `${DAY[d]}요일`).join(", ");
export const dateText = (s) => { const [y, m, d] = s.split("-").map(Number); return `${y}년 ${m}월 ${d}일`; }; // 날짜는 어디서나 이 모양
// 근거의 수에는 늘 분모와 기간을 붙인다. total: { n: 모은 답변 수, weeks: 몇 주치인지 }. 빌드와 브라우저가 처음에 한 번 넣는다.
let total = null;
export const countBy = (t) => { total = t; };
// h: 수(분모는 모은 답변 전체) 또는 { n, of, brand } (분모는 그 지점, brand면 그 브랜드를 말한 답변). 나머지가 아니라고 말한 것은 아니므로 비율로 바꾸지 않는다.
export const ofAll = (h) => { const { n, of = total?.n, brand } = typeof h === "number" ? { n: h } : h; return `${h.of ? `이 ${brand ? "브랜드를" : "지점을"} 말한 ` : ""}AI 답변 ${of ? `${of}개\u00a0중\u00a0` : ""}${n}개${total ? `, 최근\u00a0${total.weeks}주` : ""}`; }; // 수는 두 줄로 갈리지 않게 붙는 빈칸을 쓴다
export const josa = (w, a, b) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? a : b);
export const mapUrl = (name) => `https://map.naver.com/p/search/${encodeURIComponent(name)}`;
const out = (href) => (/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : "");
export const link = (href, text) => `<a href="${esc(href)}"${out(href)}>${text}</a>`;
export const btn = (href, text, cls = "btn sub") => `<a class="${cls}" href="${esc(href)}"${out(href)}>${text}</a>`;

export const tape = (c) => `<span class="tape" data-c="${c}">${c}</span>`;
// 홀드 하나. 난이도는 홀드의 색이 아니라 옆에 붙은 표시의 색이다.
// n: 새 문제가 나온 지 며칠인지. 흰 초크가 그만큼 묻고, 모르면(null) 속을 비운다.
export const hold = (color, n = 0) => `<i class="hold${n == null ? " unk" : ""}"${color ? ` data-c="${color}"` : ""} style="--age:${Math.min(n ?? 0, 6)}" aria-hidden="true"></i>`;

// 새 문제가 나오는 날을 누가 말했는지. 줄마다, 그리고 첫 화면의 답 바로 옆에 붙인다.
export const basis = (g, mine) => (mine ? "내가 적은 날짜" : g.plan ? g.plan.answers ? ofAll(g.plan.heard ?? g.plan.answers) : "지점 안내에서 확인" : g.every ? ofAll(g.every) : "");

// 첫 화면의 벽 한 장면. 요일로 셈한 날수만큼 홀드에 흰 초크를 묻힌 그림이고, 실제 벽이 아니다.
export const SHAPES = ["M-15-6C-12-16 8-17 14-8S13 13 2 14-18 5-15-6Z", "M-17 2C-17-9-5-10 3-11S18-4 16 5 4 11-4 11-17 11-17 2Z", "M-9-13C0-18 9-12 12-3S9 15-1 14-13 5-13-3-13-10-9-13Z", "M-18 6C-14-7-5-13 5-11S20 2 16 8-20 15-18 6Z"];
const ROUTE = [[170, 226], [226, 216], [166, 150], [224, 118], [176, 88], [236, 62], [198, 26]]; // 내가 먼저 풀 문제
const REST = [[22, 40], [62, 78], [30, 122], [82, 24], [96, 134], [48, 176], [104, 196], [20, 224], [128, 60], [290, 30], [334, 62], [368, 24], [300, 104], [352, 120], [276, 160], [330, 172], [372, 196], [292, 222], [344, 230], [70, 236]];
const grip = ([x, y], i, n, cls = "") => `<g class="grip ${cls}" transform="translate(${x} ${y}) rotate(${(i * 47) % 360}) scale(${cls ? 1.12 : 0.8 + (i % 3) * 0.12})"><path d="${SHAPES[i % 4]}"/>${n ? `<g class="chalk" opacity="${(Math.min(n, 6) * 0.15).toFixed(2)}"><path d="M-11-3C-8-10 3-11 9-6S9 3 3 2-13 4-11-3Z"/><path d="M-8 6l13 2M-3 10l7-1M9-1l4 5"/><circle cx="18" cy="-10" r="1.8"/><circle cx="-17" cy="12" r="1.4"/><circle cx="-13" cy="-13" r="1.1"/></g>` : `<circle class="bolt" r="2"/>`}</g>`;
// 난이도 표시. 한 문제의 시작 홀드 옆에 붙는다. 켜진 문제의 홀드는 난이도와 상관없는 색(--lit)으로 그린다.
const strip = ([x, y], c, k = 1) => (c ? `<rect class="strip-t" data-c="${c}" x="${-13 * k}" y="${-4.5 * k}" width="${26 * k}" height="${9 * k}" transform="translate(${x} ${y}) rotate(-14)"/>` : "");
// 비교표와 후기의 답이 갈린 까닭. split: convert 결과의 칸, src: 후기를 옮긴 글
export const splitText = ({ table, review }, src) => `비교표는 ${table}, ${src ? link(src, "후기") : "후기"}는 ${review}이라고 해요. 쉬운 쪽을 권해요.`;
export const wallArt = (color, colors, n) => { const rest = colors.filter((c) => c !== color); return `<svg viewBox="0 75 390 155" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="nuts" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="13" cy="13" r="1.3"/></pattern></defs><path class="p1" d="M-400 0H118L142 250H-400Z"/><path class="p2" d="M118 0H284L262 250H142Z"/><path class="p3" d="M284 0H790V250H262Z"/><path fill="url(#nuts)" class="nuts" d="M-400 0H790V250H-400Z"/>
${REST.map((p, i) => grip(p, i, n) + (i % 3 ? "" : strip([p[0], p[1] + 19], rest[(i / 3) % (rest.length || 1)]))).join("")}${ROUTE.map((p, i) => grip(p, i + 1, n, n == null ? "mine unk" : "mine")).join("")}${strip([150, 129], color, 1.25)}${strip([238, 97], color, 1.25)}<g class="body"><path d="M199 160 180 163 168 148M199 160l21-14 4-25M199 160l-3 34M196 194l-22 5-3 25M196 194l22-3 8 23"/><circle cx="201" cy="139" r="11"/></g></svg>`; };
// 날짜와 순서를 무엇으로 셈했는지. href: 요일을 물은 GenRank.com 질문. 목록마다 그 위에 한 번만 붙인다.
export const dayBy = (what, href) => `${what} ${href ? `${link(href, "GenRank.com 질문")}에 AI가 답한` : "AI 답변 속"} 요일로 새벽이 셈했어요.`;
// 이 기기에 남기는 것 곁에 적는 말. 저장을 막은 브라우저에서는 ui.js가 바꿔 넣는다.
let kept = "이 기기에만 저장돼요.";
export const keepBy = (t) => { kept = t; };
// 주소의 "서울 구로구"가 두 줄로 갈리지 않게
export const place = (addr) => addr.replace(" ", "\u00a0");
// AI가 말한 요일이 맞았는지 묻는 한 줄. v: 이 기기에 남긴 답(1 맞음, -1 다름, 0 아직). 첫 화면의 벽과 암장 화면이 같이 쓴다.
export const askRow = (v = 0) => `<div class="ask-row" role="group" aria-label="AI의 말이 맞았는지">${v ? `<p><b>${v > 0 ? "AI의 말이 맞았어요" : "AI의 말과 달랐어요"}</b><br>내가 확인함, 이 기기의 기록</p><button type="button" class="btn sub" data-check="0">되돌리기</button>` : `<p>오늘 다녀왔다면<br><b>AI의 말이 맞았나요?</b><br><small>${kept}</small></p><button type="button" class="btn sub" data-check="1">맞았어요</button><button type="button" class="btn sub" data-check="-1">달랐어요</button>`}</div>`;
// 물어볼 수 있는 때: 오늘을 보고 있고, 세팅하는 날이 아니고, 요일을 AI가 말했을 때. 내가 적은 날짜로 셌으면 묻지 않는다.
export const canAsk = (g, wall, today = true) => today && !!g.plan?.answers && !!wall && !wall.mine && wall.n > 0;
// color: 처음 풀 색, colors: 그 암장의 색, wall: wallOn 결과(없으면 요일로 말한다), when: 가는 날을 부르는 말, on: 주소에 이을 날짜
export function scene(g, { up = "./", color, colors = [], wall, when = "", on = "", ask = null, instead, art = true } = {}) {
  const n = wall?.n ?? null, day = /^(오늘|내일)$/.test(when) ? when : `${when}에`, set = `<b>새 문제</b>`;
  const news = n === 0 ? `${when === "오늘" || when === "내일" ? when : `${when}은`} 세팅하는 날이래요. 못 쓰는 벽이 있을 수 있어요.` : n != null ? (when === "오늘" ? `${ago(n)}에 ${set}가 나왔을 거예요.` : `${day} 가면 ${ago(n)}에 나온 ${set}일 거예요.`) : !when && g.days ? `매주 ${dayText(g.days)}에 ${set}가 나온다고 해요.` : g.every ? `${cycle(g.every.v)} ${set}가 나온대요. 나온 날은 몰라요.` : `${set}가 나온 날은 아직 몰라요.`, from = n != null || (!when && g.days) ? g : { every: g.every }, by = basis(from, wall?.mine), src = !wall?.mine && (from.plan?.said ?? from.every)?.href; // 요일을 쓰지 않을 때는 요일의 근거도 적지 않는다
  return `<div class="say"><h2>${esc(g.name)}</h2><p>${news}${color ? `<br>${tape(color)} 표시부터 풀어 보세요.` : ""}</p>${by ? `<p class="tags">${src ? link(src, `근거: ${by}`) : `<i>${by}</i>`}</p>` : ""}${instead ? `<button type="button" class="btn sub instead" data-instead="${instead.g.id}"><span>대신 <b>${esc(instead.g.name)}</b> 보기</span><small>${ago(instead.wall.n)} 새 문제${instead.min ? `, 지하철 ${instead.min}분` : ""}</small></button>` : ""}</div>${art ? wallArt(color, colors, n) : ""}<div class="mat">${art ? `<p>${n == null ? "그림이에요. 실제 벽이 아니에요." : "그림이에요. 흰 가루(초크)가 많을수록 오래된 문제예요."}</p>` : ""}${ask == null ? "" : askRow(ask)}<div class="acts">${btn(`${up}gym/${g.id}/${on && `#${on}`}`, `<span class="sr">${esc(g.name)} </span>자세히 보기`, "btn")}</div></div>`;
}

// 색 통역 카드. r: convert 결과. 받은 사람도 같은 답을 보도록 내 체감은 넣지 않는다.
export const swapText = (a, c, b, r) => (r.match ? `${a} ${c}${josa(c, "은", "는")} ${b}에서 ${[r.match, ...r.also].join("이나 ")}` : r.beyond === "hard" ? `${a} ${c}${josa(c, "은", "는")} ${b}의 가장 어려운 색보다 위` : `${a} ${c}${josa(c, "은", "는")} ${b}의 가장 쉬운 ${r.start}보다 아래`);
// 오래된 자료를 보여 줄 때 알리는 말. 아무 화면에나 <p data-late hidden></p>를 두면 ui.js가 채우고 보여 준다.
export const lateText = ({ days }) => `새 주를 아직 받지 못해 ${days}일 전 자료예요.`;
// 무엇을 보고 맞춘 색인지
export const matchBy = (r) => (r.only ? "비교표에 없는 색이라 방문 후기만 보고 맞췄어요." : r.split ? "비교표와 방문 후기가 달라서 더 쉬운 색을 골랐어요." : "클라이머들이 채운 비교표로 맞춘 대략이에요.");
export const swapCard = (a, c, b, r) => `<div class="swap" role="img" aria-label="${esc(swapText(a, c, b, r))}"><p data-c="${c}"><small>${a}</small><b>${c}</b></p>${(r.match ? [r.match, ...r.also] : [r.start]).map((x) => (x ? `<p data-c="${x}"><small>${b}</small><b>${x}</b>${r.match ? "" : "<small>가장 쉬운 색보다 아래</small>"}</p>` : `<p><small>${b}</small><b>없음</b><small>가장 어려운 색보다 위</small></p>`)).join("")}</div>`;

// 고르기 단추 묶음. items: [값, 글자(HTML)]. 순서처럼 보기만 바꾸는 것은 sorts, 내용을 고르는 것은 chips를 쓴다.
export const sorts = (items, on) => chips(items, on, "순서", "sorts");
export const chips = (items, on, name, cls = "chips") => `<div class="${cls}" role="group" aria-label="${name}">${items.map(([v, t]) => `<button type="button" class="chip" data-v="${esc(v)}" aria-pressed="${[].concat(on).includes(v)}">${t}</button>`).join("")}</div>`;
export const tapes = (colors, on, name) => `<div class="tapes" role="group" aria-label="${name}">${[...colors].reverse().map((c) => `<button type="button" data-v="${c}" aria-pressed="${c === on}">${tape(c)}</button>`).join("")}</div>`;

export const ago = (n) => (n ? `${n}일 전` : "오늘");
export const stop = (s) => (s.endsWith("역") ? s : `${s}역`); // "서울역"은 그대로
export const trip = (min) => (min == null ? "" : min ? `지하철 ${min}분` : "출발역 근처");

// 암장 한 줄. 어디서든 누르면 암장 정보로 간다.
// g: 암장, color: 처음 풀 색, many: 여러 사람이 볼 때(풀 색은 사람마다 아래에 적는다), wall: wallOn 결과, day: 그날을 부르는 말, on: 가는 날(암장 화면까지 이어진다), tags: 이름표, more: 줄 아래에 붙는 것
export function gymRow(g, { up = "./", color, wall, min, many, day = "오늘", on = "", tags = [], more = "" } = {}) {
  const n = wall?.n;
  return `<li class="gym" data-id="${g.id}"><a class="gym-link" href="${up}gym/${g.id}/${on && `#${on}`}"><span class="tile">${hold(many ? "" : color, n ?? null)}</span><span class="gym-main"><b>${esc(g.name)}</b><span class="gym-at">${many ? "" : color ? `<span>난이도 ${tape(color)}부터</span>` : `<span class="meta">색 자료 없음</span>`}<span class="meta">${g.station}역${min == null ? "" : min ? `까지 ${min}분` : ", 바로 근처"}</span></span>${tags.length ? `<span class="tags">${tags.map((t) => `<i>${t}</i>`).join("")}</span>` : ""}</span>${
    n == null ? "" : `<span class="gym-new${n ? "" : " hot"}"><small>${n ? "새 문제" : day}</small><b>${n ? ago(n) : "세팅"}</b></span>`}</a>${more}</li>`;
}

// AI가 한 말. 인용, AI 이름, 측정 주, 질문 링크가 늘 같은 순서로 붙는다.
export const cite = (f, head = "") => `<figure class="cite">${head ? `<b>${head}</b>` : ""}<blockquote>“${esc(f.quote)}”</blockquote><figcaption>${esc(f.ai)}${f.week ? `, ${f.week}` : ""}<br>${link(f.href, f.q ? `질문 “${esc(f.q)}”` : "안내 보기")}</figcaption></figure>`;
// 표의 칸처럼 좁은 자리에 붙이는 근거. 수를 누르면 그 질문이 열린다. what: 낭독기에 읽어 줄 "어디의 무엇"
export const cited = (h, what) => (h?.href && h.n ? `<br><small>${link(h.href, `<span class="sr">${esc(what)}, </span>${h.brand ? "브랜드\u00a0" : ""}답변 ${h.of ? `${h.of}개\u00a0중\u00a0` : ""}${h.n}개`)}</small>` : "");
// 한 번 나온 말인지, 여러 AI가 되풀이한 말인지. h: weigh 결과
export const heard = (h) => `${ofAll(h)}${h.ais > 1 ? `, AI ${h.ais}종류` : ""}`;
// 근거의 수를 그대로 GenRank.com 질문으로 가는 링크로 만든다. 수를 적는 자리는 모두 이것을 쓴다. h: { n, of, href }
export const linked = (h) => (h?.href ? link(h.href, ofAll(h)) : ofAll(h));
export const cycle = (v) => (v === 1 ? "매주" : `${v}주마다`);
export const fold = (title, body, open = false) => `<details class="fold"${open ? " open" : ""}><summary>${title}</summary><div>${body}</div></details>`;
export const facts = (rows) => `<dl class="facts">${rows.filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;

// 색 비교 결과 표. rows: [암장 이름, convert 결과, 내 체감을 넣었는지]
export const convTable = (rows) => `<table class="conv"><thead><tr><th scope="col">암장</th><th scope="col">쉬운 색</th><th scope="col">처음 풀 색</th><th scope="col">어려운 색</th></tr></thead><tbody>${rows.map(([name, r, felt]) => `<tr><th scope="row">${name}${felt ? "<small>내 체감 반영</small>" : ""}</th>${
  r.match ? `<td>${r.warmup ? tape(r.warmup) : "–"}</td><td>${[r.match, ...r.also].map(tape).join(" ")}</td><td>${r.project ? tape(r.project) : "–"}</td>`
    : `<td colspan="3">${r.beyond === "hard" ? "가장 어려운 색보다 위예요" : `가장 쉬운 ${tape(r.start)}부터`}</td>`}</tr>`).join("")}</tbody></table>`;

// 이번 주 세팅판. 가로는 요일, 세로는 암장이고 칸마다 홀드가 하나씩 붙는다. 새 문제가 나온 날은 깨끗하고 날이 갈수록 초크가 묻는다.
// rows: [{ g, color, min, week: 날마다 wallOn 결과 }], days: 날짜 일곱, at: 고른 날, on: 고른 암장, to: 암장 주소에 이을 날짜
// 만들 때는 여는 날을 모르니 days를 비운다. 그러면 월요일부터 일요일까지, 세팅하는 요일과 거기서 며칠 뒤인지를 적는다. 어느 날 열어도 맞는 말이다.
export const MON = [1, 2, 3, 4, 5, 6, 0];
export const sinceDay = (days, w) => (days?.length ? Math.min(...days.map((d) => (w - d + 7) % 7)) : null);
const weekday = (d, i) => (i ? DAY[d.getDay()] : "오늘");
export const dayButton = (d, i, at) => `<button type="button" data-day="${i}" aria-pressed="${i === at}"><span>${weekday(d, i)}${i ? '<span class="sr">요일</span>' : ""}</span> <small>${d.getDate()}<span class="sr">일</span></small></button>`;
export const weekBoard = (rows, { up = "./", days, at = 0, on = "", to = "" } = {}) => `<div class="board-days" role="row"><span role="columnheader" class="board-name">암장</span>${Array.from({ length: 7 }, (_, i) => `<span role="columnheader">${days ? `<span class="day-label${i === at ? " now" : ""}"><span>${weekday(days[i], i)}</span> <span>${days[i].getDate()}</span></span>${dayButton(days[i], i, at)}` : `<span class="day-label fixed">${DAY[MON[i]]}<span class="sr">요일</span></span>`}</span>`).join("")}</div>${rows.map((r) => boardRow(r, { up, days, at, on, to })).join("")}`;
function boardRow({ g, color, min, week = [] }, { up, days, at, on, to }) {
  const cell = (i, body, name) => `<button type="button" class="cell${week[i]?.n === 0 ? " hot" : ""}" data-gym="${g.id}" data-at="${i}" tabindex="${g.id === on && i === at ? 0 : -1}"${days ? ` aria-label="${name}, ${g.name}, ${weekday(days[i], i)} ${days[i].getDate()}일"` : ""}>${body}</button>`;
  if (!days) week = MON.map((w) => { const n = sinceDay(g.days, w); return n == null ? null : { n }; });
  const known = week.some(Boolean), here = (i) => (g.id === on && i === at ? ' aria-selected="true"' : "");
  const cells = known ? Array.from({ length: 7 }, (_, i) => { const n = week[i]?.n ?? null, say = n == null ? "모름" : n ? `${n}일 ${days ? "전" : "뒤"}` : "새 문제", body = `${hold("", n)}<small>${say}</small>`; return days ? `<div role="gridcell"${here(i)}${i === at ? ' class="now"' : ""}>${cell(i, body, n ? `${say} 새 문제` : n === 0 ? "새 문제가 나오는 날" : say)}</div>` : `<div role="gridcell"><span class="cell${n === 0 ? " hot" : ""}">${body}</span></div>`; }).join("")
    : `<div role="gridcell" aria-colspan="7"${here(at)} class="no-day">${cell(at, `${hold("", null)}<span>세팅 요일을 몰라요</span>`, "세팅 요일을 몰라요")}${g.notice ? link(g.notice, "공지 보기") : ""}</div>`;
  return `<div class="board-row" role="row"><div role="rowheader" class="board-name"><a href="${up}gym/${g.id}/${to}"><b>${esc(g.name)}</b><span class="meta">${color ? `<span>${tape(color)}부터</span>` : ""}<span>${min == null ? `${g.station}역` : min ? `지하철 ${min}분` : "바로 근처"}</span></span></a></div>${cells}</div>`;
}

// 내 정보. 색과 출발역은 머리의 이 단추 한 곳에서만 바꾼다.
export const meBar = ({ name, color, station, first }) => `<button type="button">${first ? "<span>처음이에요</span>" : `<span class="me-gym">${name}</span>${tape(color)}`}${station ? `<b>${stop(station)}</b>` : ""}<u>바꾸기</u></button>`;
// 암장 화면의 정보표. 빌드가 그린 것과 브라우저가 고쳐 그린 것의 줄 수가 같아야 화면이 흔들리지 않는다.
export const gymFacts = (g, { color, news, by, way, last, split, src }) => facts([
  ["처음 풀 색", color ? `${tape(color)} 표시부터${split ? `<br><small>${splitText(split, src)}</small>` : ""}` : "색 자료가 부족해요"],
  ["새 문제", news ? `<b>${news}</b><br><small>${by ?? `${g.plan.answers ? `AI가 말한 요일이에요. ${linked({ n: g.plan.answers, ...g.plan.heard, href: g.plan.said.href })}` : `지점 안내에 매주 ${dayText(g.plan.days)}이라고 나와요.`}`}</small>` : g.every ? `요일은 몰라요<br><small>${cycle(g.every.v)} 바뀐대요. ${linked(g.every)}<br><a href="#set">새 문제가 나온 날 적기</a></small>` : `나오는 요일을 아직 몰라요<br><small>공지를 보거나, 다녀왔다면 <a href="#set">나온 날을 적어 주세요</a></small>`],
  ["지난번", last ?? ""],
  ["난이도", g.feel ? `${g.feel.v < 0 ? "쉬운 편" : "어려운 편"}<br><small>AI의 말이에요. ${linked(g.feel)}</small>` : ""],
  ["가는 시간", way ?? ""],
  ["일일권", g.pass ? `${g.pass}<br><small>AI의 말이에요. ${linked(g.paid)}</small>` : ""],
].filter(([, v]) => v));

// 색 비교표의 높이. 같은 높이가 비슷한 난이도라는 약속은 지키면서, 한 칸짜리 색도 손가락으로 누를 수 있게(44) 줄마다 높이를 늘린다. rungs(brands)[줄] = 위에서부터의 거리
export function rungs(brands, rows = 32) {
  const y = [0], blocks = brands.flatMap((b) => b.colors);
  for (let r = 0; r < rows; r++) y.push(Math.max(y[r] + 16, ...blocks.filter(([, , z]) => z === r).map(([, a]) => y[a] + 46)));
  return y;
}
