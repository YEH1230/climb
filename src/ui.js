// 화면 조각과 이 휴대폰에만 남는 기록
export const el = (t, cls, ...kids) => { const n = document.createElement(t); if (cls) n.className = cls; n.append(...kids); return n; };
export const tape = (c) => { const s = el("span", "tape", c); s.dataset.c = c; return s; };
export const josa = (w, a, b) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? a : b);
export const store = {
  get(k, d = null) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
export const shiftOf = (key) => { const f = store.get("felt", {}); return (Number(f?.[key]) || 0) * 2; }; // 한 번에 비교표 두 칸
export function pickMine(select) {
  const me = store.get("me"), v = Array.isArray(me) && me.join(":");
  if (v && [...select.options].some((o) => o.value === v)) select.value = v;
  select.addEventListener("change", () => store.set("me", select.value.split(":")));
}
