import Link from "next/link";
import Brand from "@/app/brand";
import { ContactMail, Section } from "@/app/legal";

export const metadata = { title: "문의 | 몽상가게", description: "몽상가게를 쓰다가 궁금하거나 불편한 점을 알려 주세요." };

// 문의 (2027-01-02). 앱스토어 등록 정보의 "지원 URL"이 이 화면이에요. 애플은 연락할 방법이 적힌 주소를 요구해요
// 앱스토어의 앱 소개 화면에서만 들어오고, 사이트와 앱 안에는 이 화면으로 가는 링크를 두지 않았어요
// (2026-10-30 예랑님이 작은 안내 글씨를 빼 달라고 함). 주소를 바꾸면 App Store Connect의 지원 URL도 같이 바꿔요
const link = "inline-flex min-h-11 items-center text-moon underline underline-offset-4";

export default function SupportPage() {
  return (
    <div>
      <Brand />
      <h1 className="mt-6 font-title text-2xl font-bold">문의</h1>
      <p className="mt-2 text-base leading-relaxed break-keep text-white/75">몽상가게를 쓰다가 궁금하거나 불편한 점이 있으면 알려 주세요.</p>

      <Section title="메일로 문의하기">
        <p>
          <ContactMail />
        </p>
        <p>보내 주신 메일은 차례대로 읽고 답장을 드려요.</p>
      </Section>

      <Section title="먼저 찾아보기">
        <ul>
          <li>
            <Link href="/guide" className={link}>
              사용방법
            </Link>
          </li>
          <li>
            <Link href="/terms" className={link}>
              이용약관
            </Link>
          </li>
          <li>
            <Link href="/privacy" className={link}>
              개인정보 처리방침
            </Link>
          </li>
        </ul>
      </Section>
    </div>
  );
}
