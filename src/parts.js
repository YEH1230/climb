// 화면 조각. 만드는 쪽(scripts/build.mjs)과 브라우저가 같은 함수를 써서 모든 화면이 같은 모양이 된다.
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const DAY = "일월화수목금토";
export const dayText = (days) => `${days.map((d) => DAY[d]).join("·")}요일`;
export const josa = (w, a, b) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? a : b);
export const mapUrl = (name) => `https://map.naver.com/p/search/${encodeURIComponent(name)}`;
const out = (href) => (/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : "");
export const link = (href, text) => `<a href="${esc(href)}"${out(href)}>${text}</a>`;
export const btn = (href, text, cls = "btn sub") => `<a class="${cls}" href="${esc(href)}"${out(href)}>${text}</a>`;

export const tape = (c) => `<span class="tape" data-c="${c}">${c}</span>`;
// n: 새 문제가 나온 지 며칠인지. 흰 초크가 그만큼 묻고, 모르면(null) 속을 비운다.
export const hold = (color, n = 0) => `<i class="hold${n == null ? " unk" : ""}"${color ? ` data-c="${color}"` : ""} style="--age:${Math.min(n ?? 0, 6)}" aria-hidden="true"></i>`;

// 고르기 단추 묶음. items: [값, 글자(HTML)]. 순서처럼 보기만 바꾸는 것은 sorts, 내용을 고르는 것은 chips를 쓴다.
export const sorts = (items, on) => chips(items, on, "순서", "sorts");
export const chips = (items, on, name, cls = "chips") => `<div class="${cls}" role="group" aria-label="${name}">${items.map(([v, t]) => `<button type="button" class="chip" data-v="${esc(v)}" aria-pressed="${[].concat(on).includes(v)}">${t}</button>`).join("")}</div>`;
export const tapes = (colors, on, name) => `<div class="tapes" role="group" aria-label="${name}">${[...colors].reverse().map(([c]) => `<button type="button" data-v="${c}" aria-pressed="${c === on}">${tape(c)}</button>`).join("")}</div>`;

export const ago = (n) => (n === 0 ? "오늘" : n === 1 ? "하루 전" : `${n}일 전`);
export const stop = (s) => (s.endsWith("역") ? s : `${s}역`); // "서울역"은 그대로
export const trip = (min) => (min == null ? "" : min ? `지하철 ${min}분` : "출발역 근처");

// 암장 한 줄. 어디서든 누르면 암장 정보로 간다.
// g: 암장, color: 처음 풀 색, rank: 여러 사람이 볼 때 색 대신 붙는 순위, wall: wallOn 결과, day: 그날을 부르는 말, on: 가는 날(암장 화면까지 이어진다), tags: 이름표, more: 줄 아래에 붙는 것
export function gymRow(g, { up = "./", color, wall, min, rank, day = "오늘", on = "", tags = [], more = "" } = {}) {
  const n = wall?.n;
  return `<li class="gym" data-id="${g.id}"><a class="gym-link" href="${up}gym/${g.id}/${on && `#${on}`}">${rank ? `<span class="rank">${rank}</span>` : hold(color, n ?? null)}<span class="gym-main"><b>${esc(g.name)}</b><span class="gym-at">${rank ? "" : color ? `<span>${tape(color)}부터</span>` : `<span class="meta">색 자료 없음</span>`}<span class="meta">${g.station}역${min == null ? "" : min ? `까지 ${min}분` : ", 바로 근처"}</span></span>${tags.length ? `<span class="tags">${tags.map((t) => `<i>${t}</i>`).join("")}</span>` : ""}</span>${
    n == null ? "" : `<span class="gym-new${n < 2 ? " hot" : ""}"><small>새 문제</small><b>${n === 0 ? day : ago(n)}</b></span>`}</a>${more}</li>`;
}

// AI가 한 말. 인용, AI 이름, 측정 주, 질문 링크가 늘 같은 순서로 붙는다.
export const cite = (f, head = "") => `<figure class="cite">${head ? `<b>${head}</b>` : ""}<blockquote>“${esc(f.quote)}”</blockquote><figcaption>${esc(f.ai)}${f.week ? `, ${f.week}` : ""}<br>${link(f.href, f.q ? `질문 “${esc(f.q)}”` : "안내 보기")}</figcaption></figure>`;
// 한 번 나온 말인지, 여러 AI가 되풀이한 말인지. h: weigh 결과
export const heard = (h) => `AI 답변 ${h.n}개${h.n === 1 ? ", 한 번만 나온 말" : h.weeks > 1 ? `, AI ${h.ais}종류가 ${h.weeks}주에 걸쳐` : ""}`;
export const cycle = (v) => (v === 1 ? "매주" : `${v}주마다`);
export const fold = (title, body, open = false) => `<details class="fold"${open ? " open" : ""}><summary>${title}</summary><div>${body}</div></details>`;
export const facts = (rows) => `<dl class="facts">${rows.filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;

// 색 비교 결과 표. rows: [암장 이름, convert 결과, 내 체감을 넣었는지]
export const convTable = (rows) => `<table class="conv"><thead><tr><th scope="col">암장</th><th scope="col">몸풀기</th><th scope="col">이 색부터</th><th scope="col">도전</th></tr></thead><tbody>${rows.map(([name, r, felt]) => `<tr><th scope="row">${name}${felt ? "<small>내 체감 반영</small>" : ""}</th>${
  r.match ? `<td>${r.warmup ? tape(r.warmup) : "–"}</td><td>${[r.match, ...r.also].map(tape).join(" ")}</td><td>${r.project ? tape(r.project) : "–"}</td>`
    : `<td colspan="3">${r.beyond === "hard" ? "가장 어려운 색보다 위예요" : `가장 쉬운 ${tape(r.start)}부터`}</td>`}</tr>`).join("")}</tbody></table>`;

// 내 정보 막대. 색과 출발역은 여기 한 곳에서만 바꾼다.
export const meBar = ({ name, color, station, known, first }) => `<div class="me-now">${known ? `<p><span>${first ? "클라이밍이 처음" : `${name} ${tape(color)}`}</span>${station ? `<span>${stop(station)} 출발</span>` : ""}</p>` : `<p class="ask">평소 무슨 색을 푸세요?</p><small>지금은 ${station ? `${stop(station)}, ` : ""}${name} ${color} 기준이에요</small>`}</div><button type="button" class="btn sub">${known ? "바꾸기" : "내 색 고르기"}</button>`;
// 암장 화면의 정보표. 빌드가 그린 것과 브라우저가 고쳐 그린 것의 줄 수가 같아야 화면이 흔들리지 않는다.
export const gymFacts = (g, { color, news, by, way, last }) => facts([
  ["처음 풀 색", color ? `${tape(color)}부터` : "색 자료가 부족해요"],
  ["새 문제", news ? `<b>${news}</b><br><small>${by ?? `${g.plan.answers ? `AI 답변 ${g.plan.answers}개가 ${g.plan.whole ? "브랜드 전체를 두고 " : ""}매주 ${dayText(g.plan.days)}이라고 했어요.` : `지점 안내에 매주 ${dayText(g.plan.days)}이라고 나와요.`}`}</small>` : g.every ? `요일은 몰라요<br><small>AI 답변 ${g.every.n}개가 ${g.every.whole ? "브랜드 전체를 두고 " : ""}${cycle(g.every.v)} 바뀐다고 했어요. 새 문제가 <a href="#set">나온 날을 한 번 적으면</a> 그 뒤도 계산해 드려요.</small>` : `나오는 요일을 아직 몰라요<br><small>아래 공지를 보거나, 다녀왔다면 <a href="#set">나온 날을 적어 주세요</a></small>`],
  ["지난번", last ?? ""],
  ["난이도", g.feel ? `${g.feel.v < 0 ? "쉬운 편" : "어려운 편"}<br><small>AI 답변 ${g.feel.n}개 기준. ${g.feel.v < 0 ? "한 단계 위도 노려 보세요." : "한 단계 아래로 몸을 풀고 시작하세요."}</small>` : ""],
  ["가는 시간", way ?? ""],
  ["일일권", g.pass ? `${g.pass}<br><small>AI 답변 ${g.paid.n}개 기준. 바뀌었을 수 있어요.</small>` : ""],
].filter(([, v]) => v));
