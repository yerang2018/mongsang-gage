import { CONTACT_EMAIL } from "@/lib/contact";

// 이용약관(/terms)과 개인정보 처리방침(/privacy)이 같이 쓰는 조각 (2027-01-02, 애플 심사에 필요)
// 두 화면으로 가는 링크는 아이폰 앱 안에서만 보여요: 시작 화면(landing.tsx)과 MY 맨 아래(page.tsx).
// 웹사이트에는 링크를 두지 않았어요 (2026-10-30 예랑님이 작은 안내 글씨와 개인정보 안내를 빼 달라고 함)
// 내용을 고치면 시행일도 같이 바꿔요
export const LEGAL_EFFECTIVE = "2027년 1월 2일";

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="font-title text-xl">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed break-keep text-white/75">{children}</div>
    </section>
  );
}

// 빈 값(false·null)은 건너뛰어요. 앱에서만 또는 웹에서만 보일 줄을 조건으로 넣을 수 있게
export function Items({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5">
      {items.filter(Boolean).map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

export function ContactMail() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className="text-moon underline underline-offset-4">
      {CONTACT_EMAIL}
    </a>
  );
}
