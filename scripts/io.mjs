// 파일을 읽고 쓰는 일과 오류를 알리는 일. 오류 추적은 DEBUG=1일 때만 보인다.
import fs from "node:fs";
export class Told extends Error {} // 그대로 보여 줄 말
export function readJson(file, name, fix) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (cause) { throw new Told(`${name}을 읽을 수 없습니다. ${fix}`, { cause }); }
}
export const readGenrank = (file) => (fs.existsSync(file) ? readJson(file, "data/genrank.json", "저장소에서 이 파일을 다시 받아 주세요.") : null);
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
