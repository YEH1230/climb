// 기본 글꼴에 빠진 글자를 넣어 다시 만든다. 문장을 고친 뒤 npm run check가 빠진 글자를 알려 줄 때만 쓴다.
//   1. pip install fonttools brotli
//   2. Pretendard 1.3.9에서 Pretendard-Regular.ttf와 Pretendard-Bold.ttf가 든 폴더를 내려받는다 (npm pack pretendard@1.3.9 → dist/public/static/alternative)
//   3. npm run build && npm run font -- <그 폴더> && npm run build
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { letters, based } from "./letters.mjs";
const root = fileURLToPath(new URL("..", import.meta.url)), from = process.argv[2], file = path.join(root, "src/style.css"), css = fs.readFileSync(file, "utf8");
if (!from) { console.error("Pretendard-Regular.ttf와 Pretendard-Bold.ttf가 든 폴더를 적어 주세요: npm run font -- <폴더>"); process.exit(1); }
const was = based(css), more = [...letters(path.join(root, "dist"), path.join(root, "data"))].filter((c) => !was.has(c)); // 들어 있던 글자는 빼지 않는다. 나머지 조각에는 없기 때문이다
const codes = [...was, ...more].map((c) => c.codePointAt(0)).sort((a, b) => a - b), hex = (n) => n.toString(16).toUpperCase(), runs = [];
for (const c of codes) { const r = runs.at(-1); if (r && r[1] === c - 1) r[1] = c; else runs.push([c, c]); }
const range = runs.map(([a, b]) => `U+${hex(a)}${b > a ? `-${hex(b)}` : ""}`).join(",");
for (const [f, src] of [["regular", "Regular"], ["bold", "Bold"]]) execFileSync("pyftsubset", [path.join(from, `Pretendard-${src}.ttf`), `--unicodes=${range}`, "--flavor=woff2", "--notdef-outline", `--output-file=${path.join(root, `src/font/${f}.woff2`)}`], { stdio: "inherit" });
fs.writeFileSync(file, css.replace(/(font\/(?:regular|bold)\.woff2\)[^}]*unicode-range:)[^;}]+/g, (_, a) => a + range));
console.log(`글자 ${more.length}개를 더해 ${codes.length}개가 됐습니다: ${more.join("")}`);
