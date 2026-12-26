// 페이지마다 다른 공유 그림(src/og/*.png)을 만든다. 지점이나 색이 바뀌었을 때만 돌린다. Chrome이 필요하다.
//   CHROME=/usr/bin/google-chrome node scripts/og.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { convert, gradeKey } from "../src/core.js";
const root = fileURLToPath(new URL("..", import.meta.url)), J = (f) => JSON.parse(fs.readFileSync(path.join(root, "data", f)));
const grades = J("grades.json").brands, { gyms } = J("gyms.json"), out = path.join(root, "src/og"), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "og-"));
const C = { 흰색: "#fff", 노랑: "#f6cf1f", 주황: "#ee8420", 초록: "#23803f", 파랑: "#2c6fd6", 남색: "#1d3a78", 빨강: "#cf2e2b", 핑크: "#c93886", 보라: "#7440b4", 회색: "#6d7673", 갈색: "#744a28", 검정: "#111" };
const shapes = ["58% 42% 55% 45%/60% 48% 52% 40%", "44% 56% 40% 60%/55% 62% 38% 45%", "50% 50% 38% 62%/42% 56% 44% 58%"];
const holds = (list, chalk = false) => `<div class="h">${list.map((c, i) => `<i style="background:${C[c]};border-radius:${shapes[i % 3]};transform:rotate(${[-8, 14, -20][i % 3]}deg);margin-top:${[0, 46, 14][i % 3]}px"><u style="opacity:${chalk ? i * 0.15 : 0}"></u></i>`).join("")}</div>`;
const jobs = [];
const add = (name, title, sub, list, chalk) => jobs.push([name, title, sub, list, chalk]);
const week = Array(7).fill("파랑");
add("home", "오늘 어느 암장에<br>갈까요?", "새 문제가 나온 지 얼마 안 된 서울 암장", week, true);
add("color", "처음 가는 암장,<br>무슨 색부터 풀까요?", "서울 암장 색 비교표", ["노랑", "초록", "파랑", "남색", "빨강", "보라", "갈색"]);
add("photo", "이 색,<br>내가 풀 수 있을까요?", "벽 사진을 올리고 홀드를 누르세요", ["빨강", "주황", "노랑", "파랑", "남색", "보라"]);
add("crew", "다 같이<br>어느 암장에 갈까요?", "출발역과 푸는 색이 달라도 함께 갈 곳", ["파랑", "노랑", "보라"]);
add("ai", "AI가 추천한 암장,<br>가도 될까요?", "문 닫은 지점을 걸러 내요", ["빨강", "회색", "초록"]);
add("find", "어떤 암장을<br>찾으세요?", "초보 강습, 넓은 곳, 지구력벽, 샤워실", ["초록", "파랑", "노랑", "빨강", "보라"]);
for (const [k, t, l] of [["초보", "초보가 배우기<br>좋다고 한 암장", ["흰색", "노랑", "초록"]], ["넓은곳", "넓고 쾌적하다고<br>한 암장", ["초록", "파랑", "남색"]], ["지구력", "지구력벽·보드가<br>있다고 한 암장", ["빨강", "보라", "갈색", "검정"]], ["샤워", "씻고 쉴 곳이<br>있다고 한 암장", ["파랑", "흰색", "회색"]]]) add(`find-${k}`, t, "AI 답변의 말과 출처", l);
add("find-리드", "로프 타는 리드벽을<br>찾으세요?", "시간, 요금, AI 답변의 말", ["초록", "노랑", "빨강", "파랑", "보라"]);
add("vs", "어디로 갈지<br>고민되나요?", "새 문제, 가는 시간, 요금을 나란히", ["파랑", "빨강"]);
add("gyms", `서울 암장<br>${gyms.length}곳`, "난이도 색, 새 문제, 가까운 역", ["흰색", "노랑", "초록", "파랑", "빨강", "검정"]);
for (const d of "일월화수목금토") add(`day-${d}`, `${d}요일에<br>새 문제가 나오는 암장`, "AI 답변이 말한 세팅 요일", week, true);
for (const g of gyms) { const l = [...grades[gradeKey(g)].colors].reverse().map((c) => c[0]); add(`gym-${g.id}`, g.name.replace(" ", "<br>"), `${g.station}역 근처`, l.length ? l : ["회색", "회색", "회색"]); }
for (const [k, b] of Object.entries(grades)) for (const [c] of b.colors) {
  const near = Object.keys(grades).filter((t) => t !== k).map((t) => convert({ brands: grades }, k, c, t)).map((r) => r?.match ?? r?.start).filter(Boolean);
  add(`color-${k}-${c}`, `${b.name}<br>${c}`, "다른 암장에서는 무슨 색?", [c, ...near]);
}
fs.mkdirSync(out, { recursive: true });
const only = process.argv[2]; // 앞 글자가 같은 것만: node scripts/og.mjs find
for (const [name, title, sub, list, chalk] of jobs) {
  if (only && !name.startsWith(only)) continue;
  const f = path.join(tmp, "a.html");
  fs.writeFileSync(f, `<!doctype html><meta charset="utf-8"><style>${[["regular", 400], ["bold", 700]].map(([f, w]) => `@font-face{font-family:P${w};src:url(file://${root}src/font/${f}.woff2)}@font-face{font-family:P${w}m;src:url(file://${root}src/font/${f}-more.woff2)}`).join("")}body{margin:0;width:1200px;height:630px;background:#f1f3f3;color:#161b20;font-family:P400,P400m,sans-serif;box-sizing:border-box;padding:64px 72px;overflow:hidden}h1,b{font-family:P700,P700m}h1{font-size:88px;line-height:1.16;letter-spacing:-.03em;margin:0;font-weight:700;height:204px;white-space:nowrap}p{font-size:34px;margin:14px 0 0;color:#535c63}b{position:absolute;right:72px;top:64px;font-size:34px}.h{display:flex;gap:26px;margin-top:56px}.h i{display:block;position:relative;width:${list.length > 8 ? 74 : 120}px;height:${list.length > 8 ? 66 : 104}px;overflow:hidden;box-shadow:0 0 0 ${"1px #0002"}}u{position:absolute;inset:0;background:#fff}</style><b>새벽</b><h1>${title}</h1><p>${sub}</p>${holds(list, chalk)}`);
  execFileSync(process.env.CHROME || "google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--window-size=1200,630", `--screenshot=${path.join(out, `${name}.png`)}`, `file://${f}`], { stdio: "ignore" });
}
fs.rmSync(tmp, { recursive: true });
console.log(`공유 그림 ${jobs.length}장을 만들었습니다`);
