import Link from "next/link";
import MoonMark from "@/app/moon-mark";

// 화면 맨 위 로고 "초승달 몽상가게" + 옆의 사용방법 링크
export default function Brand({ href = "/" }: { href?: string | null }) {
  const logo = <span className="inline-flex items-center gap-1.5 font-brand text-lg text-moon"><MoonMark size={20} />몽상가게</span>;
  return (
    <div className="relative flex items-center">
      {href ? (
        <Link href={href} className="inline-flex min-h-11 items-center">
          {logo}
        </Link>
      ) : (
        logo
      )}
      <Link href="/guide" className="ml-2 inline-flex min-h-11 items-center text-xs">
        <span className="rounded-full bg-moon/10 px-2.5 py-1 text-moon">사용방법</span>
      </Link>
    </div>
  );
}
