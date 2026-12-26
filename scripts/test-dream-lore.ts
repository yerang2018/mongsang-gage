// 옛 해몽서 사전과 만세력 계산 시험 (AI를 부르지 않아요)
// 실행: npx tsx scripts/test-dream-lore.ts
import assert from "node:assert/strict";
import { basisOf, buildDreamPrompt, buildReadingPrompt, ReadingAISchema, ReadingSchema } from "../src/lib/dream";
import { ALL_LORE, LORE_COUNT, matchLore } from "../src/lib/dream-lore";
import { relationOf, sajuOf } from "../src/lib/saju";

const symbols = (text: string) => [...new Set(matchLore(text).entries.map((e) => e.symbol))];

// 1) 낱말 찾기: 한 글자 낱말이 다른 낱말 속에서 잘못 걸리지 않아야 해요
assert.deepEqual(symbols("불안해서 동물원 건물에서 사용 설명서 내용을 읽었다").filter((s) => ["불", "물", "용"].includes(s)), []);
assert.ok(symbols("집에 불이 났는데 따뜻했어요").includes("불"));
assert.ok(symbols("맑은 물에서 헤엄쳤어요").includes("물"));
assert.ok(symbols("커다란 용이 하늘로 올라갔어요").includes("용"));
assert.ok(symbols("황금 돼지가 품에 안겼어요").includes("돼지"));
assert.ok(symbols("뱀이 다리를 물었어요").includes("뱀"));
assert.ok(symbols("이가 빠지는 꿈").includes("이빨"));
assert.ok(!symbols("새로운 친구와 한 달 동안 말을 했다").some((s) => ["새", "달", "말"].includes(s)));
assert.ok(symbols("누군가에게 쫓겨서 도망쳤어요. 무서웠어요").includes("뒤집혀 맞는 꿈"));

// 2) 맞는 낱말이 없어도 "꿈을 살피는 법" 구절은 건네요. 구절 수는 넘치지 않게
assert.deepEqual(symbols("회사에서 회의를 했다"), ["꿈을 살피는 법"]);
assert.ok(matchLore("용과 뱀과 돼지와 소와 호랑이가 물과 불과 산과 나무와 꽃 사이에서 금과 돈을 들고 있었다").entries.length <= 24);

// 3) 사전 모양: 원문과 뜻이 비어 있지 않고, 뜻은 마침표 없이 끝나요
assert.ok(LORE_COUNT >= 300);
for (const e of ALL_LORE) assert.ok(e.original.trim() && e.meaning.trim() && !/[.。]$/.test(e.meaning), e.original);

// 4) 만세력: 계산 도구 설명서의 예시(1992-10-24 05:30 → 계유일, 일간 癸 = 수·음)
assert.deepEqual(sajuOf("1992-10-24", "05:30"), { element: "수", yinYang: "음", relation: undefined });
assert.equal(sajuOf("1992-10-24")?.element, "수"); // 태어난 시간을 몰라도 일간은 같아요
assert.equal(sajuOf(""), null);
assert.equal(sajuOf("1700-01-01"), null); // 계산 범위 밖
assert.match(relationOf({ symbol: "돼지", element: "수" }, "수"), /비화/);
assert.match(relationOf({ symbol: "물", element: "수" }, "목"), /북돋아/); // 수생목
assert.match(relationOf({ symbol: "불", element: "화" }, "목"), /키워/); // 목생화
assert.match(relationOf({ symbol: "칼", element: "금" }, "목"), /다잡는/); // 금극목
assert.match(relationOf({ symbol: "산", element: "토" }, "목"), /다스리는/); // 목극토

// 5) 지시문: 구절과 계산값은 들어가고, 생년월일은 들어가지 않아요
const lore = matchLore("황금 돼지가 집으로 들어왔어요");
const saju = sajuOf("1992-10-24", "05:30", lore.element);
const prompt = buildDreamPrompt({ dreamText: "황금 돼지가 집으로 들어왔어요", birthDate: "1992-10-24", birthTime: "05:30", characterDesc: "test", lore: lore.entries, saju });
assert.ok(prompt.includes("1. 『주공해몽(周公解夢)』 | "));
assert.ok(prompt.includes("타고난 기운(태어난 날의 일간 오행): 물(水), 음"));
assert.ok(!prompt.includes("1992") && !prompt.includes("05:30") && !prompt.includes("계유"));
const bare = buildDreamPrompt({ dreamText: "꿈", characterDesc: "test" });
assert.ok(bare.includes("[옛 해몽서 구절") && bare.includes("없음"));
// 예전 꿈에 상세 해몽을 덧붙이는 지시문에는 구절 목록이 없으니 책 이름을 지어내지 않도록 규칙만 남아요
assert.ok(buildReadingPrompt({ dreamText: "꿈", title: "t", gradeName: "길몽", score: 70, headline: "h", interpretation: "i" }).includes("목록에 없는 내용을 책에 있다고"));

// 6) 근거: AI가 적은 번호 가운데 실제로 건넨 구절만 남고, AI가 근거를 직접 써넣을 수는 없어요
const basis = basisOf({ lore_used: [1, 1, 999, 0, 2] }, lore.entries, saju);
assert.equal(basis?.lore.length, 2);
assert.equal(basis?.lore[0].original, lore.entries[0].original);
assert.equal(basis?.saju?.element, "물(水)");
assert.equal(basisOf({ lore_used: [] }, lore.entries, null), undefined);
assert.equal(basisOf({}, lore.entries, null), undefined);
assert.ok(!("basis" in ReadingAISchema.shape) && "basis" in ReadingSchema.shape);

console.log(`PASS: 옛 해몽서 구절 ${LORE_COUNT}개, 낱말 찾기, 만세력 계산, 지시문, 해몽 근거`);
