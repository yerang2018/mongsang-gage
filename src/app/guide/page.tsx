import Link from "next/link";
import Brand from "@/app/brand";
import DreamCover from "@/app/dream-cover";
import { LORE_COUNT } from "@/lib/dream-lore";
import { EXAMPLE_DREAM, EXAMPLE_SELLER } from "@/lib/example-dream";
import { isAppRequest } from "@/lib/app-request";
import { BEAD_REWARDS } from "@/lib/grades";
import { getBestsellers } from "@/lib/sell-to-many";
import { createAnonClient } from "@/lib/supabase/anon";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata = { title: "사용방법 | 몽상가게", description: "꿈을 적고, 해몽받고, 간직하거나 파는 방법을 알려 드려요." };
export const dynamic = "force-dynamic";

// 사용방법 (2026-12-20 예랑님 "어떻게 쓰는 건지 사용방법을 따로 만들어야 함"). 누구나 볼 수 있음
// 숫자(구슬)는 grades.ts에서 가져오고, 여러 명에게 팔기는 DB(0022)가 켜져 있을 때만 그렇게 안내해요
export default async function GuidePage() {
  const inApp = await isAppRequest();
  const many = isSupabaseConfigured && (await getBestsellers(createAnonClient())) !== null;
  return (
    <div>
      <Brand />
      <h1 className="mt-6 font-title text-2xl font-bold">사용방법</h1>
      <p className="mt-2 text-base leading-relaxed break-keep text-white/75">몽상가게는 꿈을 해몽받고, 좋은 꿈을 사고파는 곳이에요.</p>

      <div className="mt-6">
        <DreamCover id="guide-example" title={EXAMPLE_DREAM.title} tags={EXAMPLE_DREAM.luck_tags} by={`${EXAMPLE_SELLER}님이 꾼 꿈 (예시)`} size="hero" />
        <p className="mt-4 text-center text-sm text-white/70">꿈 하나가 이런 작품이 돼요</p>
      </div>

      <Steps
        title="꿈을 꿨다면"
        steps={[
          ["꿈을 적어요", "기억나는 대로 편하게 적으면 돼요."],
          ["해몽과 등급을 받아요", "무슨 뜻인지 풀어 주고, 얼마나 좋은 꿈인지 점수로 알려 줘요."],
          ["소장할지 팔지 골라요", `소장하면 나만 봐요. 팔면 장터에 올라가고, ${many ? "팔릴 때마다" : "팔리면"} 구슬을 받아요.`],
        ]}
        href="/"
        action="꿈 적으러 가기"
      />
      <Steps
        title="좋은 꿈이 필요하다면"
        steps={[
          ["장터에서 골라요", "면접, 돈, 연애처럼 바라는 일을 검색해 보세요."],
          ["미리보기를 읽어요", "제목, 해몽 한 줄, 꿈 이야기 앞부분은 누구나 볼 수 있어요."],
          ["구슬로 사요", "꿈 이야기 전체와 자세한 해몽, 매매 증서를 받아요."],
        ]}
        href="/market"
        action="장터 구경하기"
      />

      <section className="mt-6" aria-labelledby="faq">
        <h2 id="faq" className="font-title text-xl">자주 묻는 질문</h2>
        <div className="mt-4 divide-y divide-white/10 border-y border-white/10">
          <Faq q="구슬이 뭐예요?">
            꿈을 살 때 쓰는 몽상가게 돈이에요. 처음 시작하면 {BEAD_REWARDS.signupAnonymous}개를 받고, 꿈을 적으면 {BEAD_REWARDS.dreamRecord}개씩 하루 {BEAD_REWARDS.dreamRecordDailyLimit}번까지 받아요. {inApp ? "" : "부족하면 충전할 수 있고, "}현금으로 바꿀 수는 없어요.
          </Faq>
          <Faq q="해몽은 무엇을 근거로 하나요?">
            옛 해몽서 『주공해몽』, 『잠부론』, 『열자』의 구절 {LORE_COUNT}개를 모은 사전에서 내 꿈에 맞는 구절을 찾아 AI가 함께 풀어요. 생년월일을 적으면 한국천문연구원 자료를 바탕으로 만든 만세력 계산으로 타고난 기운도 살펴요. 어떤 구절을 참고했는지는 해몽 결과에 적혀 있어요. 재미로 보는 해몽이에요.
          </Faq>
          <Faq q="내 꿈이 다른 사람에게 보이나요?">소장한 꿈은 나만 봐요. 판매하는 꿈은 제목, 해몽 한 줄, 꿈 이야기 앞부분만 보이고 전체는 산 사람만 봐요.</Faq>
          <Faq q="팔다가 그만둘 수 있나요?">네. MY에서 그 꿈을 열고 ‘판매 그만하고 소장하기’를 누르면 장터에서 내려가요. 이미 산 사람은 계속 볼 수 있어요.</Faq>
          {many && <Faq q="한 꿈을 여러 명이 살 수 있나요?">네. 같은 꿈을 여러 명이 살 수 있고, 많이 팔린 꿈은 장터 맨 위 꿈 베스트셀러에 올라가요.</Faq>}
          <Faq q="꿈값은 누가 정해요?">
            꿈의 등급에 따라 정해져요.{" "}
            <Link href="/grades" className="text-moon underline underline-offset-4">
              등급 안내 보기
            </Link>
          </Faq>
        </div>
      </section>
    </div>
  );
}

function Steps({ title, steps, href, action }: { title: string; steps: [string, string][]; href: string; action: string }) {
  return (
    <section className="mt-6">
      <h2 className="font-title text-xl">{title}</h2>
      <ol className="mt-4 space-y-6">
        {steps.map(([name, text], i) => (
          <li key={name} className="flex gap-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-moon/10 font-title text-lg text-moon">{i + 1}</span>
            <div className="min-w-0">
              <p className="text-base font-bold">{name}</p>
              <p className="mt-0.5 text-sm leading-relaxed break-keep text-white/75">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <Link href={href} className="mt-6 flex min-h-12 items-center justify-center rounded-xl bg-moon font-cute text-night">
        {action}
      </Link>
    </section>
  );
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <details>
      <summary className="flex min-h-12 cursor-pointer items-center text-sm font-medium">{q}</summary>
      <p className="pb-4 text-sm leading-relaxed break-keep text-white/75">{children}</p>
    </details>
  );
}
