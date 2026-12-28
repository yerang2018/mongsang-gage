// 아이폰 앱(Capacitor 껍데기) 안에서 열렸을 때만 쓰는 기기 기능. 일반 브라우저에서는 아무 일도 하지 않아요.
import { Capacitor, registerPlugin } from "@capacitor/core";
import type { SignInWithApplePlugin } from "@capacitor-community/apple-sign-in";

// capacitor.config.ts의 appId와 같아야 해요. Supabase의 Apple 로그인 설정(Client IDs)에도 이 값이 들어가요
export const IOS_BUNDLE_ID = "com.mongsanggage.app";

/** 아이폰 앱 안에서 열렸는지. 서버에서 그릴 때는 항상 false라서, 화면이 뜬 뒤(useEffect)에 확인해요 */
export function isIosApp(): boolean {
  return typeof window !== "undefined" && Capacitor.isNativePlatform() && Capacitor.getPlatform() === "ios";
}

const SignInWithApple = registerPlugin<SignInWithApplePlugin>("SignInWithApple");

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * 아이폰의 "Apple로 로그인" 창을 띄우고, Supabase에 넘길 신분 토큰과 확인용 값(nonce)을 돌려줘요.
 * 애플에는 nonce를 SHA-256으로 바꾼 값을 보내고, Supabase에는 원래 값을 보내야 서로 맞아요.
 * 이름과 이메일은 요청하지 않아요(닉네임만 쓰는 서비스). 사용자가 창을 닫으면 null
 */
export async function appleIdToken(): Promise<{ token: string; nonce: string } | null> {
  const nonce = crypto.randomUUID() + crypto.randomUUID();
  try {
    const { response } = await SignInWithApple.authorize({
      clientId: IOS_BUNDLE_ID,
      redirectURI: window.location.origin,
      scopes: "",
      nonce: await sha256Hex(nonce),
    });
    return response.identityToken ? { token: response.identityToken, nonce } : null;
  } catch {
    return null; // 취소했거나 기기에서 Apple 로그인을 쓸 수 없음
  }
}
