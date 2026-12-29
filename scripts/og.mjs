// 페이지마다 다른 공유 그림(src/og/*.png)을 만든다. 지점이나 색이 바뀌었을 때만 돌린다. Chrome이 필요하다.
//   CHROME=/usr/bin/google-chrome node scripts/og.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { convert, colorNames, foil, gradeKey } from "../src/core.js";
import { swapCard, wallArt } from "../src/parts.js";
import { reaching, wallHtml } from "../src/wall.js";
import { drawn } from "./man.mjs";
const root = fileURLToPath(new URL("..", import.meta.url)), J = (f) => JSON.parse(fs.readFileSync(path.join(root, "data", f)));
const grades = J("grades.json").brands, { gyms } = J("gyms.json"), out = path.join(root, "src/og"), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "og-"));
// 화면과 같은 벽 그림과 색 카드를 쓴다. 날짜가 바뀌어도 맞도록 새 문제가 나온 지 며칠인지는 그리지 않는다.
const all = fs.readFileSync(path.join(root, "src/style.css"), "utf8"), css = all.replace(/@font-face\{[^}]*\}/g, "");
const faces = all.match(/@font-face\{[^}]*Pretendard[^}]*\}/g).join("").replaceAll("url(font/", `url(file://${root}src/font/`);
const startOf = (key) => { const l = grades[key].colors; if (!l.length) return null; if (key === "theclimb") return "파랑"; const r = convert({ brands: grades }, "theclimb", "파랑", key); return r.match ?? r.start; };
const jobs = [];
// list: 벽에 붙은 난이도 표시의 색(맨 앞이 켜진 문제), card: 벽 대신 놓는 색 카드
const add = (name, title, sub, list, card) => jobs.push([name, title, sub, list, card]);
add("home", "클라이밍 벽에서<br>내가 풀 길<br>하나만 켜기", "오늘 갈 서울 암장과 켤 색도 함께", null, `<div class="lit-wall">${wallHtml(["파랑", "초록", "남색", "보라"], { lit: 0, man: drawn(reaching(), "ok", [0.5, -0.9]) })}</div>`); // 한 문제만 켜진 벽을 오르는 도중
add("color", "처음 가는 암장,<br>무슨 색부터 풀까요?", "서울 암장 색 비교표", ["노랑", "초록", "파랑", "남색", "빨강", "보라", "갈색"]);
add("photo", "벽에서<br>한 문제만 켜기", "시작 홀드를 누르면 같은 색 홀드를 찾아 남겨요", ["빨강", "주황", "노랑", "파랑", "남색", "보라"]);
add("crew", "다 같이 어느<br>암장에 갈까요?", "출발역과 푸는 색이 달라도 함께 갈 곳", ["파랑", "노랑", "보라"]);
add("ai", "AI가 추천한 암장,<br>가도 될까요?", "문 닫은 지점을 걸러 내요", ["빨강", "회색", "초록"]);
add("find", "어떤 암장을<br>찾으세요?", "초보에게 추천, 넓은 곳, 지구력벽, 샤워실", ["초록", "파랑", "노랑", "빨강", "보라"]);
for (const [k, t, l] of [["초보", "초보에게<br>추천한 암장", ["흰색", "노랑", "초록"]], ["넓은곳", "넓고 쾌적하다고<br>한 암장", ["초록", "파랑", "남색"]], ["지구력", "지구력벽·보드가<br>있다고 한 암장", ["빨강", "보라", "갈색", "검정"]], ["샤워", "씻고 쉴 곳이<br>있다고 한 암장", ["파랑", "흰색", "회색"]]]) add(`find-${k}`, t, "AI 답변의 말과 출처", l);
add("find-리드", "로프 타는 리드벽을<br>찾으세요?", "시간, 요금, AI 답변의 말", ["초록", "노랑", "빨강", "파랑", "보라"]);
for (const [k, t] of [["초보", "클라이밍 초보 강습<br>잘하는 곳은?"], ["세팅", "문제 세팅 자주<br>바꾸는 볼더링장은?"], ["리드", "리드 클라이밍 할 수<br>있는 실내 암장은?"], ["지점", "지점 많은 클라이밍장<br>브랜드는?"]]) add(`q-${k}`, t, "이 질문에 AI가 답한 암장", ["파랑", "노랑", "빨강", "초록"]);
add("vs", "어디로 갈지<br>고민되나요?", "새 문제, 가는 시간, 요금을 나란히", ["파랑", "빨강"]);
add("gyms", `서울 암장<br>${gyms.length}곳`, "난이도 색, 새 문제, 가까운 역", ["흰색", "노랑", "초록", "파랑", "빨강", "검정"]);
for (const d of "일월화수목금토") add(`day-${d}`, `${d}요일에<br>새 문제가 나오는 암장`, "AI 답변이 말한 세팅 요일", ["파랑", "노랑", "빨강", "초록"]);
for (const g of gyms) { const k = gradeKey(g), l = colorNames(grades[k]), c = startOf(k); add(`gym-${g.id}`, g.name.replace(" ", "<br>"), `난이도 색과 새 문제 나오는 날<br>${g.station}역 근처`, [c, ...l.filter((x) => x !== c)]); }
for (const [k, b] of Object.entries(grades)) for (const c of colorNames(b)) {
  const to = foil({ brands: grades }, k, c), o = grades[to], r = convert({ brands: grades }, k, c, to);
  add(`color-${k}-${c}`, `${b.name}<br>${c}`, `다른 암장에서는 무슨 색?<br>${r.only ? "방문 후기로" : r.split ? "비교표와 후기로" : "비교표로"} 맞춘 대략이에요`, null, swapCard(b.name, c, o.name, r));
}
fs.mkdirSync(out, { recursive: true });
const only = process.argv[2]; // 앞 글자가 같은 것만: node scripts/og.mjs find
for (const [name, title, sub, list, card] of jobs) {
  if (only && !name.startsWith(only)) continue;
  const f = path.join(tmp, "a.html");
  fs.writeFileSync(f, `<!doctype html><meta charset="utf-8"><style>${faces}${css}
body{margin:0;padding:0;width:1200px;height:630px;overflow:hidden;background:var(--wall1);font-family:Pretendard,sans-serif}h1,b,p b{font-weight:700}svg{position:absolute;right:0;top:0;width:600px;height:630px}h1{position:absolute;left:64px;top:150px;font-size:74px;line-height:1.18;white-space:nowrap}.sub{position:absolute;left:64px;top:352px;font-size:32px;line-height:1.5;color:var(--soft)}.name{position:absolute;left:64px;top:56px;font-size:36px}.src{position:absolute;left:64px;bottom:48px;font-size:26px;color:var(--soft)}
.lit-wall~*{color:#fff}.lit-wall~.sub{top:440px}.lit-wall~.src{color:#c3cbcd}.lit-wall .turn{width:1200px;height:630px}.lit-wall :is(.key,.floor){display:none}.lit-wall [data-n="-1"]{opacity:.45}.lit-wall .fit{inset:20px 0 0 560px}
.swap{position:absolute;right:0;top:0;width:620px;height:630px;border-radius:0}.swap p{padding:40px 28px}.swap b{font-size:84px}.swap small{font-size:30px}</style>${card ?? wallArt(list[0], list.filter(Boolean), list[0] ? 0 : null)}<b class="name">새벽</b><h1>${title}</h1><p class="sub">${sub}</p>${/^(color|photo)/.test(name) ? "" : `<p class="src">AI 답변 출처: GenRank.com</p>`}`);
  execFileSync(process.env.CHROME || "google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--window-size=1200,630", `--screenshot=${path.join(out, `${name}.png`)}`, `file://${f}`], { stdio: "ignore" });
  if (name === "home") fs.copyFileSync(path.join(out, "home.png"), path.join(root, "src/og.png")); // 따로 만든 그림이 없는 화면은 첫 화면의 그림을 쓴다
}
fs.rmSync(tmp, { recursive: true });
console.log(`공유 그림 ${jobs.length}장을 만들었습니다`);
