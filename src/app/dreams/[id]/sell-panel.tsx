"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Countdown from "@/app/countdown";
import PledgeCheck from "@/app/pledge-check";
import ShareButtons from "@/app/share-buttons";

// 해몽을 받은 뒤 고르기 (2026-12-20 예랑님 "무조건 장터에 올라가니까 거부감 → 소장/판매 두 가지 옵션").
// 꿈은 이미 "나만 보기"로 저장돼 있어서, 소장은 그대로 두는 것이고 판매만 서약 뒤에 장터에 올려요
export function KeepOrSell({ dreamId, price, many }: { dreamId: string; price: number; many: boolean }) {
  const router = useRouter();
  const [choice, setChoice] = useState<"keep" | "sell" | null>(null);
  const [pledged, setPledged] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sell() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/dreams/${dreamId}/sell`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pledge: pledged }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "오류가 났어요.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "오류가 났어요.");
      setLoading(false);
    }
  }

  const card = (on: boolean) => `flex min-h-28 flex-col items-center justify-center gap-1 rounded-2xl border px-3 py-4 text-center ${on ? "border-moon bg-moon text-night" : "border-moon/25 bg-night"}`;
  return (
    <section aria-labelledby="keep-or-sell">
      <h2 id="keep-or-sell" className="text-center font-title text-xl">이 꿈, 어떻게 할까요?</h2>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" aria-pressed={choice === "keep"} onClick={() => setChoice("keep")} className={card(choice === "keep")}>
          <span className="font-cute text-lg">소장하기</span>
          <span className="text-xs break-keep opacity-80">나만 볼래요</span>
        </button>
        <button type="button" aria-pressed={choice === "sell"} onClick={() => setChoice("sell")} className={card(choice === "sell")}>
          <span className="font-cute text-lg">판매하기</span>
          <span className="text-xs break-keep opacity-80">{many ? "팔릴 때마다" : "팔리면"} {price.toLocaleString()}구슬</span>
        </button>
      </div>
      {choice === "keep" && (
        <p role="status" className="mt-4 rounded-xl bg-moon/5 p-4 text-center text-sm leading-relaxed break-keep">
          내 꿈서랍에 간직했어요. 나만 볼 수 있어요.
          <br />
          마음이 바뀌면 언제든 여기서 팔 수 있어요.
        </p>
      )}
      {choice === "sell" && (
        <div className="mt-4">
          <p className="mb-3 text-sm leading-relaxed break-keep text-white/75">장터에는 제목, 해몽 한 줄, 꿈 이야기 앞부분만 보여요. 전체는 산 사람만 봐요.</p>
          <PledgeCheck checked={pledged} onChange={setPledged} />
          <button
            type="button"
            onClick={sell}
            disabled={loading || !pledged}
            className="mt-3 w-full rounded-2xl bg-moon py-4 font-cute text-lg text-night active:scale-[0.98] disabled:opacity-40"
          >
            {loading ? "장터에 올리는 중…" : "장터에 올리기"}
          </button>
          {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        </div>
      )}
    </section>
  );
}

// 판매 그만하기: 장터에서 내리고 소장으로. 이미 산 사람은 계속 볼 수 있어요
function StopSelling({ dreamId }: { dreamId: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function stop() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/dreams/${dreamId}/keep`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "오류가 났어요.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "오류가 났어요.");
      setLoading(false);
    }
  }

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="mt-3 min-h-11 w-full text-sm text-white/70 underline underline-offset-4">
        판매 그만하고 소장하기
      </button>
    );
  }
  return (
    <div className="mt-4">
      <p className="text-center text-sm break-keep">장터에서 내리고 나만 볼까요? 이미 산 사람은 계속 볼 수 있어요.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" disabled={loading} onClick={() => setAsking(false)} className="min-h-12 rounded-xl bg-night font-cute">계속 팔기</button>
        <button type="button" disabled={loading} onClick={stop} className="min-h-12 rounded-xl bg-moon font-cute text-night disabled:opacity-40">{loading ? "내리는 중…" : "소장하기"}</button>
      </div>
      {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}
    </div>
  );
}

// 판매 중: 친구에게 보낼 링크 공유·복사 (ShareButtons가 공유 기록까지 남김)
export function SharePanel({ dreamId, title, expiresAt }: { dreamId: string; title: string; expiresAt?: string | null }) {
  const path = `/sale/${dreamId}`;
  return (
    <div className="rounded-2xl border border-moon/40 bg-moon/10 p-5">
      <p className="font-cute text-lg text-moon">장터에서 팔고 있어요</p>
      <p className="mt-1 text-sm break-keep text-white/70">링크를 보내면 친구가 이 꿈을 살 수 있어요.</p>
      {expiresAt && <Countdown until={expiresAt} className="mt-2 block text-xs text-white/60" />}
      <div className="mt-4">
        <ShareButtons compact target="sale" id={dreamId} path={path} title="몽상가게 · 꿈 팔아요" text={`🌙 내 꿈 "${title}" 사 갈 사람? 몽상가게에 올렸어!`} label="공유하기" />
      </div>
      <StopSelling dreamId={dreamId} />
    </div>
  );
}
