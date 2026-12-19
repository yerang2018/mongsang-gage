import assert from "node:assert/strict";
import { isValidBirthDate, todayInKorea } from "../src/lib/birth-date";
import { DreamInputSchema } from "../src/lib/dream-input";
import { previewOf } from "../src/lib/dream-preview";
import { cleanPhotoQuery, photoOf, pickIndex } from "../src/lib/photo";
import { auraScoreOf, buildDreamPrompt, buildReadingPrompt, DreamAISchema, readingOf, type DreamAI } from "../src/lib/dream";

assert.equal(todayInKorea(new Date("2026-11-08T16:00:00Z")), "2026-11-09");
assert.equal(isValidBirthDate("", "2026-11-09"), true);
assert.equal(isValidBirthDate("2000-02-29", "2026-11-09"), true);
assert.equal(isValidBirthDate("2001-02-29", "2026-11-09"), false);
assert.equal(isValidBirthDate("2000-13-01", "2026-11-09"), false);
assert.equal(isValidBirthDate("2000-04-31", "2026-11-09"), false);
assert.equal(isValidBirthDate("2026-11-10", "2026-11-09"), false);
assert.equal(isValidBirthDate("2000-1-1", "2026-11-09"), false);
assert.equal(isValidBirthDate("1899-01-01", "2026-11-09"), false);

assert.equal(DreamInputSchema.safeParse({ dreamText: "열 글자가 넘는 꿈 내용입니다" }).success, true); // 판매 서약은 팔 때만 (2026-12-20)
assert.equal(DreamInputSchema.safeParse({ dreamText: "짧은 꿈" }).success, false);
const dreamText = "커다란 돼지가 들어와 제 품에 안겼어요.";
assert.equal(DreamInputSchema.parse({ dreamText }).birthDate, "");
assert.equal(DreamInputSchema.parse({ dreamText, birthDate: "2000-02-29" }).birthDate, "2000-02-29");
assert.equal(DreamInputSchema.safeParse({ dreamText, birthDate: "2001-02-29" }).success, false);
assert.equal(DreamInputSchema.safeParse({ dreamText, birthDate: "9999-01-01" }).success, false);
const oldClient = DreamInputSchema.parse({ dreamText, tomorrowEvent: "예전 입력" });
assert.equal("tomorrowEvent" in oldClient, false);
assert.equal("lucky" in DreamAISchema.shape, false);

const prompt = buildDreamPrompt({ dreamText: "$& {{birth_date}}가 적힌 종이를 봤어요", birthDate: "2000-02-29", characterDesc: "test" });
assert.ok(prompt.includes("$& {{birth_date}}가 적힌 종이를 봤어요"));
assert.ok(prompt.includes("- 생년월일(양력, 선택): 2000-02-29"));
assert.ok(prompt.includes('"징조"'));
assert.ok(!prompt.includes("내일 있는 일"));
assert.ok(!prompt.includes('"lucky"'));
const withoutDate = buildDreamPrompt({ dreamText, characterDesc: "test" });
assert.ok(withoutDate.includes("- 생년월일(양력, 선택): 없음"));
const reading = buildReadingPrompt({ dreamText, title: "돼지 꿈", gradeName: "길몽", score: 75, headline: "좋은 기운", interpretation: "예시 풀이" });
assert.ok(reading.includes('"징조"'));
console.log("PASS: optional/full birth date, invalid/future date rejection, old-client compatibility, prompt substitution, and removed lucky fields");

// 2026-11-20: 해몽 전 질문 3개, 쓰는 때·오늘 할 행동 한 줄, 기운 점수
const base = { dreamText: "돼지가 금화를 물고 집으로 들어왔어요" };
assert.equal(DreamInputSchema.safeParse(base).success, true); // 질문은 모두 건너뛸 수 있음
assert.equal(DreamInputSchema.safeParse({ ...base, upcoming: "면접", mood: "벅차고 행복했어요", when: "이번 주" }).success, true);
assert.equal(DreamInputSchema.safeParse({ ...base, upcoming: "내 전화번호는 010" }).success, false); // 자유 입력은 받지 않음
const ctxPrompt = buildDreamPrompt({ dreamText, characterDesc: "test", upcoming: "면접", mood: "덤덤했어요", when: "이번 주" });
assert.ok(ctxPrompt.includes("- 요즘 가장 앞둔 일(선택): 면접"));
assert.ok(ctxPrompt.includes("- 꿈에서 느낀 기분(선택): 덤덤했어요"));
assert.ok(ctxPrompt.includes("- 그 일까지 남은 때(선택): 이번 주"));
assert.ok(withoutDate.includes("- 요즘 가장 앞둔 일(선택): 없음"));
assert.equal(auraScoreOf(100), 98);
assert.equal(auraScoreOf(3), 20);
assert.equal(auraScoreOf(Number.NaN), 50);
const ai: DreamAI = {
  safety_flag: false, title: "t", symbols: ["돼지"], symbol_readings: [{ symbol: "돼지", meaning: "m" }], scene_reading: "s",
  score_parts: { symbol: 40, feeling: 8, action: 9, vividness: 5 }, luck_reason: "r", luck_tags: ["합격운"], headline: "h", interpretation: "i",
  fortune_timing: "면접 전날 밤에 떠올려 보세요", advice: { do: "d", avoid: "a" }, today_action: " 예상 질문 하나에 1분 답해 보기 ",
  aura: { event: "면접", score: 120, reason: "맞아요" }, gift_recommendation: { person: "p", reason: "r", message: "m" },
};
assert.equal(readingOf(ai, "면접").aura?.score, 98);
assert.equal(readingOf(ai, "면접").today_action, "예상 질문 하나에 1분 답해 보기");
assert.equal(readingOf(ai, undefined).aura, undefined); // 앞둔 일을 고르지 않았으면 점수 없음
assert.equal(readingOf(ai, "평범한 일상").aura, undefined);
console.log("PASS: pre-reading questions, usage timing, today action, aura score");

// 2026-11-20: 태어난 시간, 전통 해몽 말투, 짧은 분량
assert.equal(DreamInputSchema.safeParse({ ...base, birthTime: "07:30" }).success, true);
assert.equal(DreamInputSchema.safeParse({ ...base, birthTime: "" }).success, true);
assert.equal(DreamInputSchema.safeParse({ ...base, birthTime: "25:99" }).success, false);
assert.ok(buildDreamPrompt({ dreamText, characterDesc: "test", birthTime: "07:30" }).includes("- 태어난 시간(선택): 07:30"));
assert.ok(withoutDate.includes("- 태어난 시간(선택): 없음"));
assert.ok(withoutDate.includes("한국 전통 해몽에서는"));
assert.ok(!withoutDate.includes("8~10문장"));
console.log("PASS: birth time, traditional voice, shorter output");

// 2026-12-20: 해몽은 서약 없이(소장이 기본), 원문 미리보기, 꿈 표지 사진
assert.equal("pledge" in DreamInputSchema.parse({ ...base, pledge: true, visibility: "shared" }), false); // 예전 화면이 보내도 무시
const long = "제가 전남친을 만났는데 뽀뽀했어요. 그리고 비밀 이야기를 했어요.";
assert.equal(previewOf(long), "제가 전남친을 만났는데...");
assert.ok(!previewOf(long)!.includes("비밀"));
assert.equal(previewOf("  "), null);
assert.equal(previewOf(null), null);
assert.ok([...previewOf("가".repeat(500))!].length <= 21); // 띄어쓰기가 없어도 앞부분만
assert.equal(cleanPhotoQuery("Koi Fish, 예랑 2026!"), "koi fish"); // 한글·숫자는 밖으로 보내지 않음
assert.equal(cleanPhotoQuery("gold coins"), "gold glitter");
assert.equal(cleanPhotoQuery(undefined), "");
assert.equal(pickIndex("a", 0), 0);
assert.ok(pickIndex("dream-id", 5) < 5);
const photo = { small: "https://images.unsplash.com/a", regular: "https://images.unsplash.com/b", author: "A", author_url: "https://unsplash.com/@a", page: "https://unsplash.com/photos/a" };
assert.deepEqual(photoOf(photo), photo);
assert.equal(photoOf({ ...photo, small: "https://evil.example/a" }), null); // 다른 사이트 그림은 쓰지 않음
assert.equal(photoOf(null), null);
assert.ok(withoutDate.includes("photo_query"));
console.log("PASS: private by default, text preview, cover photo");
