import Link from "next/link";
import Brand from "@/app/brand";

// 없는 주소나 지워진 꿈을 열었을 때. 이 파일이 없으면 영어 404 화면이 나오고, 뒤로 버튼이 없는 앱에서는 돌아갈 길이 없어요
export default function NotFound() {
  return (
    <div>
      <Brand />
      <div className="mt-6 rounded-2xl bg-white/5 p-6 text-center">
        <h1 className="font-title text-xl font-bold">찾는 화면이 없어요</h1>
        <p className="mt-2 text-sm leading-relaxed break-keep text-white/70">지워졌거나 주소가 바뀐 것 같아요.</p>
      </div>
      <Link href="/market" className="mt-4 flex min-h-14 items-center justify-center rounded-xl bg-moon font-cute text-night active:opacity-80">장터 구경하기</Link>
      <Link href="/" className="mt-2 flex min-h-12 items-center justify-center rounded-xl bg-white/5 font-cute active:opacity-80">처음으로</Link>
    </div>
  );
}
