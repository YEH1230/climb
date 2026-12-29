import { chromium } from "/root/tools/node_modules/playwright-core/index.mjs";const b=await chromium.launch({executablePath:"/usr/bin/google-chrome"});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,locale:"ko-KR",timezoneId:"Asia/Seoul"});await p.goto("file:///root/climbup/"+encodeURIComponent("오르기.html")+"?slow=6");await p.waitForTimeout(500);
await p.screenshot({path:"/root/climbup/처음.png"});for(const i of [0,1,2]){await p.evaluate(()=>document.querySelector(".hold.next").click());if(i<2)await p.waitForTimeout(3300)}
await p.waitForTimeout(12200);for(let i=0;i<14;i++){await p.waitForTimeout(170);await p.screenshot({path:`/tmp/f${String(i).padStart(2,"0")}.png`})}
await p.waitForFunction(()=>document.querySelector("#sheet").classList.contains("on"),null,{timeout:60000});await p.waitForTimeout(6000);await p.screenshot({path:"/root/climbup/떨어진-뒤.png"});await b.close();
