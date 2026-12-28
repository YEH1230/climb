import { recommend, encodeCrew, decodeCrew, newsAge } from "./core.js";
import { $, tell, me, hasColor, graph, picker, station, stationList, wallOf, iso, addCalendar, copy } from "./ui.js";
import { gyms, grades } from "./data.js";
import { cycle, esc, fold, gymRow, stop, tape } from "./parts.js";
const form = $("#add"), date = $("#date"), out = $("#out"), err = form.querySelector(".err"), more = $("#more");
const sat = new Date(); sat.setDate(sat.getDate() + ((6 - sat.getDay() + 7) % 7)); date.value = iso(sat);
let members = [], open = false, pick = {}, top = [];
const DEMO = [["지우", "신림", "theclimb", "파랑"], ["하린", "홍대입구", "peakers", "보라"]].map(([name, station, brand, color]) => ({ name, station, brand, color }));

const demo = () => !members.length, team = () => (demo() ? DEMO : members); // 아무도 넣지 않았으면 예시 두 사람으로 보여 준다
const valid = (m) => graph.stations.has(m.station) && hasColor(m.brand, m.color);
function read() {
  const o = decodeCrew(location.hash.slice(1));
  members = (o?.m ?? []).slice(0, 12).map(([name, station, brand, color]) => ({ name: String(name).slice(0, 12), station, brand, color })).filter(valid);
  if (/^\d{4}-\d\d-\d\d$/.test(o?.d)) date.value = o.d;
  open = members.length === 1;
}
function save() { history.replaceState(null, "", members.length || date.value !== iso(sat) ? `#${encodeCrew({ d: date.value, m: members.map((m) => [m.name, m.station, m.brand, m.color]) })}` : location.pathname); draw(); }
// 새로 넣을 칸. 첫 사람의 역과 색은 내 정보로 채워 둔다. 링크를 받은 사람도 읽으므로 이름은 직접 적는다.
function blank() {
  const mine = !members.length && me.known;
  form.who.value = ""; form.station.value = mine ? me.station : ""; err.textContent = "";
  pick = mine ? { brand: me.brand, color: me.color } : { brand: members.at(-1)?.brand ?? me.brand, color: null };
  picker($("#pick"), pick, (v) => { pick = v; err.textContent = ""; });
}
const fitText = (f) => (f.match ?? f.start ? `난이도 ${f.match ?? f.start}부터` : "풀 색 부족");
function draw() {
  $("#many").textContent = demo() ? (open ? "" : "예시 2명") : `${members.length}명`; more.textContent = demo() ? "같이 갈 사람 넣기" : "한 명 더 넣기";
  $("#members").innerHTML = demo() ? DEMO.map((m) => `<li><b>${m.name}</b><span class="meta">${stop(m.station)} 출발</span><span>${grades.brands[m.brand].name} ${tape(m.color)}</span></li>`).join("") : members.map((m, i) => `<li><span class="gym-main"><b>${esc(m.name)}</b><span class="meta">${stop(m.station)} 출발</span><span>${grades.brands[m.brand].name} ${tape(m.color)}</span></span><button type="button" class="btn sub" data-i="${i}" aria-label="${esc(m.name)} 빼기">빼기</button></li>`).join("");
  $("#members").hidden = demo() && open; form.hidden = !open; more.hidden = open;
  if (members.length === 1) { out.innerHTML = `<div class="card"><h2>한 명만 더 넣어 주세요</h2><p>이름, 출발역, 평소 푸는 색을 넣으면 여기에 같이 갈 암장이 나와요.</p></div>`; return tell("한 명 넣음. 한 명만 더 넣어 주세요"); }
  const { ranked, unknown } = recommend({ gyms, grades, graph, members: team() }), when = new Date(`${date.value}T12:00`);
  // 새 문제 나오는 날을 아는 곳은 최근일수록 앞으로 당긴다(하루에 2분꼴).
  const fresh = (g) => { const w = wallOf(g, when); return w ? Math.max(0, 7 - newsAge(w)) * 2 : g.every ? 4 / g.every.v : 0; }; // 요일을 모르면 주기만큼만
  top = ranked.sort((a, b) => a.score - fresh(a.gym) - (b.score - fresh(b.gym))).slice(0, 3);
  out.innerHTML = `<h2>${demo() ? "예시: 두 명이 같이 가기 좋은 곳" : "같이 가기 좋은 곳"}</h2>${demo() ? `<p class="note">한 명이라도 넣으면 예시는 사라져요.</p>` : ""}<ul class="picks">${top.map((r, i) => `${gymRow(r.gym, { up: "../", many: true, wall: wallOf(r.gym, when), day: "그날", on: date.value, tags: [`가장 먼 사람 ${r.max}분`, ...(!wallOf(r.gym, when) && r.gym.every ? [`요일은 몰라요. 문제가 ${cycle(r.gym.every.v)} 바뀐대요`] : [])], more: people(r, i) })}`).join("")}</ul>
${demo() ? "" : `<button type="button" class="btn wide" id="share">이 모임 링크 복사하기</button><p class="note">받은 사람이 자기 정보를 넣으면 링크가 바뀌어요. 이름과 역은 링크 안에만 있어요.</p>`}
${fold("시간은 어떻게 셌나요?", `<p>정거장 2분, 환승 5분으로 셈한 대략이에요.${unknown.length ? ` 색 자료가 부족한 ${unknown.map((u) => u.gym.name).join(", ")}은 뺐어요.` : ""}</p>`)}`;
  tell(`${demo() ? "예시: " : ""}같이 가기 좋은 곳 ${top.map((r) => r.gym.name).join(", ")}`);
}
const people = (r, i) => `<ul class="people">${team().map((m, j) => { const f = r.fits[j]; return `<li><b>${esc(m.name)}</b><span class="meta">${r.minutes[j] ? `${r.minutes[j]}분` : "바로 근처"}</span><span>${f.match || f.start ? `${tape(f.match ?? f.start)}부터` : "풀 색 부족"}</span></li>`; }).join("")}</ul>${r.short.length ? `<p class="note">${esc(r.short.join(", "))}님은 풀 색이 적어요.</p>` : ""}${demo() ? "" : `<div class="acts"><button type="button" class="btn sub" data-copy="${i}">단톡방 글 복사</button><button type="button" class="btn sub" data-cal="${i}">달력에 넣기</button></div>`}`;

form.onsubmit = (e) => {
  e.preventDefault();
  const m = { name: form.who.value.trim(), station: station(form.station.value), brand: pick.brand, color: pick.color };
  err.textContent = !m.name ? "이름을 넣어 주세요." : !m.station ? "출발역을 넣어 주세요." : !graph.stations.has(m.station) ? "수도권 노선도에 없는 역이에요. 목록에서 골라 주세요." : !m.color ? "평소 푸는 색을 골라 주세요." : members.length >= 12 ? "한 번에 12명까지 넣을 수 있어요." : "";
  if (err.textContent) return;
  members.push(m); open = members.length === 1; save(); blank();
  if (open) form.who.focus(); else out.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
};
more.onclick = () => { open = true; blank(); draw(); form.who.focus(); };
$("#members").onclick = (e) => { const b = e.target.closest("[data-i]"); if (!b) return; const [gone] = members.splice(Number(b.dataset.i), 1); open = members.length === 1; save(); blank(); tell(`${gone.name}님 뺌`); (open ? form.who : more).focus({ preventScroll: true }); };
out.onclick = (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.id === "share") copy(b, location.href);
  if (b.dataset.cal) addCalendar(top[b.dataset.cal].gym, date.value);
  if (b.dataset.copy) { const r = top[b.dataset.copy]; copy(b, `${date.value} ${r.gym.name} 어때?\n${members.map((m, i) => `${m.name}: ${r.minutes[i] ? `지하철 약 ${r.minutes[i]}분` : "바로 근처"}, ${fitText(r.fits[i])}`).join("\n")}\n${location.href}`); }
};
date.onchange = () => date.value && save();
addEventListener("hashchange", () => { read(); blank(); draw(); });
form.append(stationList("st")); read(); blank(); draw();
