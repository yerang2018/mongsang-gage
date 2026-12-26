// 만세력 계산 (2026-12-26 예랑님 "한국천문연구원 자료로 만든 무료 공개 계산 도구도 사용해서 해몽에 반영해줘")
// manseryeok(MIT, 한국천문연구원 자료 기반)으로 태어난 날의 일간(日干) 오행을 계산해요.
// 생년월일은 여기서 계산에만 쓰고 저장하지 않아요. 결과로 남는 것은 오행 한 글자(목·화·토·금·수)와 설명 한 줄뿐이에요.
import { calculateFourPillars } from "manseryeok";
import type { Element } from "./dream-lore";

export const ELEMENT_NAME: Record<Element, string> = { 목: "나무(木)", 화: "불(火)", 토: "흙(土)", 금: "쇠(金)", 수: "물(水)" };

// 상생: 목→화→토→금→수→목 / 상극: 목→토→수→화→금→목
const FEEDS: Record<Element, Element> = { 목: "화", 화: "토", 토: "금", 금: "수", 수: "목" };
const TAMES: Record<Element, Element> = { 목: "토", 토: "수", 수: "화", 화: "금", 금: "목" };

export type SajuInfo = {
  element: Element; // 타고난 기운 (일간의 오행)
  yinYang: "음" | "양";
  // 꿈의 중심 상징과 견준 한 줄. 상징의 오행이 뚜렷하지 않으면 없음
  relation?: string;
};

// 꿈 상징의 기운(symbol)과 타고난 기운(me)의 사이
export function relationOf(symbol: { symbol: string; element: Element }, me: Element): string {
  const s = `꿈에 나온 '${symbol.symbol}'의 ${ELEMENT_NAME[symbol.element]} 기운`;
  const m = `타고난 ${ELEMENT_NAME[me]} 기운`;
  if (symbol.element === me) return `${s}은 ${m}과 같은 기운이라, 힘이 겹쳐 실리는 사이예요(비화).`;
  if (FEEDS[symbol.element] === me) return `${s}이 ${m}을 북돋아 주는 사이예요(상생).`;
  if (FEEDS[me] === symbol.element) return `${m}이 ${s}을 키워 주는 사이예요(상생). 내가 힘을 쏟아 무언가를 길러 내는 흐름이에요.`;
  if (TAMES[symbol.element] === me) return `${s}이 ${m}을 다잡는 사이예요(상극). 긴장 속에서 단단해지는 흐름이에요.`;
  return `${m}이 ${s}을 다스리는 사이예요(상극). 내가 이끌어 결실을 거두는 흐름이에요.`;
}

// 생년월일(YYYY-MM-DD, 양력)과 태어난 시간(HH:MM, 선택)으로 일간 오행을 계산. 입력이 없거나 계산 범위 밖이면 null
export function sajuOf(birthDate?: string, birthTime?: string, symbol?: { symbol: string; element: Element }): SajuInfo | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate?.trim() ?? "");
  if (!d) return null;
  const t = /^(\d{2}):(\d{2})$/.exec(birthTime?.trim() ?? "");
  try {
    // 태어난 시간을 모르면 낮 12시로 계산해요. 일간은 날짜로 정해져서 시간이 달라도 같아요
    const pillars = calculateFourPillars({ year: +d[1], month: +d[2], day: +d[3], hour: t ? +t[1] : 12, minute: t ? +t[2] : 0 });
    const element = pillars.dayElement.stem as Element;
    if (!(element in ELEMENT_NAME)) return null;
    return { element, yinYang: pillars.dayYinYang.stem as "음" | "양", relation: symbol ? relationOf(symbol, element) : undefined };
  } catch {
    return null; // 범위 밖 날짜 등: 만세력 없이 꿈 내용만으로 풀어요
  }
}
