const box = document.getElementById("set"), input = box.querySelector("input"), ago = box.querySelector(".ago"), key = `set:${box.dataset.id}`;
try { input.value = localStorage.getItem(key) || ""; } catch {}
const say = (n) => n < 0 ? "아직 오지 않은 날짜입니다." : n === 0 ? "오늘 새 문제가 나옵니다." : `${n}일 전에 나온 문제입니다.`;
function draw() {
  const today = new Date(); today.setHours(12, 0, 0, 0);
  if (input.value) { ago.textContent = say(Math.round((today - new Date(`${input.value}T12:00`)) / 864e5)); }
  else if (box.dataset.day) ago.textContent = `그 말대로라면 ${say(Math.min(...[...box.dataset.day].map((d) => (today.getDay() - d + 7) % 7)))}`;
  else ago.textContent = "";
}
input.onchange = () => { try { input.value ? localStorage.setItem(key, input.value) : localStorage.removeItem(key); } catch {} draw(); };
draw();
