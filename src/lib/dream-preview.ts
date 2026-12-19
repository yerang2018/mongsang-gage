// 사기 전에 보여 주는 꿈 원문 미리보기 (2026-11-22·12-20 예랑님 "사기 전에는 미리보기만, 사면 원문").
// 앞 18글자에서 잘린 낱말 하나를 뺀 뒤 "...": "제가 전남친을 만났는데 뽀뽀했어요" → "제가 전남친을 만났는데..."
// 서버에서만 불러서, 나머지 원문은 브라우저로 보내지 않아요.
const PREVIEW_LENGTH = 18;

export function previewOf(text: string | null | undefined): string | null {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return null;
  const head = [...clean].slice(0, PREVIEW_LENGTH).join("");
  const whole = head.replace(/\s\S*$/, "");
  return `${whole && whole !== head ? whole : [...clean].slice(0, 8).join("")}...`;
}
