// 요일마다 지금 앱의 첫 화면이 무엇을 권하는지 그대로 읽는다(처음 온 사람, 더클라임 파랑 기준).
import http from "http";import fs from "fs";import path from "path";import { chromium } from "/root/tools/node_modules/playwright-core/index.mjs";
const D="/tmp/om/dist",T={".html":"text/html",".js":"text/javascript",".css":"text/css"};const s=http.createServer((q,r)=>{let f=path.join(D,decodeURIComponent(q.url.split("?")[0]).replace(/^\/climb/,""));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f+="/index.html";if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{"content-type":T[path.extname(f)]??"application/octet-stream"});r.end(fs.readFileSync(f))}).listen(4199);
const b=await chromium.launch({executablePath:"/usr/bin/google-chrome"});
for(let i=0;i<7;i++){const c=await b.newContext({viewport:{width:390,height:844},timezoneId:"Asia/Seoul",locale:"ko-KR"}),p=await c.newPage();await p.clock.setFixedTime(new Date(Date.UTC(2026,11,28+i,3)));await p.goto("http://localhost:4199/");await p.waitForTimeout(900);console.log(28+i,(await p.evaluate(()=>document.querySelector("main").innerText.split("이번 주 세팅판")[0])).replace(/\n+/g," | ").slice(0,330));await c.close()}
await b.close();s.close();
