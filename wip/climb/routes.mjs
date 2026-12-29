// 저장된 답변 가운데 오를 길 넷. 순서와 닫힌 곳은 모두 main의 route()가 준다.
import fs from "fs";const R="/tmp/om/";const m=await import(R+"src/answers.js");const D=JSON.parse(fs.readFileSync(R+"data/genrank.json")),J=JSON.parse(fs.readFileSync(R+"data/gyms.json"));let A;const w=(x)=>{if(Array.isArray(x)&&x[0]?.closed&&x[0]?.facts)A??=x;else if(x&&typeof x=="object")Object.values(x).forEach(w)};w(D);
const pick=[["Google AI Overviews","2026-12-27"],["Gemini 3.5 Flash-Lite","2026-12-13"],["Google AI Overviews","2026-12-06"],["Google AI Mode","2026-11-08"]],Q="fitness-climbing-best-general-4";
const last=(id)=>J.closed.find(c=>c.id===id)?.name;
console.log(JSON.stringify(pick.map(([ai,week])=>{const a=A.find(a=>a.ai===ai&&a.week===week&&a.q===Q),l=m.route(a,J),q=[...a.closed,...a.facts].map(x=>x.quote).find(q=>{let p=0;return q&&l.every(x=>(p=q.indexOf(x.name,p))>=0&&(p+=x.name.length))});
 let p=0;const text=[];l.forEach((x,i)=>{const k=q.indexOf(x.name,p);if(i)text.push(q.slice(p,k));p=k+x.name.length});
 return {ai,week,href:"https://www.genrank.com/ko-kr/q/"+Q,text,holds:l.map(x=>({name:x.name,known:!!x.id,...(x.shut?{shut:last(x.id),why:x.why}:{})}))}})));
