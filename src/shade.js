// 색 하나의 화면. 받은 주소의 #에 적힌 암장으로 카드를 연다.
import { $, tell } from "./ui.js";
import { swapBox } from "./swap.js";
const box = $("#swap"), draw = () => swapBox(box, { brand: box.dataset.b, color: box.dataset.c }, new URL("../../", location.href), location.hash.slice(1));
tell(""); draw(); addEventListener("hashchange", draw);
