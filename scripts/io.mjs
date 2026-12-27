// 파일을 읽고 쓰는 일과 오류를 알리는 일. 오류 추적은 DEBUG=1일 때만 보인다.
import fs from "node:fs";
export class Told extends Error {} // 그대로 보여 줄 말
export function readJson(file, name, fix) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (cause) { throw new Told(`${name}을 읽을 수 없습니다. ${fix}`, { cause }); }
}
// 답이 없는 자료는 없는 것으로 보고, 답이 없는 주를 가리키면 답이 있는 마지막 주로 읽는다. GenRank.com이 새 주를 비워 보내도 앱은 열려야 한다.
export function readGenrank(file) {
  if (!fs.existsSync(file)) return null;
  const data = readJson(file, "data/genrank.json", "저장소에서 이 파일을 다시 받아 주세요.");
  return data?.answers?.length ? { ...data, week: lastWeek(data.answers) } : null;
}
export const lastWeek = (list) => list.map((a) => a.week).sort().at(-1);
// 쓰는 중에 꺼져도 파일이 잘리지 않게 옆에 다 쓴 뒤 이름을 바꾼다. 윈도우에서는 백신이 잠깐 붙잡고 있을 수 있어 몇 번 더 해 본다.
export function write(file, text) {
  fs.writeFileSync(`${file}.tmp`, text);
  for (let i = 0; ; i++) try { return fs.renameSync(`${file}.tmp`, file); } catch (e) {
    if (i === 9 || !["EPERM", "EACCES", "EBUSY"].includes(e.code)) throw e;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
  }
}
export const tellErrors = () => process.on("uncaughtException", (e) => {
  console.error(process.env.DEBUG ? e : e instanceof Told ? e.message : `멈췄습니다: ${e.message}\n자세히 보려면 DEBUG=1로 다시 실행해 주세요.`);
  process.exit(1);
});
