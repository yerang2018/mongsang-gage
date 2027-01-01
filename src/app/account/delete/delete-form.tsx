"use client";

import { useState } from "react";
import { saveAiConsent } from "@/app/dreams/new/ai-consent";

// 확인에 체크해야 삭제 버튼이 눌려요. 지운 뒤에는 첫 화면으로 돌아가요
export default function DeleteForm() {
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/account/delete", { method: "POST" }).catch(() => null);
    if (!res?.ok) {
      const body = (await res?.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "계정을 지우지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.");
      setBusy(false);
      return;
    }
    saveAiConsent(false); // 다음에 시작하는 사람에게는 AI 동의를 다시 물어봄
    window.sessionStorage.clear(); // 적다 만 꿈도 지움
    window.location.replace("/"); // 로그인 상태가 남지 않게 화면을 새로 엶
  }

  return (
    <div className="mt-6">
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="size-5" />
        위 내용을 확인했고, 계정을 지울게요.
      </label>
      <button
        type="button"
        onClick={remove}
        disabled={!agreed || busy}
        className="mt-4 min-h-14 w-full rounded-xl bg-red-600 px-6 py-4 text-base font-medium text-[#ffffff] transition-opacity active:opacity-80 disabled:opacity-40"
      >
        {busy ? "지우는 중…" : "계정 삭제하기"}
      </button>
      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
    </div>
  );
}
