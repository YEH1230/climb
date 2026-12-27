// 한 번에 열기. run.bat, run.sh, npm start가 모두 이것을 부른다.
// 저장된 자료로 먼저 열고, 새 주는 뒤에서 받아 다시 만든다.
// --offline: 새 자료를 받지 않음, --no-open: 브라우저를 열지 않음. 포트는 PORT(.env에 적어도 됨)로 바꾼다.
import fs from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 9)) {
  console.error(`Node.js 22.9 이상이 필요합니다. 지금은 ${process.versions.node}입니다. https://nodejs.org 에서 LTS를 설치하고 다시 열어 주세요.`);
  process.exit(1);
}
const { tellErrors } = await import("./io.mjs"), { serve } = await import("./serve.mjs");
tellErrors();
const at = (f) => fileURLToPath(new URL(`../${f}`, import.meta.url)), has = (f) => process.argv.includes(f);
if (fs.existsSync(at(".env"))) process.loadEnvFile(at(".env"));
if (spawnSync(process.execPath, [at("scripts/build.mjs")], { stdio: "inherit" }).status !== 0) process.exit(1);

const { url, already } = await serve();
console.log(already ? `새벽이 이미 열려 있습니다: ${url}` : `새벽을 열었습니다: ${url} (끄려면 Ctrl+C)`);
if (!has("--no-open")) {
  const [cmd, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : [process.platform === "darwin" ? "open" : "xdg-open", [url]];
  spawn(cmd, args, { stdio: "ignore", windowsHide: true }).on("error", () => {}).unref(); // 못 열면 위의 주소를 직접 연다
}

if (!has("--offline")) {
  const file = process.env.GENRANK_OUT || at("data/genrank.json"), read = () => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : ""), old = read();
  const run = (script, env, ...args) => new Promise((ok) => spawn(process.execPath, [at(script), ...args], { stdio: "inherit", env: { ...process.env, ...env } }).on("close", (code) => ok(code === 0)));
  await run("scripts/fetch-genrank.mjs", {}, "--soft");
  if (read() !== old) {
    // 보고 있는 화면이 비지 않게 옆에 다 만든 뒤 덮는다
    const next = at("dist-next");
    if (await run("scripts/build.mjs", { DIST: next })) {
      fs.cpSync(next, at("dist"), { recursive: true });
      console.log(`새 자료(${JSON.parse(read()).week} 주)를 받았습니다. 브라우저를 새로 고치세요.`);
    } else console.error("새 자료로 화면을 만들지 못했습니다. 열려 있는 화면은 그대로 쓸 수 있습니다.");
    fs.rmSync(next, { recursive: true, force: true });
  }
}
