import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { spell } from "../src/names.js";
import { readAnswer, shutNews, shutWall, route, askNews, readLead, leadNews, leadHours, counter } from "../src/answers.js";
const G = JSON.parse(fs.readFileSync(new URL("../data/gyms.json", import.meta.url)));
const places = [...G.gyms, ...G.closed];
const read = (t) => readAnswer(t, G);
const days = (t) => read(t).facts.filter((f) => f.kind === "day");
test("한 문장에 두 암장의 주기", () => {
  const { facts } = read("손상원클라이밍짐 을지로점은 매주 새 문제를 세팅하고, 클라이밍파크 한티점은 격주로 세팅해요.");
  assert.deepEqual(facts.map((s) => [s.gym, s.kind, s.v]), [["son-euljiro", "every", 1], ["park-seolleung", "every", 2]]);
});
test("제목 아래 줄은 그 암장 이야기", () => {
  const facts = days("2. 피커스 클라이밍\n\n매주 월요일 정기 세팅이 진행됩니다.\n\n3. 서울볼더스\n매주 화요일에 문제를 바꿉니다.");
  assert.deepEqual(facts.map((s) => [s.brand, s.gym, s.v]), [["peakers", null, 1]]);
});
test("표 한 줄", () => assert.equal(read("피커스 클라이밍 | 매주 월요일 정기 세팅 | 큰 홀드").facts[0].v, 1));
test("확인하지 못했다는 말은 주기로 세지 않는다", () => assert.equal(read("더클라임은 매주 세팅한다는 근거는 확인하지 못했습니다.").facts.length, 0));
test("세팅과 상관없는 매주", () => assert.equal(read("더클라임은 매주 월요일 쉽니다.").facts.length, 0));
test("문 닫은 지점", () => {
  assert.deepEqual(read("더클라임 | 일산, 논현, 신사, 사당, 서울대, 홍대").closed.map((c) => c.id), ["theclimb-sinsa", "theclimb-snu"]);
  assert.equal(read("더클라임 (양재점, 홍대점)\n특히 홍대 B점처럼 쉬운 문제가 많은 곳도 있습니다.").closed[0].id, "theclimb-hongdae-b");
  assert.equal(read("더클라임은 신사역에서 멉니다. 서울대입구역도요.").closed.length, 0);
  assert.equal(read("서울숲클라이밍 신사점").closed.length, 0);
});
test("지점과 색", () => {
  const r = read("더클라임 양재점과 클라이밍파크 성수점이 좋아요. 파란색부터 풀어 보세요.");
  assert.deepEqual(r.brands, [{ id: "theclimb", gyms: ["theclimb-yangjae"] }, { id: "park", gyms: ["park-seongsu"] }]);
  assert.equal(r.color, true);
  assert.equal(read("더클라이밍 (The Climbing) 전 지점").brands.length, 0);
});
test("초보라면의 보라는 색으로 세지 않는다", () => {
  const f = (t) => readAnswer(t, { gyms: [], closed: [] }).color;
  assert.equal(f("초보라면 연남점에 가 보라고 합니다."), false);
  assert.equal(f("노랑부터 푸세요"), true);
  assert.equal(f("입문은 보라색 문제"), true);
});
test("목록에 없는 지점의 요일은 브랜드 전체로 번지지 않는다", () => {
  assert.equal(days("- 서울숲클라이밍 건대점: 매주 수요일마다 문제를 바꿉니다.").length, 0);
  assert.equal(days("- 더클라임 강남점: 넓습니다.\n- 행클라임 구파발점: 매주 월요일마다 루트 세팅을 합니다.").length, 0);
});
test("괄호에 나열한 지점 모두, 두 요일 모두", () => {
  assert.deepEqual(days("- 클라이밍파크 (종로·강남 등). 매주 월요일 정규 세팅을 합니다.").map((f) => f.gym).sort(), ["park-gangnam", "park-jongno"]);
  assert.deepEqual(days("서울숲클라이밍 종로점: 매주 수요일 정규 세팅, 매주 목요일 위클리 세팅").map((f) => [f.gym, f.v]), [["seoulforest-jongno", 3], ["seoulforest-jongno", 4]]);
});
test("체감과 이용권 값", () => {
  assert.deepEqual(read("더클라임 마곡점은 난이도가 매콤한 편입니다.").facts.map((f) => [f.gym, f.kind, f.v]), [["theclimb-magok", "feel", 1]]);
  assert.equal(read("클라이밍파크 | 성수 등 | 일일권 20,000원 / 1개월권 130,000원").facts[0].v, 20000);
  assert.equal(read("더클라임 강남점 | 일일 이용권 + 체험강습 30,000원").facts.length, 0);
});
test("출처 제목에만 나오거나 폐점했다고 밝힌 지점", () => {
  assert.equal(read("[더클라임 서울대점 후기](https://a.b/c)").closed.length, 0);
  assert.equal(read("더클라임 신사점은 폐점했습니다.").closed[0].aware, true);
});
const why = (t) => read(t).facts.filter((f) => ["learn", "room", "endure", "wash"].includes(f.kind)).map((f) => `${f.gym} ${f.kind}`);
test("암장을 고르는 이유", () => {
  assert.deepEqual(why("더클라임 양재점: 샤워실, 세족실 등 편의시설이 쾌적합니다."), ["theclimb-yangjae wash"]);
  assert.deepEqual(why("서울숲클라이밍 종로점: 초보자를 위한 강습 별도 공간이 마련되어 있습니다."), ["seoulforest-jongno learn"]);
  assert.deepEqual(why("- 서울숲클라이밍 구로점: 지구력 벽과 트레이닝 공간이 있습니다."), ["seoulforest-guro endure"]);
});
test("체인 자랑, 어렵다는 말, 다른 암장 이야기는 이유가 아니다", () => {
  assert.deepEqual(why("더클라임 강남점, 양재점: 국내 최대 규모 체인으로 대형 지점이 많습니다."), []);
  assert.deepEqual(why("피커스 종로점의 메인벽은 초보에게 어려운 편이지만 좋습니다."), []);
  assert.deepEqual(why("더클라임 논현점: 좋습니다.\n- 더플라스틱 염창점: 지하에 지구력벽이 있습니다."), []);
});
test("괄호 안 동네 이름은 지점이 아니다", () => assert.deepEqual(why("더클라임 논현점 (강남/서초): 초보자 프로그램이 체계적입니다."), ["theclimb-nonhyeon learn"]));
test("붙여 넣은 글의 줄임말", () => {
  assert.deepEqual(read(spell("더클 신림점, 손상원 강남점, 서울숲 구로점, 클팍 성수점", places)).brands.flatMap((b) => b.gyms).sort(), ["park-seongsu", "seoulforest-guro", "son-gangnam", "theclimb-sillim"]);
  assert.equal(spell("더클라임, 손상원클라이밍짐, 서울숲클라이밍 구로점", places), "더클라임, 손상원클라이밍짐, 서울숲클라이밍 구로점");
});
test("다른 암장의 동네 이름과 지점마다 다르다는 말은 그 지점 이야기가 아니다", () => {
  assert.deepEqual(read("- 더클라임 강남점 매주 수요일 세팅\n\n- 클라임원(성수) 교육 프로그램이 체계적이라 입문자에게 추천.").facts.filter((f) => f.kind !== "every").map((f) => f.gym), ["theclimb-gangnam"]);
  assert.deepEqual(read("클라이밍파크 강남점: 초보자를 위한 친절한 강습으로 유명하며, 지점에 따라 입문 프로그램 운영").facts, []);
});
const every = (t) => read(t).facts.filter((f) => f.kind === "every").map((f) => [f.gym ?? f.brand, f.v]);
test("다른 암장의 주기는 우리 암장에 붙지 않는다", () => {
  assert.deepEqual(every("서울숲클라이밍 영등포점은 매주, 스포츠아일랜드와 퍼즐클라이밍은 2주마다 문제가 바뀝니다."), [["seoulforest-yeongdeungpo", 1]]);
  assert.deepEqual(every("매주 문제가 바뀌는 서울숲클라이밍 영등포점, 2주마다 업데이트되는 다산 퍼즐클라이밍을 추천해요.").filter(([, v]) => v === 2), []);
});
test("지점을 옮겨 다니면 매주라는 말은 그 지점의 주기가 아니다", () => {
  assert.deepEqual(every("더클라임(양재, 마곡 등)은 전 지점 교차 이용이 가능해 매주 새 문제를 즐길 수 있습니다."), []);
  assert.deepEqual(every("더클라임(마곡점, 신림점)은 각 지점마다 매주 새 세팅이 올라옵니다."), [["theclimb", 1]]);
});
test("견주려고 부른 이름과 표의 다른 암장 줄은 그 암장 이야기가 아니다", () => {
  const gyms = (t) => read(t).facts.map((f) => f.gym);
  const t = "더클라임과 더불어 양대 산맥으로 꼽히는 대형 클라이밍장입니다 (성수점, 신논현점 등 운영).\n초보자들이 안전하게 떨어지는 낙법(발딩)부터 홀드 잡는 요령까지 세심하게 잘 가르쳐 준다는 평이 많습니다.";
  assert.deepEqual(gyms(t), []); // 누구 이야기인지 모르면 버린다
  assert.ok(gyms(`### 2. 클라이밍파크\n${t}`).length && gyms(`### 2. 클라이밍파크\n${t}`).every((g) => g.startsWith("park-")));
  assert.deepEqual(gyms("| 볼더링장 | 세팅 교체 주기 | 눈에 띄는 특징 |\n|---|---:|---|\n| 서울숲 클라이밍 영등포점 | 매주 | 초보부터 상급자까지 폭넓은 문제 구성 |\n| 충북 오창 스포츠아일랜드 | 2주 | 12미터 리드존과 지구력 벽 |").filter((g) => g !== "seoulforest-yeongdeungpo"), []);
  assert.deepEqual(why("| 서울숲 클라이밍 영등포점 | 매주 | 문제가 다양함 |\n| 충북 오창 스포츠아일랜드 | 2주 | 12미터 리드존과 지구력 벽 |"), []);
  assert.deepEqual(days("### 피커스 클라이밍\n| 세팅 주기 | 매주 월요일 | 섹터별 |").map((f) => f.brand), ["peakers"]); // 칸 이름으로 시작하는 줄은 위의 암장
  assert.deepEqual(why("피커스 종로점: 대형 쇼핑몰 안에 있습니다."), []);
});
test("여러 지점을 묶어 한 말에는 표시를 단다", () => {
  const group = (t) => Object.fromEntries(read(t).facts.map((f) => [`${f.gym} ${f.kind}`, !!f.group]));
  assert.deepEqual(group("클라이밍파크 (성수, 강남, 종로 등) | 매주 월요일 정규 세팅"), Object.fromEntries(["seongsu", "gangnam", "jongno"].flatMap((g) => [[`park-${g} day`, true], [`park-${g} every`, true]])));
  assert.equal(group("서울숲클라이밍 (종로점, 건대점 등)\n- 매주 수요일 정규 세팅")["seoulforest-jongno day"], true); // 아는 지점이 하나뿐이어도 나열이다
  assert.equal(group("더클라임 논현점 (강남/서초): 초보자 프로그램이 체계적입니다.")["theclimb-nonhyeon learn"], false);
  const both = "클라이밍파크 (성수, 강남 등)은 매주 월요일 세팅합니다.\n클라이밍파크 성수점은 매주 월요일 세팅합니다.";
  assert.deepEqual([group(both)["park-seongsu day"], group(both)["park-gangnam day"]], [false, true]); // 콕 집은 말이 먼저
});
test("트레이닝존만으로는 지구력벽이나 보드가 있다고 보지 않는다", () => {
  assert.deepEqual(why("더클라임 양재점: 넓은 트레이닝존이 있습니다.").filter((w) => w.endsWith("endure")), []);
  assert.deepEqual(why("더클라임 양재점: 트레이닝존에 킬터보드가 있습니다."), ["theclimb-yangjae endure"]);
});
test("주기가 갈리는 말은 매주로도 격주로도 세지 않는다", () => {
  assert.deepEqual(every("더클라임은 벽을 섹터로 나누어, 매주 혹은 2주에 한 번씩 새로운 문제로 바꿉니다."), []);
  assert.deepEqual(every("더클라임은 매주 또는 격주로 세팅합니다."), []);
  assert.deepEqual(every("더클라임은 매주 혹은 2주마다, 피커스는 매주 문제를 바꿉니다."), [["peakers", 1]]);
});
test("문 닫은 홍대점은 이름이 분명할 때만 세고, 남의 글을 옮긴 말은 따로 둔다", () => {
  const shut = (t) => read(t).closed.map((c) => [c.id.replace("theclimb-", ""), c.aware ? "told" : c.via ? "via" : "wrong"]);
  assert.deepEqual(shut("더클라임 (강남점, 양재점, 홍대점, 신림점 등)"), [["hongdae-b", "wrong"]]);
  assert.deepEqual(shut("더클라임은 연남, 홍대, 마곡, 신림 등에 지점이 있습니다."), [["hongdae-b", "wrong"]]);
  assert.deepEqual(shut("더클라임은 강남, 홍대, 마곡, 신림 등에 지점이 있습니다."), []); // 홍대입구역 앞 연남점일 수 있다
  assert.deepEqual(shut("한 블로그는 더클라임 연남점, 신사점, 강남점을 열거했습니다."), [["sinsa", "via"]]);
  assert.deepEqual(shut("한 블로그는 더클라임 신사점을 꼽았습니다.\n더클라임 신사점을 추천해요."), [["sinsa", "wrong"]]);
  assert.deepEqual(shut("### 더클라임\n- 국내 최대 클라이밍짐입니다.\n- 홍대점은 2026년 5월 17일 폐점했습니다."), [["hongdae-b", "told"]]);
  assert.deepEqual(shut("### 더클라임\n* 볼더링 전문 클라이밍장입니다.\n* 주요 지점: 강남점, 양재점, 신림점, 연남점, 신사점 등"), [["sinsa", "wrong"]]); // 앞줄에 이름이 없어도 지점을 늘어놓은 줄
});
test("문 닫은 지점을 말한 답변 세기", () => {
  const say = (ai, week, t) => ({ ai, week, q: "q", ...read(t) });
  const n = shutNews([
    say("가", "2026-12-20", "더클라임 신사점과 서울대점을 추천해요."),
    say("가", "2026-12-13", "더클라임 신사점을 추천해요."),
    say("나", "2026-12-20", "한 블로그는 더클라임 신사점을 꼽았어요."),
    say("나", "2026-12-20", "더클라임 신사점은 폐점했습니다."),
    say("나", "2026-12-20", "더클라임 양재점을 추천해요."),
    say("나", "2026-12-20", "피커스 종로점을 추천해요."),
    say("다", "2026-06-21", "더클라임 신사점을 추천해요."), // 문 닫기 전
  ], G.closed);
  assert.deepEqual([n.named, n.wrong, n.via, n.told], [5, 2, 1, 1]);
  assert.deepEqual(n.ais.map((a) => [a.ai, a.wrong, a.named]), [["가", 2, 2], ["나", 0, 3]]);
  assert.deepEqual(n.spots.map((s) => [s.id, s.n, s.days]), [["theclimb-sinsa", 2, 175], ["theclimb-snu", 1, 553], ["theclimb-hongdae-b", 0, 0]]);
  assert.deepEqual(n.spots.map((s) => s.of), [5, 5, 5]);
  const of = shutNews([say("가", "2026-06-21", "더클라임 양재점을 추천해요."), say("가", "2026-12-20", "더클라임 신사점을 추천해요."), say("가", "2026-12-20", "피커스 종로점을 추천해요.")], G.closed).spots;
  assert.deepEqual(Object.fromEntries(of.map((s) => [s.id, [s.n, s.of]])), { "theclimb-sinsa": [1, 1], "theclimb-snu": [0, 2], "theclimb-hongdae-b": [0, 2] }); // 분모는 그 지점이 닫은 뒤의 답변만
});
test("홍대점이라고만 쓴 답변은 세지 않고 뺀 수를 돌려준다", () => {
  const n = shutNews(["더클라임 (양재점, 홍대점, 신림점 등)", "더클라임 (양재점, 홍대점, 연남점 등)", "더클라임 B 홍대점을 추천해요.", "더클라임 (홍대점, 신사점 등)"].map((t) => ({ ai: "가", week: "2026-12-20", q: "q", ...read(t) })), G.closed);
  assert.deepEqual([n.named, n.wrong, n.vague], [4, 3, 1]);
  assert.deepEqual(n.spots.map((s) => [s.id, s.n]), [["theclimb-hongdae-b", 2], ["theclimb-sinsa", 1], ["theclimb-snu", 0]]);
});
test("리드 시설의 실내벽 높이와 내리는 역을 안내와 맞댄다", () => {
  const { places } = JSON.parse(fs.readFileSync(new URL("../data/lead.json", import.meta.url)));
  const lead = [
    ["가", "2026-12-20", "- 북한산 국제 클라이밍 센터: 실내에 15m 높이의 리드벽이 있습니다."],
    ["가", "2026-12-13", "- 북한산 국제 클라이밍 센터: 실내에 높이 12m, 폭 18m의 리드벽이 있습니다. 외벽은 15m입니다."],
    ["나", "2026-12-13", "- 북한산 국제 클라이밍 센터: 실내에서 약 12m~15m 높이의 리드를 탑니다."],
    ["나", "2026-12-20", "- 북한산클라이밍센터와 디스커버리 클라임스퀘어 ICN은 높이 15m급 리드벽을 갖췄습니다."],
    ["다", "2026-12-20", "- 디스커버리 클라임스퀘어 ICN (인천 서구, 마두역): 리드와 볼더링을 갖춘 대형 암장입니다."],
    ["나", "2026-12-06", "- 디스커버리 클라임스퀘어 ICN\n  - 위치: 인천 서구 완정로 70 (인천지하철 2호선 마전역 1번 출구 앞)"],
  ].flatMap(([ai, week, t]) => readLead(t, places).map((x) => ({ ai, week, q: "q", ...x })));
  const n = leadNews(lead, places).map((r) => [r.id, r.kind, r.said, r.right, r.wrong, r.mixed, r.values, r.ais, r.last?.week]);
  assert.deepEqual(n, [["bukhansan", "height", 3, 1, 1, 1, [15], ["가"], "2026-12-20"], ["icn", "stop", 2, 1, 1, 0, ["마두"], ["다"], "2026-12-20"]]);
});
test("다른 시설의 위치를 설명하느라 이름만 나온 줄은 그 시설 이야기로 읽지 않는다", () => {
  const { places } = JSON.parse(fs.readFileSync(new URL("../data/lead.json", import.meta.url)));
  const r = readLead("* **북한산 국제 클라이밍 센터 (서울 은평구)**\n  * **특징:** 서울시 산악문화체험센터 또는 북한산 인근에 있는 공공 시설입니다. 높이 15m의 벽을 포함한 실내 리드벽이 있습니다.\n* **서울특별시 산악문화체험센터 (서울 마포구 상암동)**\n  * **특징:** 실내에 12m 리드벽을 갖춘 복합 문화 공간입니다.", places);
  assert.deepEqual(r.map((x) => [x.id, x.m]), [["bukhansan", [15]], ["mcc", [12]]]);
  assert.match(r[1].quote, /12m/);
});
test("산악문화체험센터의 시간은 시간을 말한 답변을 분모로 센다", () => {
  const x = (week, h) => ({ week, q: "q", ai: "가", id: "mcc", h });
  assert.deepEqual(leadHours([x("2026-12-20", "화~금10:00~21:00"), x("2026-12-13", "수~금12:00~21:00"), x("2026-12-06", "")], [{ id: "mcc", wrongHours: "화~금10:00~21:00" }]), [{ id: "mcc", n: 1, of: 2, ais: 1, weeks: 1 }]);
});
test("화면의 숫자마다 분모와 기간을 준다", () => {
  const a = (week, ai, t) => ({ week, ai, q: "q", ...read(t) });
  const c = counter([a("2026-12-20", "가", "더클라임 강남점은 매주 수요일에 새 문제를 세팅해요."), a("2026-12-13", "나", "더클라임 강남점과 더클라임 양재점이 좋아요."), a("2026-12-13", "가", "피커스는 매주 월요일에 새 문제를 세팅해요."), a("2026-12-13", "다", "피커스 종로점을 추천해요.")], G.gyms), g = (id) => G.gyms.find((x) => x.id === id);
  assert.deepEqual(c.span, { from: "2026-12-13", to: "2026-12-20", weeks: 2, all: 4 });
  assert.deepEqual(c.named(g("theclimb-gangnam")), { n: 2, ais: 2, weeks: 2, of: 4 });
  assert.deepEqual(c.said(g("theclimb-gangnam"), "day", [3]), { n: 1, ais: 1, weeks: 1, of: 2, brand: false });
  assert.deepEqual(c.said(g("peakers-jongno"), "day"), { n: 1, ais: 1, weeks: 1, of: 2, brand: true });
  assert.equal(c.said(g("theclimb-yangjae"), "day"), null);
});

test("답변마다 한 칸인 벽은 저장된 자료에서도 shutNews와 늘 같다", () => {
  const D = JSON.parse(fs.readFileSync(new URL("../data/genrank.json", import.meta.url)));
  const same = (answers) => {
    const wall = shutWall(answers, G.closed), n = shutNews(answers, G.closed), count = (l, is) => l.filter((x) => x.is === is).length;
    assert.equal(wall.length, n.named);
    for (const is of ["wrong", "via", "told", "vague"]) assert.equal(count(wall, is), n[is], is);
    assert.equal(count(wall, "ok"), n.named - n.wrong - n.via - n.told - n.vague);
    for (const a of n.ais) assert.deepEqual([a.named, a.wrong], [wall.filter((x) => x.ai === a.ai).length, count(wall.filter((x) => x.ai === a.ai), "wrong")]);
    for (const s of n.spots) assert.equal(s.n, wall.filter((x) => x.is === "wrong" && x.shut.includes(s.id)).length, s.id);
    return wall;
  };
  const kept = new Set(D.answers.flatMap((a) => [...a.closed, ...a.facts].map((x) => x.quote))), gyms = new Set(G.gyms.map((g) => g.id));
  for (const x of same(D.answers)) {
    assert.ok(x.ai && /^\d{4}-\d\d-\d\d$/.test(x.week) && D.questions.some((q) => q.slug === x.q) && x.href.endsWith(`/q/${x.q}`));
    assert.ok(x.quote === "" ? x.is === "ok" : kept.has(x.quote) && x.quote.length <= 98, x.quote);
    assert.equal(x.shut.length > 0, x.is !== "ok");
    assert.ok(x.gyms.every((id) => gyms.has(id)));
  }
  for (const w of new Set(D.answers.map((a) => a.week))) same(D.answers.filter((a) => a.week === w));
});
test("벽 한 칸의 상태와 인용", () => {
  const say = (t, week = "2026-12-20") => ({ ai: "가", week, q: "q", ...read(t) });
  const wall = shutWall([
    say("더클라임 신사점과 양재점을 추천해요."),
    say("한 블로그는 더클라임 신사점을 꼽았어요."),
    say("더클라임 신사점은 폐점했습니다."),
    say("더클라임 (양재점, 홍대점, 신림점 등)"),
    say("더클라임 양재점이 있어요."),
    say("더클라임 양재점은 초보에게 추천해요."),
    say("피커스 종로점을 추천해요."),
    say("더클라임 신사점을 추천해요.", "2026-06-21"), // 문 닫기 전
  ], G.closed);
  assert.deepEqual(wall.map((x) => x.is), ["wrong", "via", "told", "vague", "ok", "ok"]);
  assert.deepEqual([wall[0].shut, wall[0].gyms], [["theclimb-sinsa"], ["theclimb-yangjae"]]);
  assert.equal(wall[4].quote, ""); // 저장된 말이 없으면 지어내지 않는다
  assert.match(wall[5].quote, /초보에게 추천/);
});
test("질문마다 받은 답변과 읽은 말", () => {
  const D = JSON.parse(fs.readFileSync(new URL("../data/genrank.json", import.meta.url))), l = askNews(D, G.closed), sum = (f) => l.reduce((n, x) => n + f(x), 0);
  assert.equal(l.length, D.questions.length);
  assert.equal(new Set(l.map((x) => x.path)).size, l.length);
  assert.equal(sum((x) => x.n), D.answers.length);
  assert.equal(sum((x) => x.facts.reduce((n, f) => n + f.list.length, 0)), D.answers.flatMap((a) => a.facts).length);
  const n = shutNews(D.answers, G.closed);
  assert.deepEqual([sum((x) => x.shut?.n ?? 0), sum((x) => x.shut?.of ?? 0)], [n.wrong, n.named]);
  for (const x of l) {
    assert.ok(/^[가-힣A-Za-z0-9-]+$/.test(x.path) && x.href.endsWith(`/q/${x.slug}`));
    assert.equal(x.ais.reduce((k, a) => k + a.n, 0), x.n);
    for (const f of x.facts) assert.ok(f.n <= x.n && f.n <= f.list.length);
    if (x.lead) assert.ok(x.lead.n <= x.n);
  }
  assert.deepEqual(askNews({ questions: [{ slug: "new", text: "새 질문?" }], answers: [] }, G.closed)[0], { slug: "new", text: "새 질문?", path: "새-질문", href: "https://www.genrank.com/ko-kr/q/new", n: 0, from: null, to: null, weeks: 0, ais: [], facts: [], lead: null, shut: null });
});

test("답변이 말한 지점을 인용에 나온 차례대로", () => {
  const go = (t, week = "2026-12-20") => route({ ai: "가", week, q: "q", ...read(t) }, G).map((x) => [x.name, x.id?.replace("theclimb-", "") ?? null, x.shut, x.why]);
  assert.deepEqual(go("더클라임: 양재, 연남, 홍대, 일산, 신사, 강남 등에 지점이 있어요."), [["양재", "yangjae", false, null], ["연남", "yeonnam", false, null], ["홍대", "hongdae-b", true, "beside"], ["일산", null, false, null], ["신사", "sinsa", true, "name"], ["강남", "gangnam", false, null]]);
  assert.deepEqual(go("더클라임 B 홍대점을 추천해요."), [["B 홍대점", "hongdae-b", true, "name"]]);
  assert.deepEqual(go("더클라임 (양재점, 홍대점, 신림점 등)"), [["양재점", "yangjae", false, null], ["홍대점", null, null, "unsure"], ["신림점", "sillim", false, null]]); // 연남점을 따로 말하지 않아 어느 지점인지 모른다
  assert.deepEqual(go("더클라임은 지점이 많고, 신사점, 양재점이 있어요.").map((x) => x[0]), ["신사점", "양재점"]);
  assert.deepEqual(go("더클라임 신사점은 폐점했습니다."), []); // 가라고 한 답이 아니다
  assert.deepEqual(go("더클라임 양재점은 초보에게 추천해요."), []); // 이름 하나로는 차례를 알 수 없다
  assert.deepEqual(go("더클라임 논현점(강남/서초): 초보에게 추천해요."), []); // 괄호 속은 동네 이름
  assert.deepEqual(go("더클라임 (신사점, 양재점)을 추천해요.", "2026-06-21"), []); // 닫기 전에는 떨어지지 않는다
});
test("98자에서 잘린 이름은 넣지 않는다", () => {
  const cut = (quote) => route({ week: "2026-12-20", facts: [], brands: [{ id: "theclimb", gyms: ["theclimb-yeonnam"] }], closed: [{ id: "theclimb-sinsa", aware: false, quote }] }, G).map((x) => x.name);
  assert.deepEqual(cut("…당점, 신사점, 강남점, 양재…"), ["신사점", "강남점"]);
  assert.deepEqual(cut("…사당, 신사, 강남, 양재…"), ["신사", "강남"]);
});
test("저장된 자료의 루트: 닫은 곳을 있다고 한 답에서만 떨어지고, 새 주와 떨어질 답이 없는 주도 된다", () => {
  const D = JSON.parse(fs.readFileSync(new URL("../data/genrank.json", import.meta.url))), falls = (a) => route(a, G).filter((x) => x.shut), ids = new Set([...G.gyms, ...G.closed].map((g) => g.id));
  for (const a of D.answers) {
    const l = route(a, G), [w] = shutWall([a], G.closed), quotes = [...a.closed, ...a.facts].map((x) => x.quote);
    if (w?.is === "wrong" || w?.is === "via") { assert.ok(falls(a).length); assert.ok(falls(a).every((x) => w.shut.includes(x.id))); if (!a.path) assert.equal(falls(a).length, w.shut.length); } else assert.equal(falls(a).length, 0);
    if (!l.length) continue;
    // 이름은 저장된 인용 하나에 그 차례대로 있다(전문에서 뽑은 차례는 인용보다 길 수 있다)
    if (!a.path) assert.ok(quotes.some((q) => l.reduce((at, x) => (at < 0 ? at : q.indexOf(x.name, at) < 0 ? -1 : q.indexOf(x.name, at) + x.name.length), 0) > 0), l.map((x) => x.name).join());
    for (const x of l) { assert.ok(x.id === null || ids.has(x.id)); assert.equal(x.shut === false, x.why === null); }
  }
  // 새 주: 닫은 지점을 말한 답이 하나도 없으면 루트는 있어도 떨어지지 않는다
  const next = ["더클라임: 양재, 연남, 강남, 신림에 지점이 있어요. 양재는 샤워실이 있고 초보에게 추천해요.", "- 더클라임 양재점, 연남점, 강남점은 초보에게 추천해요."].map((t) => ({ ai: "가", week: "2027-01-03", q: "q", ...read(t) }));
  assert.ok(next.some((a) => route(a, G).length > 2));
  assert.equal(next.flatMap(falls).length, 0);
  assert.equal(shutNews(next, G.closed).wrong, 0);
  assert.deepEqual(route({ week: "2027-01-03", facts: [], brands: [], closed: [] }, G), []);
});

test("전문에서 지점을 셋 이상 늘어놓은 문장 하나의 차례", () => {
  const path = (t) => read(t).path?.map(([n, id]) => [n, id?.replace("theclimb-", "") ?? null]);
  assert.deepEqual(path("### 더클라임\n- 주요 지점: 강남점, 양재점, 홍대점, 연남점, 일산점 등"), [["강남점", "gangnam"], ["양재점", "yangjae"], ["홍대점", "hongdae-b"], ["연남점", "yeonnam"], ["일산점", null]]);
  assert.deepEqual(path("| 더클라임 | 지점이 많음 | 양재, 강남, 신사 |"), [["양재", "yangjae"], ["강남", "gangnam"], ["신사", "sinsa"]]);
  for (const t of [
    "더클라임 강남점이 좋아요. 더클라임 양재점도 있어요. 더클라임 연남점도 있어요.", // 흩어진 이름은 잇지 않는다
    "더클라임 강남점, 양재점이 있어요.", // 둘뿐
    "클라이밍파크 (성수, 강남, 종로)", // 다른 브랜드
    "더클라임을 추천해요.\n원하시면 지역(예: 홍대, 성수, 강남 등)을 알려 주세요.", // 되묻는 말
    "한 블로그는 더클라임 연남점, 홍대점, 신사점, 강남점을 꼽았어요.", // 옮긴 말
  ]) assert.equal(path(t), undefined, t);
  const a = { ai: "가", week: "2026-12-20", q: "q", ...read("더클라임: 양재, 연남, 홍대, 신사, 일산 등이 있어요.") };
  assert.deepEqual(route(a, G).map((x) => [x.name, x.shut, x.why]), [["양재", false, null], ["연남", false, null], ["홍대", true, "beside"], ["신사", true, "name"], ["일산", false, null]]);
  assert.deepEqual(route({ ...a, path: [["강남", "theclimb-gangnam"], ["신사", "theclimb-sinsa"], ["양재", "theclimb-yangjae"]] }, G).map((x) => x.name), ["강남", "신사", "양재"]); // 전문의 차례가 인용보다 먼저
  assert.deepEqual(path("더클라임 강남점, 신사점, 양재점이 있어요.\n더클라임은 마곡, 신림, 사당, 이수, 성수에도 있어요.").map((x) => x[0]), ["강남점", "신사점", "양재점"]); // 닫은 지점이 든 문장이 먼저
  assert.deepEqual(route({ ...a, ...read("더클라임 B 홍대점을 추천해요.\n더클라임은 마곡, 신림, 사당에 있어요.") }, G).map((x) => x.name), ["B 홍대점"]);
  assert.deepEqual(path("더클라임: 홍대/연남점, 강남점, 양재점, 신림점").map((x) => x[0]), ["연남점", "강남점", "양재점", "신림점"]);
  assert.deepEqual(route({ ...a, ...read("더클라임은 강남·논현·마곡·양재·홍대 등에 있어요.") }, G).map((x) => [x.name, x.shut]).at(-1), ["홍대", null]); // 연남점을 말하지 않아 어느 지점인지 모른다. 버리지 않는다
  assert.ok(route({ ...a, week: "2026-05-10" }, G).every((x) => !x.shut)); // 닫기 전
});

test("늘어놓은 끝의 \"홍대 등\"도 연남점을 따로 말했으면 닫은 홍대점이다", () => {
  const shut = (t) => read(t).closed.map((x) => x.id.replace("theclimb-", ""));
  assert.deepEqual(shut("더클라임 주요 지점: 양재, 마곡, 일산, 신림, 연남, 홍대 등 다수"), ["hongdae-b"]);
  assert.deepEqual(shut("더클라임: 양재, 마곡, 신사 등"), ["sinsa"]);
  assert.deepEqual(shut("더클라임: 양재, 마곡, 홍대 등"), []);
});

test("브랜드 이름이 목록 뒤에 있거나, 사이 줄이 \"클라이밍 체인\"이라고 해도 그 브랜드의 지점이다", () => {
  const ids = (t) => { const a = read(t); return [a.path?.map((x) => x[0]), a.closed.map((x) => x.id.replace("theclimb-", ""))]; };
  assert.deepEqual(ids("주요 지점: 양재, 마곡, 일산, 신림, 연남, 홍대 등 다수 / 공식 예약은 [더클라임 홈페이지]"), [["양재", "마곡", "일산", "신림", "연남", "홍대"], ["hongdae-b"]]);
  assert.deepEqual(ids("### 1. 더클라임\n- 국내 최대 클라이밍 체인입니다.\n- 지점: 강남, 양재, 신사 등"), [["강남", "양재", "신사"], ["sinsa"]]);
  assert.deepEqual(ids("### 1. 더클라임\n- 국내 최대 규모예요.\n- 퍼즐클라이밍은 다른 곳이에요.\n- 지점: 강남, 양재, 신사 등"), [undefined, []]); // 다른 암장 이야기로 넘어갔다
  assert.deepEqual(ids("더클라임: 양재, 문래, 이수 및 일산 등")[0], ["양재", "문래", "이수", "일산"]);
});
