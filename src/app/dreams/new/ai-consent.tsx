"use client";

// 꿈을 Google의 AI에 보내기 전에 한 번 물어보는 창 (애플 심사 규칙 5.1.2(i): 다른 회사 AI에 개인 정보를 보내기 전에 알리고 허락받기).
// 아이폰 앱에서만 떠요. 약관이나 처리방침에 적는 것만으로는 부족해서, 보내는 바로 그때 물어봐요.
// 보내는 내용이 바뀌면 이 글과 /privacy를 같이 고치고 KEY의 숫자를 올려 다시 물어봐요
const KEY = "mongsang_ai_ok_v1";

export function hasAiConsent(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false; // 저장소를 못 쓰면 매번 물어봄
  }
}

/** 허락을 기억해요. 계정을 지울 때는 false로 불러 다시 물어보게 해요 */
export function saveAiConsent(ok: boolean) {
  try {
    if (ok) window.localStorage.setItem(KEY, "1");
    else window.localStorage.removeItem(KEY);
  } catch {}
}

export default function AiConsent({ onAgree, onClose }: { onAgree: () => void; onClose: () => void }) {
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="ai-consent-title" className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4">
      <div className="kk-fade-up max-h-full w-full max-w-sm overflow-y-auto rounded-3xl bg-night p-6 shadow-2xl">
        <h2 id="ai-consent-title" className="font-title text-xl font-bold break-keep">꿈을 Google AI에 보내도 될까요?</h2>
        <p className="mt-4 text-sm leading-relaxed break-keep">해몽은 Google의 AI(Gemini)가 만들어요. 그래서 아래 내용을 Google에 보내요.</p>
        <ul className="mt-4 space-y-2 rounded-2xl bg-white/5 p-4 text-sm leading-relaxed break-keep">
          <li>· 보내는 것: 적은 꿈, 고른 앞둔 일과 기분, 생년월일로 계산한 기운</li>
          <li>· 보내지 않는 것: 닉네임, 로그인 정보, 생년월일</li>
          <li>· Google이 서비스를 개선하는 데 쓸 수 있고, 그 과정에서 사람이 읽을 수 있어요. 이름이나 전화번호 같은 개인정보는 꿈에 적지 마세요.</li>
        </ul>
        <a href="/privacy" className="mt-2 inline-flex min-h-11 items-center text-sm text-moon underline underline-offset-4">개인정보 처리방침 보기</a>
        <button type="button" onClick={onAgree} className="mt-2 min-h-14 w-full rounded-xl bg-moon font-cute text-base text-night active:opacity-80">동의하고 해몽받기</button>
        <button type="button" onClick={onClose} className="mt-2 min-h-12 w-full rounded-xl bg-white/5 font-cute text-base active:opacity-80">보내지 않기</button>
      </div>
    </div>
  );
}
