"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

// 신고와 차단 (애플 심사: 다른 사람 글이 보이는 앱은 둘 다 있어야 함). 지금은 아이폰 앱 안에서만 보여 줘요.
// 신고는 예전부터 있던 DB 기능(0015 report_dream), 차단은 0024

const REASONS = [
  { value: "offensive", label: "불쾌하거나 해로운 내용" },
  { value: "personal_info", label: "개인정보가 들어 있음" },
  { value: "copied", label: "남의 글을 베낌" },
  { value: "ad", label: "광고·홍보" },
] as const;

const korean = (message: string | undefined, fallback: string) => (message && /[가-힣]/.test(message) ? message : fallback);
const link = "inline-flex min-h-11 items-center text-xs text-white/60 underline underline-offset-4";

export function SafetyMenu({ dreamId }: { dreamId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState<"report" | "block" | null>(null);
  const [reason, setReason] = useState<string>(REASONS[0].value);
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function report() {
    setBusy(true);
    const { error } = await createClient().rpc("report_dream", { p_dream: dreamId, p_reason: reason, p_detail: detail });
    setBusy(false);
    setMessage(error ? korean(error.message, "신고하지 못했어요. 잠시 후 다시 시도해 주세요.") : "신고했어요. 운영자가 24시간 안에 확인할게요.");
    if (!error) setOpen(null);
  }

  async function block() {
    setBusy(true);
    const { error } = await createClient().rpc("block_seller", { p_dream: dreamId });
    setBusy(false);
    if (error) {
      setMessage(korean(error.message, "차단하지 못했어요. 잠시 후 다시 시도해 주세요."));
      return;
    }
    router.replace("/market");
    router.refresh();
  }

  return (
    <div className="mt-6 text-center">
      <p className="flex justify-center gap-6">
        <button type="button" className={link} onClick={() => { setOpen(open === "report" ? null : "report"); setMessage(""); }}>이 꿈 신고</button>
        <button type="button" className={link} onClick={() => { setOpen(open === "block" ? null : "block"); setMessage(""); }}>이 판매자 차단</button>
      </p>
      {open === "report" && (
        <div className="mt-2 rounded-2xl bg-white/5 p-4 text-left">
          <p className="text-sm">신고하는 이유를 골라 주세요.</p>
          <div className="mt-2 space-y-2">
            {REASONS.map((r) => (
              <label key={r.value} className="flex min-h-11 items-center gap-2 text-sm">
                <input type="radio" name="report-reason" value={r.value} checked={reason === r.value} onChange={() => setReason(r.value)} className="size-5" />
                {r.label}
              </label>
            ))}
          </div>
          <textarea
            value={detail}
            onChange={(e) => setDetail(e.target.value.slice(0, 300))}
            placeholder="자세한 설명 (선택, 300자까지)"
            rows={2}
            className="mt-2 w-full rounded-xl border border-white/15 bg-transparent p-4 text-sm"
          />
          <button type="button" onClick={report} disabled={busy} className="mt-4 min-h-12 w-full rounded-xl bg-moon font-cute text-night disabled:opacity-40">
            {busy ? "보내는 중…" : "신고하기"}
          </button>
        </div>
      )}
      {open === "block" && (
        <div className="mt-2 rounded-2xl bg-white/5 p-4 text-left">
          <p className="text-sm leading-relaxed break-keep">이 판매자가 쓴 꿈이 장터에서 더 보이지 않아요. 상대에게는 알리지 않고, MY의 차단 목록에서 풀 수 있어요.</p>
          <button type="button" onClick={block} disabled={busy} className="mt-4 min-h-12 w-full rounded-xl bg-moon font-cute text-night disabled:opacity-40">
            {busy ? "차단하는 중…" : "차단하기"}
          </button>
        </div>
      )}
      {message && <p role="status" className="mt-2 text-sm text-white/70">{message}</p>}
    </div>
  );
}

export function UnblockButton({ blockedId, label = "차단 해제" }: { blockedId: string; label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function unblock() {
    setBusy(true);
    await createClient().rpc("unblock_user", { p_blocked: blockedId });
    setBusy(false);
    router.refresh();
  }
  return (
    <button type="button" onClick={unblock} disabled={busy} className="inline-flex min-h-11 items-center rounded-lg bg-white/5 px-4 text-sm disabled:opacity-40">
      {busy ? "푸는 중…" : label}
    </button>
  );
}
