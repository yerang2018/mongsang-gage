import { headers } from "next/headers";

// 아이폰 앱이 보내는 표시. capacitor.config.ts 의 ios.appendUserAgent 와 같아야 해요
export const APP_USER_AGENT = "MongsangApp";

/**
 * 이 요청이 아이폰 앱 안에서 온 것인지 (서버 전용).
 * 앱에서는 결제 화면을 보여 주지 않아요: 애플은 앱 안 디지털 상품 결제를 인앱결제로만 허용하는데,
 * 인앱결제는 사업자 등록 뒤에 붙이기로 했어요 (2026-12-29 예랑님 결정 "유료 결제 없는 걸로 출시")
 */
export async function isAppRequest(): Promise<boolean> {
  return ((await headers()).get("user-agent") ?? "").includes(APP_USER_AGENT);
}
