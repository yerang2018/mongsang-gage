import ExperienceFeedback from "@/app/experience-feedback";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Reading } from "@/lib/dream";
import ReadingSections from "@/app/reading-sections";
import GradeLadder from "@/app/grade-ladder";
import { gradeByCode } from "@/lib/grades";
import { createClient } from "@/lib/supabase/server";
import { formatKoreanDate } from "@/lib/time";
import GradeReveal from "./grade-reveal";
import { KeepOrSell, SharePanel } from "./sell-panel";
import DreamCover, { CoverCredit } from "@/app/dream-cover";
import { GradeBadge } from "@/app/market/listing-card";
import { getSalesCount } from "@/lib/sell-to-many";
import { SafetyMenu } from "@/app/safety-actions";
import { isAppRequest } from "@/lib/app-request";

type DreamRow = {
  id: string;
  owner_id: string;
  original_owner_id: string;
  text: string;
  title: string;
  symbols: string[];
  luck_score: number;
  grade: string;
  luck_tags: string[];
  headline: string;
  interpretation: string;
  visibility: "private" | "shared";
  created_at: string;
  sale_status: "none" | "on_sale" | "sold";
  sale_expires_at: string | null;
  reading: Reading | null;
  hidden_at: string | null; // 신고로 숨김 (0015)
  photo: unknown; // 꿈 표지 사진 (src/lib/photo.ts)
};

type TradeRow = { id: string; seller_id: string; buyer_id: string; created_at: string };

export default async function DreamResultPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ beads?: string; new?: string }>;
}) {
  const { id } = await params;
  const { beads, new: isNew } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/?next=${encodeURIComponent(`/dreams/${id}`)}`);

  const { data: dream } = await supabase.from("dreams").select("*").eq("id", id).maybeSingle<DreamRow>();
  if (!dream) notFound();

  const grade = gradeByCode(dream.grade);
  const isSeller = dream.original_owner_id === user.id; // 내가 꾼 꿈 (팔았어도)
  const isBuyer = !isSeller; // 이 화면은 꾼 사람과 산 사람만 열 수 있음 (DB 보안 규칙)

  // 거래: 판 사람에겐 이 꿈의 거래 전부, 산 사람에겐 자기 거래만 보임 (RLS). 한 꿈을 여러 명이 살 수 있음 (0022)
  const [{ data: tradeRows }, salesCount] = await Promise.all([
    supabase.from("trades").select("id, seller_id, buyer_id, created_at").eq("dream_id", id).order("created_at", { ascending: false }).returns<TradeRow[]>(),
    getSalesCount(supabase, id),
  ]);
  const trades = tradeRows ?? [];
  const trade = (isBuyer ? trades.find((t) => t.buyer_id === user.id) : trades[0]) ?? null;
  let partnerNickname = "";
  if (trade) {
    const partnerId = isSeller ? trade.buyer_id : trade.seller_id;
    const { data: p } = await supabase.from("profiles").select("nickname").eq("id", partnerId).maybeSingle<{ nickname: string }>();
    partnerNickname = p?.nickname ?? "친구";
  }

  return (
    <div>
      <Link href="/" className="-ml-1 inline-flex min-h-11 items-center px-1 text-sm text-white/70">
        ← 꿈 서랍
      </Link>

      {beads && <p className="mt-4 rounded-xl bg-moon/15 p-4 text-sm text-moon">꿈 기록 선물로 구슬 {beads}개를 받았어요 🔮</p>}

      <GradeReveal sealed={!!isNew && !isBuyer} gradeName={grade?.name ?? "해몽 완료"} score={dream.luck_score} rare={!!grade && ["SSS", "SS", "S"].includes(grade.code)}>
      {/* 꿈 표지: 사진과 제목을 한 장의 작품처럼 (2026-12-20) → 등급·운 → 해몽 한 줄 → 자세한 해몽 */}
      <div className="mt-4">
        <DreamCover id={dream.id} title={dream.title} photo={dream.photo} tags={dream.luck_tags} by={isBuyer ? `${partnerNickname}님이 꾼 꿈` : "내가 꾼 꿈"} size="hero" />
        <CoverCredit photo={dream.photo} />
      </div>

      <section className="my-6 text-center">
        <h1 className="sr-only">{dream.title}</h1>
        <p className="flex flex-wrap items-center justify-center gap-2 text-sm">
          <GradeBadge code={dream.grade} />
          <b>{dream.luck_score}점</b>
          <span className="text-white/60">{dream.luck_tags.join(", ")}</span>
        </p>
        <p className="mt-4 font-title text-lg leading-relaxed break-keep">“{dream.headline}”</p>
        <p className="mt-2 text-xs text-white/60">{isBuyer && trade ? `${formatKoreanDate(trade.created_at)}에 산 꿈` : formatKoreanDate(dream.created_at)}</p>
      </section>

      {/* 산 사람은 원문을 바로 봄 ("꿈 사기 전에는 미리보기만, 사면 원문"). 내가 적은 꿈은 접어 둠 */}
      {isBuyer && (
        <section className="mb-4 rounded-2xl bg-moon/5 p-4">
          <h2 className="font-title text-lg">꿈 이야기</h2>
          <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed">{dream.text}</p>
        </section>
      )}

      <GradeLadder current={dream.grade} />

      <ReadingSections dream={dream} gradeName={grade?.name} />

      {isSeller && (
        <details className="mt-4 rounded-2xl bg-white/5 p-4 text-sm leading-relaxed">
          <summary className="flex min-h-11 cursor-pointer items-center font-cute text-white/70">내가 적은 꿈 보기</summary>
          <p className="mt-4 whitespace-pre-wrap text-white/80">{dream.text}</p>
        </details>
      )}

      <div className="mt-6">
        {isBuyer && trade && <CertificateLink tradeId={trade.id} />}
        {isSeller && <SellerSection dream={dream} grade={grade} trades={trades} buyerNickname={partnerNickname} many={salesCount !== null} />}
      </div>
      <Link href="/market" className="mt-4 flex min-h-12 w-full items-center justify-center rounded-xl border border-moon/30 font-cute text-moon">꿈장터로 가기</Link>
      {/* 산 꿈은 원문 전체가 보이는 화면이라 여기서도 신고·차단할 수 있어야 해요 (애플 심사, 아이폰 앱에서만) */}
      {isBuyer && (await isAppRequest()) && <SafetyMenu dreamId={dream.id} />}
      <ExperienceFeedback kind="reading" localKey={dream.id} />
      </GradeReveal>
    </div>
  );
}

function CertificateLink({ tradeId }: { tradeId: string }) {
  return (
    <Link
      href={`/trades/${tradeId}`}
      className="block w-full rounded-2xl bg-moon py-4 text-center font-cute text-lg text-night active:scale-[0.98]"
    >
      📜 매매 증서 보기
    </Link>
  );
}

// 꾼 사람 화면: 소장할지 팔지 고르기 / 판매 중이면 공유와 판매 그만하기 / 예전에 한 사람에게 판 꿈이면 증서
function SellerSection({
  dream,
  grade,
  trades,
  buyerNickname,
  many,
}: {
  dream: DreamRow;
  grade: ReturnType<typeof gradeByCode>;
  trades: TradeRow[];
  buyerNickname: string;
  many: boolean; // 여러 명에게 팔 수 있는지 (DB 0022를 넣은 뒤부터)
}) {
  const note = (text: string) => <p className="pt-2 text-center text-sm text-white/60">{text}</p>;

  if (dream.sale_status === "sold") {
    return (
      <div className="space-y-4">
        <p className="rounded-2xl bg-moon/15 p-4 text-center text-sm text-moon">🎉 {buyerNickname || "친구"}님이 이 꿈을 샀어요!</p>
        {trades[0] && <CertificateLink tradeId={trades[0].id} />}
      </div>
    );
  }
  if (!grade || grade.priceType === "none") return note("액땜몽은 나만 볼 수 있어요. 나쁜 기운은 여기서 털고 가요 🍃");
  if (dream.hidden_at) return note("신고가 들어와 운영자가 확인 중이에요. 확인이 끝날 때까지 장터에 보이지 않아요.");
  const sold = trades.length > 0 && <p className="mb-4 rounded-2xl bg-moon/15 p-4 text-center text-sm text-moon">🎉 지금까지 {trades.length.toLocaleString()}명이 이 꿈을 샀어요</p>;
  // 24시간 규칙은 없앰(0010): 언제든 팔 수 있음. 마감이 남아 있는 예전 꿈만 시간 표시
  if (dream.sale_status === "on_sale") {
    if (dream.sale_expires_at && new Date(dream.sale_expires_at).getTime() <= Date.now()) return note("판매가 종료된 꿈이에요.");
    return (
      <>
        {sold}
        <SharePanel dreamId={dream.id} title={dream.title} expiresAt={dream.sale_expires_at} />
      </>
    );
  }
  return (
    <>
      {sold}
      <KeepOrSell dreamId={dream.id} price={grade.price} many={many} />
    </>
  );
}
