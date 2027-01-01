import Link from "next/link";
import Brand from "@/app/brand";
import { ContactMail, Items, LEGAL_EFFECTIVE, Section } from "@/app/legal";
import { isAppRequest } from "@/lib/app-request";
import { BEAD_REWARDS } from "@/lib/grades";
import { REPORT_REASONS, SALE_PLEDGE } from "@/lib/report";

export const metadata = { title: "이용약관 | 몽상가게", description: "몽상가게를 쓸 때 지켜 주실 약속이에요." };

// 이용약관 (2027-01-02). 애플은 이용자가 글을 올리는 앱에 "나쁜 글을 용납하지 않는다"는 약관,
// 신고·차단, 24시간 안의 조치를 요구해요 (App Review Guideline 1.2). 시작 화면(landing.tsx)에서 동의를 받아요
// 숫자와 규칙은 코드에서 가져와요. 앱에서는 충전 이야기를 빼요 (앱에는 충전이 없음)
export default async function TermsPage() {
  const inApp = await isAppRequest();
  return (
    <div>
      <Brand />
      <h1 className="mt-6 font-title text-2xl font-bold">이용약관</h1>
      <p className="mt-2 text-base leading-relaxed break-keep text-white/75">몽상가게를 시작하면 이 약관에 동의한 것으로 봐요.</p>

      <Section title="몽상가게는">
        <p>꿈을 적으면 해몽해 드리고, 꿈을 꿈 구슬로 사고팔 수 있는 곳이에요.</p>
      </Section>

      <Section title="계정">
        <Items
          items={[
            "만 14세부터 쓸 수 있어요.",
            inApp ? "Apple이나 카카오로 시작하거나, 게스트로 들어올 수 있어요." : "카카오로 시작하거나, 게스트로 들어올 수 있어요.",
            inApp ? "게스트 계정은 지금 쓰는 기기에서만 이어져요. 오래 쓰려면 Apple이나 카카오로 시작해 주세요." : "게스트 계정은 지금 쓰는 기기에서만 이어져요. 오래 쓰려면 카카오로 시작해 주세요.",
            "MY 맨 아래 ‘계정 삭제’에서 언제든 계정을 지울 수 있어요.",
          ]}
        />
      </Section>

      <Section title="꿈 구슬">
        <Items
          items={[
            "꿈 구슬은 몽상가게 안에서 꿈을 살 때만 쓰는 포인트예요. 현금으로 바꿀 수 없어요.",
            `처음 시작하면 ${BEAD_REWARDS.signupAnonymous}개를 받고, 꿈을 적으면 ${BEAD_REWARDS.dreamRecord}개씩 하루 ${BEAD_REWARDS.dreamRecordDailyLimit}번까지 받아요. 받는 구슬 수는 바뀔 수 있어요.`,
            !inApp && (
              <>
                충전과 환불은 메일(<ContactMail />)로 문의해 주세요.
              </>
            ),
            "계정을 지우면 남은 구슬은 사라져요.",
          ]}
        />
      </Section>

      <Section title="꿈을 사고팔 때">
        <Items
          items={[
            "실제로 꾼 꿈만 팔 수 있어요. 팔 때 아래처럼 약속해요.",
            "꿈값은 꿈의 등급에 따라 정해져요.",
            "꿈을 사면 꿈 이야기 전체와 자세한 해몽, 매매 증서를 받아요. 구슬로 산 꿈은 취소할 수 없어요.",
          ]}
        />
        <p className="rounded-xl bg-white/5 p-4">“{SALE_PLEDGE}”</p>
        <p>
          <Link href="/grades" className="inline-flex min-h-11 items-center text-moon underline underline-offset-4">
            등급 안내 보기
          </Link>
        </p>
      </Section>

      <Section title="올리면 안 되는 글">
        <p>몽상가게는 아래와 같은 글과 괴롭힘을 받아들이지 않아요.</p>
        <Items items={[...REPORT_REASONS.map((r) => `${r.label}: ${r.hint}`), "괴롭힘: 다른 사람을 괴롭히거나 위협해요"]} />
        <p>이런 글은 알리지 않고 내릴 수 있고, 쓴 사람은 몽상가게를 더 쓸 수 없게 돼요.</p>
      </Section>

      <Section title="신고와 차단">
        <Items
          items={[
            inApp ? (
              "판매 화면의 메뉴에서 꿈을 신고하거나 판매자를 차단할 수 있어요."
            ) : (
              <>
                문제가 있는 꿈은 메일(<ContactMail />)로 알려 주세요.
              </>
            ),
            "신고는 24시간 안에 확인해요. 규칙을 어긴 글은 내리고, 쓴 사람의 이용을 막아요.",
            "서로 다른 세 명이 신고한 꿈은 확인이 끝날 때까지 자동으로 가려져요.",
          ]}
        />
      </Section>

      <Section title="글의 권리">
        <p>적은 꿈의 권리는 쓴 사람에게 있어요. 몽상가게는 서비스를 운영하는 데 필요한 만큼만 꿈을 저장하고 보여 줘요. 판매하는 꿈은 제목과 앞부분이 장터와 공유 링크에 보여요.</p>
      </Section>

      <Section title="서비스가 바뀔 때">
        <p>기능은 더해지거나 빠질 수 있어요. 크게 바뀌거나 서비스를 그만둘 때는 미리 알려 드려요.</p>
      </Section>

      <Section title="문의">
        <p>
          메일: <ContactMail />
        </p>
      </Section>

      <p className="mt-6 text-xs leading-relaxed break-keep text-white/60">약관이 바뀌면 7일 전부터 이 화면에서 알려 드려요. 시행일 {LEGAL_EFFECTIVE}</p>
    </div>
  );
}
