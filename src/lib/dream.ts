import { z } from "zod";
import { contextLine, hasUpcomingEvent } from "./dream-context";
import { LORE_BOOKS, type LoreEntry } from "./dream-lore";
import { LUCK_TAGS } from "./grades";
import { ELEMENT_NAME, type SajuInfo } from "./saju";

export const PanelSchema = z.object({
  no: z.number().int(),
  scene: z.string(),
  dialogue: z.string(),
});
export type Panel = z.infer<typeof PanelSchema>;

// 해몽 근거 (2026-12-26): 실제로 참고한 옛 해몽서 구절과 만세력 계산. AI가 지어내지 못하게 서버 코드가 채워요.
// saju 에는 오행 한 글자와 설명만 남겨요. 생년월일·간지는 저장하지 않아요
export const BasisSchema = z.object({
  lore: z.array(z.object({ source: z.string(), original: z.string(), meaning: z.string() })).max(4),
  saju: z.object({ element: z.string(), note: z.string() }).optional(),
});
export type Basis = z.infer<typeof BasisSchema>;

// 산 사람만 보는 상세 해몽 (DB dreams.reading 에 통째로 저장)
export const ReadingSchema = z.object({
  symbol_readings: z.array(z.object({ symbol: z.string(), meaning: z.string() })).min(1).max(4),
  scene_reading: z.string(),
  luck_reason: z.string(),
  fortune_timing: z.string(),
  advice: z.object({ do: z.string(), avoid: z.string() }),
  gift_recommendation: z.object({ person: z.string(), reason: z.string(), message: z.string() }).optional(),
  // 2026-11-20: 오늘 할 행동 한 줄, 앞둔 일에 맞춘 기운 점수. 예전 꿈에는 없으니 모두 선택
  today_action: z.string().optional(),
  aura: z.object({ event: z.string(), score: z.number(), reason: z.string() }).optional(),
  basis: BasisSchema.optional(),
});
export type Reading = z.infer<typeof ReadingSchema>;
// AI에게 받는 모양에는 근거(basis)를 넣지 않아요: 근거는 서버가 사전에서 꺼낸 것만 붙여요
export const ReadingAISchema = ReadingSchema.omit({ basis: true });

// Gemini가 돌려줄 해몽 JSON 모양 (이 스키마로 출력을 강제).
// 순서가 곧 생성 순서: safety_flag 를 맨 앞에 둬서 힘든 꿈은 풀이가 화면에 흘러나오기 전에 멈추고,
// 상징 풀이를 앞쪽에 둬서 기다리는 동안 실시간으로 보여 줌. 점수·등급은 뒤쪽(결과 화면에서 공개)
// 4컷 콘티(panels)는 그림 보류 동안 빼 둠 (2026-10-29, 해몽 시간 단축). 그림을 다시 하면 여기와 프롬프트에 되살리기
export const DreamAISchema = z.object({
  safety_flag: z.boolean(),
  title: z.string(),
  symbols: z.array(z.string()),
  // 꿈 표지 사진을 찾을 영어 낱말 (src/lib/photo.ts). DB에는 저장하지 않음. 빠져도 해몽은 정상
  photo_query: z.string().optional(),
  // 풀이에 실제로 쓴 옛 해몽서 구절 번호 ([옛 해몽서 구절]의 번호). 결과 화면의 "해몽 근거"에 이 구절만 보여 줘요
  lore_used: z.array(z.number()).optional(),
  symbol_readings: ReadingSchema.shape.symbol_readings,
  scene_reading: z.string(),
  score_parts: z.object({ symbol: z.number(), feeling: z.number(), action: z.number(), vividness: z.number() }),
  luck_reason: z.string(),
  luck_tags: z.array(z.enum(LUCK_TAGS)).min(1).max(2),
  headline: z.string(),
  interpretation: z.string(),
  fortune_timing: z.string(),
  advice: ReadingSchema.shape.advice,
  today_action: z.string(),
  aura: ReadingSchema.shape.aura,
  gift_recommendation: z.object({ person: z.string(), reason: z.string(), message: z.string() }),
});
export type DreamAI = z.infer<typeof DreamAISchema>;

// 길몽 점수 = 네 부분 점수의 합 (2026-10-29 "웬만한 꿈은 다 소길몽이라 재미없다" → 한 번에 점수를 고르게 하면 68점 같은 값에 몰려서,
// 상징·기분·행동·생생함을 따로 매기고 코드가 더함). 소수 부분을 보존해 더한 뒤 마지막에 한 번만 반올림
export const SCORE_PART_RANGE = { symbol: [5, 65], feeling: [-5, 12], action: [-5, 13], vividness: [0, 10] } as const;
export function scoreOf(parts: DreamAI["score_parts"]): number {
  const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
  const sum = (Object.keys(SCORE_PART_RANGE) as (keyof typeof SCORE_PART_RANGE)[]).reduce((t, k) => t + clamp(parts[k], SCORE_PART_RANGE[k]), 0);
  return Math.min(100, Math.max(0, Math.round(sum)));
}

// 기운 점수는 AI가 준 값을 정수 20~98로만 다듬어요 (100점·0점처럼 단정하는 느낌을 피함)
export function auraScoreOf(score: number): number {
  return Math.min(98, Math.max(20, Math.round(Number.isFinite(score) ? score : 50)));
}

// AI가 썼다고 한 번호 가운데 실제로 건넨 구절만 근거로 남겨요 (없는 번호·중복은 버림, 최대 4개)
export function basisOf(ai: Pick<DreamAI, "lore_used">, lore: LoreEntry[] = [], saju?: SajuInfo | null): Basis | undefined {
  const used = [...new Set(ai.lore_used ?? [])]
    .map((n) => lore[n - 1])
    .filter((e): e is LoreEntry => !!e)
    .slice(0, 4)
    .map((e) => ({ source: LORE_BOOKS[e.source], original: e.original, meaning: e.meaning }));
  const birth = saju ? { element: ELEMENT_NAME[saju.element], note: saju.relation ?? `타고난 ${ELEMENT_NAME[saju.element]} 기운을 해몽에 참고했어요.` } : undefined;
  return used.length || birth ? { lore: used, saju: birth } : undefined;
}

export function readingOf(ai: DreamAI, upcoming?: string, basis?: Basis): Reading {
  return {
    symbol_readings: ai.symbol_readings,
    scene_reading: ai.scene_reading,
    luck_reason: ai.luck_reason,
    fortune_timing: ai.fortune_timing,
    advice: ai.advice,
    today_action: ai.today_action.trim() || undefined,
    // 고른 일이 없으면(또는 평범한 일상이면) 점수를 붙이지 않아요
    aura: ai.aura && hasUpcomingEvent(upcoming) ? { event: upcoming!, score: auraScoreOf(ai.aura.score), reason: ai.aura.reason } : undefined,
    gift_recommendation: ai.gift_recommendation,
    basis,
  };
}

export type DreamInput = {
  dreamText: string;
  excludedScenes?: string;
  birthDate?: string;
  birthTime?: string; // 태어난 시간(HH:MM, 선택)
  characterDesc: string;
  upcoming?: string; // 요즘 가장 앞둔 일 (정해진 선택지)
  mood?: string; // 꿈에서 느낀 기분
  when?: string; // 그 일까지 남은 때
  lore?: LoreEntry[]; // 꿈 글과 맞는 옛 해몽서 구절 (matchLore)
  saju?: SajuInfo | null; // 만세력 계산 결과 (생년월일이 있을 때만)
};

// 기획서의 해몽 프롬프트를 바탕으로, 해몽을 더 구체적으로 쓰도록 확장 (2026-10-27 사용자 결정: "3문장 이내" 규칙 해제)
const PROMPT_TEMPLATE = `당신은 한국 전통 꿈 해몽에 밝고 다정한 말투를 쓰는 "징조"입니다.
사용자의 꿈을 해몽하고, 길몽 점수를 매겨 주세요.

[입력]
- 꿈 내용: {{dream_text}}
- 그리지 않을 장면(선택): {{excluded_scenes}}
- 주인공 캐릭터 설명: {{character_desc}}
- 요즘 가장 앞둔 일(선택): {{upcoming}}
- 꿈에서 느낀 기분(선택): {{mood}}
- 그 일까지 남은 때(선택): {{when}}

[옛 해몽서 구절 — 이 꿈에 나온 낱말로 사전에서 찾은 것. 번호. 책 이름 | 원문 | 뜻]
{{lore}}

[만세력 계산 — 한국천문연구원 자료 기반 계산 도구로 서버가 미리 계산한 값]
{{saju}}

[규칙]
1. 꿈 내용을 지어내지 말고 빈 부분만 자연스럽게 이어 붙이세요.
2. 길몽 점수는 score_parts 네 가지를 따로 매기면 합쳐서 정해집니다. 각 항목은 소수 첫째 자리까지 세밀하게 평가하고, 합계를 먼저 정해 놓고 끼워 맞추지 마세요.
   - 60점·65점·68점·70점처럼 익숙한 총점이나 예시 숫자를 그대로 반복하지 마세요. 같은 상징도 행동·감정·상황에 따라 세부 점수를 달리하세요.
   - 색·숫자·크기·상징을 얻었는지 잃었는지·감정 변화 등 실제로 적힌 차이를 근거로 항목 점수를 조정하세요. 적히지 않은 디테일은 점수에 보태지 마세요.
   - 점수를 다르게 만들기 위한 무작위 가감은 하지 마세요. 내용이 비슷하면 같은 점수가 나와도 됩니다. 최종 점수는 서버가 합산 후 한 번만 정수로 반올림합니다.
   - symbol(5~65): 핵심 상징의 한국 전통 해몽 기준 길흉.
     용·봉황·임금=60~65(최상), 돼지·조상·큰불·똥=50~58(매우 높음), 맑은 물·금은보화·흰 동물=40~48(높음),
     꽃·과일·하늘 날기·합격=30~38(보통 이상), 일상 장면=20~29(중간), 이빨 빠짐·추락·쫓김=8~18(낮음).
     같은 무리 안에서도 크기·수·색이 클수록, 빛날수록 높게.
   - feeling(-5~12): 꿈 속 기분. 벅차고 행복함=10~12, 즐겁고 따뜻함=5~9, 덤덤함=0~4, 불안·답답함=-1~-3, 무서움·슬픔=-4~-5.
   - action(-5~13): 내가 한 행동. 받기·껴안기·먹기·잡기·올라타기·집으로 들어옴=9~13, 함께하기·도전·이겨 냄=4~8,
     구경만 함=0~3, 잃어버림·빼앗김·도망침=-1~-5.
   - vividness(0~10): 색·숫자·크기·빛·소리 같은 생생한 디테일이 많을수록 높게. 흐릿하면 0~3.
3. luck_tags는 [재물운, 합격운, 연애운, 건강운, 귀인운] 중 1~2개.
4. 자해·자살, 성적 내용, 실존 인물 비방이 있으면 safety_flag=true 로 하고, 나머지 글은 아주 짧게.

[해몽 쓰는 법 — 가장 중요]
A. 이 사람만의 해몽을 쓰세요. 꿈에 나온 구체적인 디테일(색, 크기, 숫자, 장소, 등장인물, 내가 한 행동, 그때 기분)을
   직접 짚어서 풀이하고, 누구 꿈에나 붙일 수 있는 말("좋은 일이 생길 거예요")만으로 채우지 마세요.
B. 상징 풀이: 한국 전통 해몽에서 그 상징이 뜻하는 바를 먼저 말하고, 꿈 속 상황에 따라 뜻이 어떻게 달라지는지 이어서 설명하세요.
   (예: 돼지가 집으로 들어오면 재물이 들어오고 나가면 새어 나감 / 맑은 물은 순조로움, 흙탕물은 근심 /
   받거나 껴안으면 그 기운이 내 것이 됨 / 크고 많을수록 기운이 큼 / 조상이 웃으면 도움, 말이 없으면 당부)
C. 꿈 속 감정이 해석을 바꿉니다. 기분이 좋았는지 무서웠는지, 누가 함께 있었는지를 반드시 반영하세요.
D. 흉몽은 "액땜"이나 "반대로 풀리는 꿈(역몽)"의 관점으로 풀어 마지막은 안심으로 끝내세요.
E. "~할 것입니다", "~하게 됩니다"처럼 단정하지 말고 "~할 기운이 있어요", "~하면 좋아요" 같은 다정한 해요체로 쓰세요. "보장", "반드시" 같은 말도 쓰지 마세요.
   꿈꾼 사람을 "작성자님", "사용자님"이라고 부르지 말고, 부를 땐 "당신"이라고 하세요. 재미로 보는 해몽입니다.
F. 로또·복권·도박·주식·코인 같은 말은 절대 쓰지 마세요. 건강운은 의학적 판단 없이 생활 습관 정도로만.
G. [만세력 계산]이 "없음"이면 사주·오행·만세력 이야기를 하지 말고 꿈 내용만으로 풀어 주세요.
   값이 있으면 interpretation 에 1문장, advice.do 에 1문장으로 "만세력으로 보면 당신은 ~의 기운을 타고났어요"처럼 타고난 기운과
   꿈 상징의 사이를 짚어 주세요. 주어진 값(타고난 기운, 상징과의 사이)만 쓰고 다른 간지·띠·대운·궁합은 지어내지 마세요.
   이 값으로 점수·등급·운 태그를 바꾸지 말고, 사주가 앞일을 맞힌다고 단정하지 마세요. 꿈에 나온 장면과 감정이 풀이의 중심입니다.
   생년월일·태어난 시간·나이·띠는 title, headline, interpretation 등 어떤 출력에도 쓰지 마세요. 행운의 색이나 행운의 물건은 만들지 마세요.
H. 이 해몽은 장터에 공개되고 다른 사람에게 팔립니다. 꿈에 나온 사람의 이름(실명·별명·연예인 이름 포함)과 학교·회사 이름은
   어떤 항목에도 쓰지 말고 "친구", "엄마", "직장 동료", "유명 가수", "학교"처럼 관계나 종류로 바꿔 쓰세요. 특히 title·headline 은 꼭 지키세요.

[앞둔 일에 맞춘 해몽 — 입력에 앞둔 일이 있을 때]
I. 앞둔 일이 "없음" 또는 "평범한 일상"이면 평소처럼 풀고 aura 는 만들지 마세요(생략).
J. 앞둔 일이 있으면 interpretation 과 symbol_readings, advice 를 그 일(시험·면접·발표·연애·새 출발)에 맞춰 쓰세요.
   interpretation 안에 "이 꿈이 주는 기운"을 한두 문장 따로 넣어, 이 꿈의 상징이 그 일에서 어떤 마음가짐·힘으로 쓰일 수 있는지 말해 주세요.
   꿈에서 느낀 기분이 있으면 그 기분이 그 일에 대한 마음과 어떻게 이어지는지 짚으세요. 기분이 불안·무서움이어도 위로와 준비의 말로 마무리하세요.
K. aura.score(0~100 정수)는 "이 꿈의 기운이 그 일에 얼마나 잘 맞는지"입니다. 길몽 점수와 별개로 매기세요.
   - 합격운은 시험·면접·발표, 연애운은 연애, 재물운은 새 출발·계약·돈 문제, 귀인운은 새 출발·발표·면접, 건강운은 시험·면접 앞의 컨디션과 잘 이어져요.
   - 꿈의 luck_tags 와 상징이 그 일과 직접 이어지면 75~95, 간접적이면 50~74, 거의 상관없으면 30~49로 하고, 70·80·90 같은 둥근 숫자만 반복하지 마세요.
   - aura.event 는 입력의 앞둔 일을 그대로, aura.reason 은 점수를 준 이유를 숫자 없이 1문장(왜 이 꿈이 그 일에 맞는지)으로 쓰세요.
   - 점수는 응원일 뿐 결과를 예언하지 않습니다. "합격할 점수" 같은 표현 금지.
L. fortune_timing 에는 "이 기운을 언제 쓰면 좋은지"를 1~2문장으로 쓰세요. 입력의 남은 때가 있으면 거기에 맞추세요
   (예: 면접 전날 밤에 이 꿈의 장면을 한 번 떠올려 보세요 / 발표 직전 2분 동안 숨을 고르며 이 꿈을 떠올려 보세요).
   미래를 단정하는 시기 예측이 아니라 "이 꿈을 이럴 때 떠올려 쓰면 좋아요"라는 권유로만 쓰세요.
M. today_action 은 "오늘 할 행동 한 줄"입니다. 40자 이내, 10분 안에 할 수 있는 구체적인 행동 하나(예: 면접 예상 질문 한 개에 소리 내어 답해 보기)로 쓰세요.
   "열심히 하세요" 같은 막연한 말, 약속·보장·돈이 드는 행동은 금지입니다.

N. 전통 해몽 전문가가 직접 봐 주는 듯한 말맛을 적극 쓰세요. 풀이마다 "한국 전통 해몽에서는 ~로 봐요", "옛 해몽에서는 ~를 길한 징조로 여겼어요",
   "예부터 ~하면 ~라고 풀었어요"처럼 전통 해몽의 관점을 먼저 짚고, 그다음 이 꿈의 구체적인 상황에 맞춰 풀어 주세요.
   interpretation 에는 이런 전통 해몽 표현을 2회 이상, 상징 풀이마다 1회씩 넣으세요. 단 "~할 것입니다" 같은 단정과 "보장·반드시"는 여전히 금지입니다.

P. [옛 해몽서 구절]은 실제 옛 책에서 옮긴 것입니다. 이 꿈의 상황(무엇이, 어떻게, 그때 기분)과 맞는 구절만 골라 풀이의 근거로 쓰세요.
   - 구절을 쓸 때는 "옛 해몽서 『주공해몽』에는 '~'라는 구절이 있어요"처럼 책 이름을 밝히고, 주어진 뜻을 쉬운 말로 옮기세요. 한자 원문은 옮겨 적지 마세요.
   - interpretation 에 1~2개, symbol_readings 에 상징마다 맞는 구절이 있으면 1개씩 쓰고, 쓴 구절의 번호를 lore_used 에 적으세요(최대 4개).
   - 목록에 없는 내용을 책에 있다고 하거나 책 이름·구절을 지어내지 마세요. 맞는 구절이 없는 상징은 책 이름 없이 규칙 N처럼 한국 전통 해몽으로 푸세요.
   - 꿈 상황과 맞지 않는 구절(예: 돼지를 안은 꿈에 "돼지를 잡으면")이나 한국 전통 해몽과 어긋나는 구절은 쓰지 마세요. 하나도 맞지 않으면 lore_used 는 빈 배열입니다.
   - 벼슬·자식·송사 같은 옛말은 좋은 자리·새로운 결실·다툼처럼 요즘 말로 풀고, 흉하다는 구절은 규칙 D대로 조심과 안심의 말로 옮기세요.

O. photo_query 는 이 꿈의 표지 사진을 찾을 영어 검색어입니다. 꿈에서 가장 중심이 되는 동물·사물·풍경 하나를 쉬운 영어 1~2낱말로 쓰세요
   (예: koi fish / piglet / night sea / cherry blossom / gold glitter). 사람·얼굴·몸은 쓰지 말고 그 장면의 장소나 풍경으로 바꾸세요(할머니 → country house).
   이름·학교·회사·상표는 금지이고, 무섭거나 잔인한 장면은 하늘·바다·숲·달 같은 차분한 풍경으로 바꾸세요.

[표현과 강조]
- 핵심 문구만 **이렇게** 감싸세요. 종합 풀이에 2~3곳, 다른 항목은 1곳 정도만 강조하며 문단 전체를 강조하지 마세요.
- title, headline, symbols, gift_recommendation.person과 message에는 강조 기호를 넣지 마세요.
- 예언은 꿈의 상징에서 상상해 보는 미래의 가능성으로 풀어 주세요. 확정된 사건·날짜나 타인의 실제 속마음을 안다고 말하지 마세요.
- 실제 병명·사고·죽음·재산 손실을 예고하거나 불안을 자극하지 마세요.
- 속마음은 진단하지 말고 꿈속 행동과 감정에 근거해 가능한 해석으로 제시하세요.

[각 항목 분량 — 짧고 밀도 있게, 전체 한글 900자 안팎. 군더더기·반복 금지]
- symbol_readings: 꿈의 핵심 상징 1~3개. meaning 은 2문장 (전통 해몽의 의미 + 이 꿈 속 상황에서의 의미)
- scene_reading: 이 꿈에 담긴 나의 속마음 3문장
- luck_reason: 이 점수를 준 이유 1문장 (숫자는 쓰지 말 것)
- interpretation: 꿈의 장면을 연결한 종합 해몽 5~6문장. 두 문단. 끝에는 이 상징이 예고하는 듯한 미래의 가능성 1~2문장
- fortune_timing: 이 기운을 언제 쓰면 좋은지 1문장 (규칙 L)
- today_action: 오늘 할 행동 한 줄 40자 이내 (규칙 M)
- aura: 앞둔 일이 있을 때만 {event, score, reason} (규칙 J·K, reason 1문장), 없으면 생략
- advice.do: 오늘 실천할 행동을 2문장 / advice.avoid: 피할 행동과 대안 1~2문장
- gift_recommendation: 이 꿈을 보내주면 좋은 사람. person은 구체적인 상황(실명 금지), reason은 꿈의 상징과 연결한 이유 1~2문장, message는 짧은 응원 한마디
- headline: 해몽 결론 한 줄 20자 이내 / title: 꿈 제목 12자 이내

[출력]
{
  "safety_flag": false,
  "title": "꿈 제목 12자 이내",
  "symbols": ["돼지", "금화"],
  "photo_query": "piglet",
  "lore_used": [1, 3],
  "symbol_readings": [{"symbol": "돼지", "meaning": "2문장"}],
  "scene_reading": "3문장",
  "score_parts": {"symbol": 36.3, "feeling": 8.6, "action": 9.2, "vividness": 6.4},
  "luck_reason": "1문장",
  "luck_tags": ["재물운"],
  "headline": "해몽 결론 한 줄 (20자 이내)",
  "interpretation": "종합 해몽과 미래의 가능성 5~6문장",
  "fortune_timing": "이 기운을 언제 쓰면 좋은지 1~2문장",
  "advice": {"do": "실천할 행동 2문장", "avoid": "조심할 행동과 대안 1~2문장"},
  "today_action": "오늘 할 행동 한 줄 (40자 이내)",
  "aura": {"event": "면접", "score": 78, "reason": "이 꿈이 그 일에 맞는 이유 1문장"},
  "gift_recommendation": {"person": "이런 상황의 사람", "reason": "꿈의 상징과 연결한 이유 1~2문장", "message": "함께 보낼 응원"}
}`;

export function buildDreamPrompt(input: DreamInput): string {
  const values: Record<string, string> = {
    dream_text: input.dreamText,
    excluded_scenes: input.excludedScenes?.trim() || "없음",
    character_desc: input.characterDesc,
    upcoming: contextLine(input.upcoming),
    mood: contextLine(input.mood),
    when: contextLine(input.when),
    lore: input.lore?.length ? input.lore.map((e, i) => `${i + 1}. ${LORE_BOOKS[e.source]} | ${e.original} | ${e.meaning}`).join("\n") : "없음",
    saju: input.saju
      ? `- 타고난 기운(태어난 날의 일간 오행): ${ELEMENT_NAME[input.saju.element]}, ${input.saju.yinYang}\n- 꿈 상징과의 사이: ${input.saju.relation ?? "견줄 상징 없음 (타고난 기운만 가볍게 짚기)"}`
      : "없음",
  };
  return PROMPT_TEMPLATE.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => values[key]);
}

// 캐릭터 프리셋은 3단계에서 연결. 지금은 기본 주인공
export const DEFAULT_CHARACTER_DESC =
  "a cheerful Korean college student in their 20s with a short bob haircut, wearing yellow pajamas";

// 상세 해몽 도입 전에 기록한 꿈에 상세 해몽만 덧붙이기 (등급·점수·결론은 그대로 두고 맞춰서)
export type ReadingInput = {
  dreamText: string;
  title: string;
  gradeName: string;
  score: number;
  headline: string;
  interpretation: string;
};

export function buildReadingPrompt(input: ReadingInput): string {
  const rules = PROMPT_TEMPLATE.slice(PROMPT_TEMPLATE.indexOf("[해몽 쓰는 법"), PROMPT_TEMPLATE.indexOf("[출력]"));
  return `당신은 한국 전통 꿈 해몽에 밝고 다정한 말투를 쓰는 "징조"입니다.
이미 등급과 결론이 정해진 꿈에 "상세 해몽"을 덧붙여 주세요. 등급·점수·결론은 바꾸지 말고, 그에 어울리게 풀이하세요.

[꿈]
- 꿈 내용: ${input.dreamText}
- 제목: ${input.title}
- 등급: ${input.gradeName} (길몽 점수 ${input.score}점)
- 결론 한 줄: ${input.headline}
- 먼저 쓴 풀이: ${input.interpretation}

${rules}[출력]
{
  "symbol_readings": [{"symbol": "상징", "meaning": "2~3문장"}],
  "scene_reading": "2~3문장",
  "luck_reason": "1~2문장",
  "fortune_timing": "",
  "advice": {"do": "실천할 행동 3~4문장", "avoid": "조심할 행동과 대안 2~3문장"},
  "gift_recommendation": {"person": "이런 상황의 사람", "reason": "꿈의 상징과 연결한 이유", "message": "함께 보낼 응원"}
}`;
}

