import Brand from "@/app/brand";
import { ContactMail, Items, LEGAL_EFFECTIVE, Section } from "@/app/legal";
import { isAppRequest } from "@/lib/app-request";

export const metadata = { title: "개인정보 처리방침 | 몽상가게", description: "몽상가게가 어떤 정보를 받고 어떻게 쓰는지 알려 드려요." };

// 개인정보 처리방침 (2027-01-02). 앱스토어 등록 정보와 앱 안에 주소를 넣어야 해요. 누구나 볼 수 있음
// 적힌 내용은 실제 코드와 DB 그대로예요. 받는 정보나 맡기는 회사가 바뀌면 여기도 같이 고쳐요
// - 로그인: landing.tsx (카카오·Apple 모두 추가 동의 항목을 요청하지 않음)
// - 생년월일: src/lib/saju.ts (계산에만 쓰고 저장·전송하지 않음)
// - 방문 기록: src/app/api/track/route.ts (방문자 번호 쿠키 kk_vid, 1년)
// - 계정 삭제: supabase/migrations/0023_delete_account.sql
// 앱에서는 충전 이야기를 빼요 (앱에는 충전이 없음)
export default async function PrivacyPage() {
  const inApp = await isAppRequest();
  return (
    <div>
      <Brand />
      <h1 className="mt-6 font-title text-2xl font-bold">개인정보 처리방침</h1>
      <p className="mt-2 text-base leading-relaxed break-keep text-white/75">몽상가게는 꼭 필요한 정보만 받아요. 실명, 전화번호, 주소는 묻지 않아요.</p>

      <Section title="받는 정보">
        <Items
          items={[
            "로그인 정보: 카카오나 Apple로 시작하면 그 계정을 알아보는 번호만 받아요. 이메일과 프로필 사진은 요청하지 않아요. 게스트로 들어오면 아무것도 받지 않고 임시 계정을 만들어요. 예전에 이메일로 가입한 계정에는 이메일 주소가 남아 있어요.",
            "닉네임",
            "꿈 기록: 적은 꿈과 앞둔 일, 해몽 결과를 저장해요. 고른 기분은 해몽을 만드는 데만 써요.",
            "생년월일과 태어난 시간: 타고난 기운을 계산하는 데만 쓰고 저장하지 않아요. AI에게도 보내지 않아요. 남는 것은 계산 결과인 오행 한 글자와 설명 한 줄이에요.",
            "거래와 구슬 기록: 사고판 꿈, 구슬이 늘고 준 내역",
            !inApp && "충전 주문: 주문번호, 금액, 처리 상태. 카드나 계좌 정보는 받지 않아요.",
            "신고와 차단 기록: 신고한 이유와 적은 내용, 차단한 사람 목록",
            "의견: 별점과 적은 글만 저장해요. 누가 썼는지와 연결하지 않고 날짜만 남겨요.",
            "방문 기록: 기기를 구분하는 방문자 번호(쿠키, 1년)와 어떤 화면을 봤는지 남겨요. 꿈 내용과 닉네임은 남기지 않아요.",
            "접속 기록: 접속한 주소(IP)와 브라우저 종류가 서버를 빌려 쓰는 회사에 잠시 남을 수 있어요.",
          ]}
        />
      </Section>

      <Section title="쓰는 곳">
        <Items
          items={[
            "로그인을 유지하고 내 꿈과 구슬을 보여 드려요.",
            "해몽을 만들고 꿈을 사고팔 수 있게 해요.",
            "신고를 확인하고 규칙을 어긴 글을 내려요.",
            "서비스가 잘 쓰이는지 통계로 살펴봐요.",
          ]}
        />
        <p>광고에 쓰지 않고, 다른 곳에 팔지 않아요.</p>
      </Section>

      <Section title="다른 사람에게 보이는 것">
        <Items
          items={[
            "소장한 꿈은 나만 봐요.",
            "판매하는 꿈은 제목, 해몽 한 줄, 꿈 이야기 앞부분을 누구나 볼 수 있어요. 전체는 산 사람만 봐요.",
            "닉네임은 첫 글자만 보여요.",
          ]}
        />
      </Section>

      <Section title="정보를 맡기는 곳">
        <p>몽상가게를 운영하려고 아래 회사의 서비스를 써요.</p>
        <Items
          items={[
            "Supabase(미국 회사): 계정, 꿈, 거래 기록을 저장해요. 서버는 서울에 있어요.",
            "Vercel(미국 회사): 몽상가게 화면을 보여 주는 서버예요.",
            "Google(미국): 해몽을 만들 때 적은 꿈, 앞둔 일, 기분, 생년월일로 계산한 기운을 Google의 AI(Gemini)에 보내요. 계정 정보와 생년월일은 보내지 않아요. Google은 받은 내용을 서비스를 개선하는 데 쓸 수 있고, 그 과정에서 사람이 읽을 수 있어요. 이름이나 전화번호 같은 개인정보는 꿈에 적지 마세요.",
            "카카오, Apple: 로그인할 때 본인인지 확인해 줘요.",
            "Unsplash(캐나다): 꿈 표지 사진을 찾을 때 해몽에서 나온 영어 낱말만 보내요.",
            !inApp && "카카오페이: 구슬을 충전할 때 송금이 카카오페이에서 이뤄져요.",
          ]}
        />
      </Section>

      <Section title="보관 기간과 지우는 방법">
        <Items
          items={[
            "계정을 지울 때까지 보관해요.",
            "MY 맨 아래 ‘계정 삭제’를 누르면 로그인 정보, 팔린 적 없는 꿈, 남은 구슬이 바로 지워져요.",
            "다른 사람이 산 꿈은 산 사람이 계속 볼 수 있게 남겨요. 이때 닉네임은 ‘탈퇴회원’과 숫자로 바뀌어요.",
            "방문 기록은 계정과의 연결을 끊어요.",
            "앱을 지우는 것만으로는 계정이 지워지지 않아요.",
          ]}
        />
      </Section>

      <Section title="내 정보 확인과 요청">
        <p>내 정보를 보여 달라거나, 고치거나 지워 달라고 요청할 수 있어요. 아래 메일로 알려 주시면 열흘 안에 답해 드려요.</p>
      </Section>

      <Section title="만 14세 미만">
        <p>만 14세 미만 어린이는 몽상가게를 쓸 수 없어요. 만 14세 미만의 정보인 것을 알게 되면 바로 지워요.</p>
      </Section>

      <Section title="문의">
        <p>
          개인정보 담당: 몽상가게 운영자
          <br />
          메일: <ContactMail />
        </p>
      </Section>

      <p className="mt-6 text-xs leading-relaxed break-keep text-white/60">내용이 바뀌면 7일 전부터 이 화면에서 알려 드려요. 시행일 {LEGAL_EFFECTIVE}</p>
    </div>
  );
}
