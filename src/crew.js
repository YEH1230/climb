import { buildGraph, recommend, encodeCrew, decodeCrew, wallAge } from "./core.js";
import { el, tape, store } from "./ui.js";
const { grades, gyms, subway } = JSON.parse(document.getElementById("data").textContent);
const graph = buildGraph(subway), $ = (s) => document.querySelector(s), form = $("#add"), date = $("#date");
$("#st").append(...[...graph.stations.keys()].sort().map((s) => Object.assign(document.createElement("option"), { value: s })));
const local = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const sat = new Date(); sat.setDate(sat.getDate() + ((6 - sat.getDay() + 7) % 7)); date.value = local(sat);
let members = [], demo = false;
const ai = { view: null, note: "" };
async function loadAi() {
  const slow = setTimeout(() => { ai.note = "세팅 요일 자료가 늦게 오고 있습니다."; draw(); }, 4000);
  try {
    const r = await fetch("../ai.json", { signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw r.status;
    ai.view = await r.json(); ai.note = ""; $("#ai-err").hidden = true;
  } catch { ai.note = ""; $("#ai-err").hidden = false; }
  clearTimeout(slow); draw();
}
const valid = (m) => graph.stations.has(m.station) && grades.brands[m.brand]?.colors.some((c) => c[0] === m.color);
function read() {
  const o = decodeCrew(location.hash.slice(1));
  members = (o?.m ?? []).slice(0, 12).map(([name, station, brand, color]) => ({ name: String(name).slice(0, 12), station, brand, color })).filter(valid);
  if (/^\d{4}-\d\d-\d\d$/.test(o?.d)) date.value = o.d;
}
function save() { history.replaceState(null, "", members.length ? `#${encodeCrew({ d: date.value, m: members.map((m) => [m.name, m.station, m.brand, m.color]) })}` : location.pathname); draw(); }
function colors() {
  const bs = grades.brands[form.brand.value].colors;
  $("#colors").replaceChildren(...[...bs].reverse().map(([c], i) => { const l = el("label", "pick"), r = document.createElement("input"); r.type = "radio"; r.name = "color"; r.value = c; r.required = !i; l.append(r, tape(c)); return l; }));
}
async function copy(btn, text, done) { try { await navigator.clipboard.writeText(text); btn.textContent = done; } catch { prompt("길게 눌러 복사하세요", text); } }
function ics(row) {
  const d = date.value.replaceAll("-", ""), next = new Date(`${date.value}T12:00`); next.setDate(next.getDate() + 1);
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//saebyeok//KO", "BEGIN:VEVENT", `UID:${d}-${row.gym.id}@saebyeok`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${local(next).replaceAll("-", "")}`, `SUMMARY:${row.gym.name} 클라이밍`, `LOCATION:${row.gym.addr || row.gym.name}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = el("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" })); a.download = "climbing.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const fitText = (f) => f.match ?? (f.beyond === "hard" ? "풀 색 부족" : `${f.start}부터`);
function setting(gym) {
  let last; try { last = localStorage.getItem(`set:${gym.id}`); } catch {} // 날짜 글자 그대로
  const when = new Date(`${date.value}T12:00`);
  if (last && new Date(`${last}T12:00`) <= when) return `적어 둔 세팅일부터 ${Math.round((when - new Date(`${last}T12:00`)) / 864e5) + 1}일째 되는 날입니다.`;
  const mine = store.get("days", {})?.[gym.id], p = ai.view?.plan[gym.id];
  const say = (days) => { const n = wallAge(when.getDay(), days); return n === 0 ? "그날 새 문제가 나옵니다" : `${n === 1 ? "하루" : `${n}일`} 전에 나온 문제입니다`; };
  if (mine !== undefined) return `${say([mine])}(내가 확인한 ${"일월화수목금토"[mine]}요일 세팅).`;
  if (!p) return ai.note || "세팅 요일을 말한 자료가 아직 없습니다.";
  const link = Object.assign(el("a", "", p.from), { href: p.href, target: "_blank", rel: "noopener" });
  return el("span", "", `${p.days.map((d) => "일월화수목금토"[d]).join("·")}요일 세팅이라면 ${say(p.days)}. `, link, el("small", "", p.week ? ` ${p.week} 주, 확인된 일정은 아닙니다.` : ""));
}
function card(row) {
  const people = el("ul", "people", ...members.map((m, i) => { const f = row.fits[i], li = el("li", "", el("b", "", m.name), el("span", "", `${row.minutes[i]}분`)); li.append(f.match ? tape(f.match) : el("em", "", fitText(f))); if (f.warmup) li.append(el("small", "", "몸풀기"), tape(f.warmup)); return li; }));
  const map = Object.assign(el("a", "btn line", "길 찾기"), { href: `https://map.naver.com/p/search/${encodeURIComponent(row.gym.name)}`, target: "_blank", rel: "noopener" });
  const cal = el("button", "btn line", "달력에 넣기"); cal.type = "button"; cal.onclick = () => ics(row);
  const cp = el("button", "btn", "단톡방 글 복사"); cp.type = "button";
  cp.onclick = () => copy(cp, `${date.value} ${row.gym.name} 어때?\n${members.map((m, i) => `${m.name}: 지하철 약 ${row.minutes[i]}분, ${fitText(row.fits[i])}`).join("\n")}\n${location.href}`, "복사했습니다");
  const link = Object.assign(el("a", "", row.gym.name), { href: `../gym/${row.gym.id}/` });
  return el("li", "", el("h3", "", link), el("p", "", `${row.gym.station}역. 가장 먼 사람이 지하철로 약 ${row.max}분.`), people, row.short.length ? el("p", "note", `${row.short.join(", ")}님은 몸풀기나 도전할 색이 적습니다.`) : "", el("p", "", setting(row.gym)), el("div", "acts", cp, map, cal));
}
function draw() {
  $("#members").replaceChildren(...members.map((m, i) => { const x = el("button", "btn line small", "빼기"); x.type = "button"; x.setAttribute("aria-label", `${m.name} 빼기`); x.onclick = () => { members.splice(i, 1); save(); }; return el("li", "", el("b", "", m.name), ` ${m.station}역, ${grades.brands[m.brand].name} `, tape(m.color), " ", x); }));
  const out = $("#out");
  if (members.length < 2) {
    if (members.length) return out.replaceChildren(el("p", "note", "한 명 더 넣으면 결과가 나옵니다."));
    const ex = el("button", "btn line full", "예시 크루로 먼저 보기"); ex.type = "button";
    ex.onclick = () => { demo = true; members = [["지우", "신림", "theclimb", "파랑"], ["도윤", "잠실", "seoulforest", "노랑"], ["하린", "홍대입구", "peakers", "보라"]].map(([name, station, brand, color]) => ({ name, station, brand, color })); draw(); };
    return out.replaceChildren(el("p", "note", "두 명부터 결과가 나옵니다."), ex);
  }
  const { ranked, unknown } = recommend({ gyms, grades, graph, members }), wd = new Date(`${date.value}T12:00`).getDay();
  // 세팅 요일을 아는 곳은 벽이 새것일수록 앞으로 당긴다(하루에 2분꼴).
  const fresh = (g) => { const d = store.get("days", {})?.[g.id], n = wallAge(wd, d === undefined ? ai.view?.plan[g.id]?.days : [d]); return n === null ? 0 : (7 - n) * 2; };
  ranked.sort((a, b) => a.score - fresh(a.gym) - (b.score - fresh(b.gym)));
  const share = el("button", "btn full", "이 크루 링크 복사"); share.type = "button"; share.onclick = () => copy(share, location.href, "링크를 복사했습니다");
  out.replaceChildren(el("h2", "", demo ? "예시 크루가 같이 풀기 좋은 3곳" : "같이 풀기 좋은 3곳"), el("ol", "cards", ...ranked.slice(0, 3).map(card)), el("p", "note", `색 자료가 부족해 뺀 가까운 암장: ${unknown.map((u) => `${u.gym.name}(${u.max}분)`).join(", ")}`), el("p", "note", "시간은 정거장 2분, 환승 5분으로 셈한 대략입니다. 걷는 시간과 배차는 빠져 있습니다."), ...(demo ? [el("p", "note", "위에서 내 정보를 넣으면 예시는 사라집니다.")] : [share, el("p", "note", "받은 사람이 자기 정보를 넣으면 링크가 바뀝니다. 바뀐 링크를 다시 보내 주세요. 이름과 역은 서버로 가지 않고 링크 안에만 있습니다.")]));
}
form.brand.onchange = colors;
form.onsubmit = (e) => {
  e.preventDefault();
  const m = { name: form.elements.name.value.trim(), station: form.station.value.trim().replace(/역$/, ""), brand: form.brand.value, color: form.color.value };
  if (m.station === "서울") m.station = "서울역";
  const err = !m.name ? "이름을 넣어 주세요." : !graph.stations.has(m.station) ? "노선도에 없는 역입니다. 목록에서 골라 주세요." : members.length >= 12 ? "한 번에 12명까지 넣을 수 있습니다." : "";
  $("#err").textContent = err; if (err) return;
  if (demo) { members = []; demo = false; }
  members.push(m); form.elements.name.value = ""; form.station.value = ""; save(); form.elements.name.focus();
};
date.onchange = () => date.value && save();
addEventListener("hashchange", () => { read(); draw(); });
$("#ai-err button").onclick = loadAi;
colors(); read(); draw(); loadAi();
