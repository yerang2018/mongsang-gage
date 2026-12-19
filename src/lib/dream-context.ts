// 해몽 전에 묻는 질문 3개 (2026-11-20 예랑님 요청).
// 자유 입력이 아니라 정해진 선택지만 받아요: 개인정보가 섞여 들어가지 않고, 장터에 올라가는 해몽에도 안전해요.
export const UPCOMING_OPTIONS = ["시험", "면접", "발표", "연애", "새 출발", "평범한 일상"] as const;
export const MOOD_OPTIONS = ["벅차고 행복했어요", "편안하고 따뜻했어요", "덤덤했어요", "불안하고 답답했어요", "무섭거나 슬펐어요"] as const;
export const WHEN_OPTIONS = ["오늘·내일", "이번 주", "이번 달", "아직 몰라요"] as const;

export type Upcoming = (typeof UPCOMING_OPTIONS)[number];
export type Mood = (typeof MOOD_OPTIONS)[number];
export type When = (typeof WHEN_OPTIONS)[number];

// 프롬프트에 넣는 말. 고르지 않았으면 "없음"
export function contextLine<T extends string>(value: T | "" | undefined): string {
  return value ? value : "없음";
}

// "평범한 일상"은 특별히 앞둔 일이 없다는 뜻이라 기운 점수를 매기지 않아요
export function hasUpcomingEvent(value: string | undefined): boolean {
  return !!value && value !== "평범한 일상";
}
