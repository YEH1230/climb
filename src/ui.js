// 화면 조각과 이 휴대폰에만 남는 기록
export const el = (t, cls, ...kids) => { const n = document.createElement(t); if (cls) n.className = cls; n.append(...kids); return n; };
export const tape = (c) => { const s = el("span", "tape", c); s.dataset.c = c; return s; };
export const josa = (w, a, b) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? a : b);
export const button = (cls, text, onclick) => Object.assign(el("button", cls, text), { type: "button", onclick });
export const link = (href, text, cls = "") => Object.assign(el("a", cls, text), { href, ...(/^https?:/.test(href) && { target: "_blank", rel: "noopener" }) });
export const mapUrl = (name) => `https://map.naver.com/p/search/${encodeURIComponent(name)}`;
export const store = {
  get(k, d = null) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
export const shiftOf = (key) => { const f = store.get("felt", {}); return (Number(f?.[key]) || 0) * 2; }; // 한 번에 비교표 두 칸

// 내가 푸는 색. 긴 목록 대신 암장 단추와 색 테이프로 고르고, 값은 원래 select에 둔다.
export function pickMine(select) {
  const me = store.get("me"), saved = Array.isArray(me) && me.join(":");
  let known = !!saved && [...select.options].some((o) => o.value === saved), open = false;
  if (known) select.value = saved;
  const groups = [...select.querySelectorAll("optgroup")], box = el("div", "mine"), label = select.closest("label");
  const now = () => select.value.split(":");
  let brand = now()[0];
  function draw(focus) {
    const [b, c] = now(), g = groups.find((x) => x.children[0].value.startsWith(`${b}:`));
    const change = button("btn line small", open ? "닫기" : known ? "바꾸기" : "내 색으로", () => { open = !open; brand = now()[0]; draw(".change"); });
    change.classList.add("change"); change.setAttribute("aria-expanded", open);
    const kids = [el("div", "mine-now", el("p", "", el("small", "", known ? "내가 푸는 색" : "내가 푸는 색 (예시)"), el("b", "", `${g.label} `, tape(c))), change)];
    if (open) {
      const list = groups.find((x) => x.children[0].value.startsWith(`${brand}:`));
      kids.push(el("div", "mine-pick", el("p", "step", "1. 자주 가는 암장"), el("div", "chips", ...groups.map((x) => {
        const k = x.children[0].value.split(":")[0], n = button(`chip${k === brand ? " on" : ""}`, x.label, () => { brand = k; draw(".chip.on"); });
        n.setAttribute("aria-pressed", k === brand); return n;
      })), el("p", "step", "2. 거기서 평소 푸는 색"), el("div", "tapes", ...[...list.children].map((o) => {
        const [k, col] = o.value.split(":"), on = known && o.value === select.value, n = button(on ? "on" : "", "", () => {
          select.value = `${k}:${col}`; known = true; open = false; store.set("me", [k, col]); draw(".change"); select.dispatchEvent(new Event("change"));
        });
        n.replaceChildren(tape(col)); n.setAttribute("aria-pressed", on); return n;
      }))));
    }
    box.replaceChildren(...kids);
    if (focus) box.querySelector(focus)?.focus();
  }
  label.hidden = true; label.after(box); draw();
}
// 출발역 칸: 노선도에 있는 역만 받는다
export function pickStation(input, list, error, graph, done) {
  list.append(...[...graph.stations.keys()].sort().map((s) => Object.assign(el("option"), { value: s })));
  input.value = store.get("from", "") || "";
  input.addEventListener("change", () => {
    input.value = input.value.trim().replace(/(?<!서울)역$/, "");
    error.textContent = input.value && !graph.stations.has(input.value) ? "노선도에 없는 역입니다. 목록에서 골라 주세요." : "";
    store.set("from", input.value); done();
  });
}
// 지점에서 처음 붙을 색
export function startColor(convert, grades, mine, key) {
  const [b, c] = mine.split(":");
  if (!grades.brands[key].colors.length) return null;
  const r = b === key ? { match: c } : convert(grades, b, c, key, shiftOf(key) - shiftOf(b));
  return r.match ?? r.start ?? grades.brands[key].colors[0][0];
}
