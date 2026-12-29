import { chromium } from "/root/tools/node_modules/playwright-core/index.mjs";const b=await chromium.launch({executablePath:"/usr/bin/google-chrome"});let n=0;
const [W,H]=(process.argv[2]||"390x844").split("x").map(Number);
const p=await b.newPage({viewport:{width:W,height:H},locale:"ko-KR",timezoneId:"Asia/Seoul"});p.on("pageerror",e=>console.log("ERR",e.stack.slice(0,400)));
const s=()=>p.screenshot({path:`/tmp/c${String(n++).padStart(2,"0")}.png`});const st=()=>p.evaluate(()=>[no,pos,free,auto,busy,[...got].length,[...gone[no]].join(),document.querySelector("#sheet").classList.contains("on")&&document.querySelector("#sheet").innerText.replace(/\n+/g," | ")]);
const tap=async(i)=>{const q=await p.locator(".hold").nth(i).boundingBox();const h=await p.evaluate(()=>document.querySelector("#stage").getBoundingClientRect().top);if(q.y+q.height/2<h||q.y+q.height/2>H)console.log("화면 밖",i,q);await p.mouse.click(q.x+q.width/2,q.y+q.height/2)};
const idle=async()=>{await p.waitForFunction(()=>!busy&&!auto);};const sheet=async()=>{await p.waitForFunction(()=>document.querySelector("#sheet").classList.contains("on"));await p.waitForTimeout(500)};
await p.goto("file:///root/climbup/"+encodeURIComponent("오르기-2.html"));await p.waitForTimeout(300);await s();
for(const i of [0,1]){await tap(i);await idle();await s()}await tap(2);await sheet();await s();console.log(await st());
await p.click("[data-on]");await idle();await s();let t0=Date.now();
for(const i of [3,4,6,7]){await tap(i);await p.waitForTimeout(200);await idle();if(i==4||i==6)await s()}
await tap(8);await sheet();console.log(Date.now()-t0,await st());await s();
await p.click("[data-again]");await idle();await s();t0=Date.now();
for(const i of [0,1,3,4,6,7,9,10,12]){await tap(i);await p.waitForTimeout(200);await idle()}await s();await tap(13);await sheet();console.log(Date.now()-t0,await st());await s();
await p.click("[data-other]");await p.waitForTimeout(400);await s();await tap(0);await idle();await s();await tap(2);await sheet();console.log(await st());await s();
await p.click("[data-other]");await p.waitForTimeout(300);await p.evaluate(()=>reset(3));await p.waitForTimeout(300);await s();for(const i of [0,1,2,3,4,5,6,7,8,9,10]){await tap(i);await p.waitForTimeout(200);if(i<10)await idle()}await sheet();console.log(await st());await s();
await p.click("[data-send]");await p.waitForTimeout(200);console.log(await p.evaluate(()=>document.querySelector("[data-send]").textContent));await b.close();
