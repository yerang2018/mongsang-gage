"use client";

import { useEffect } from "react";

// 화면을 그리다 오류가 났을 때. 이 파일이 없으면 영어 오류 글만 나오고 다시 시도할 방법이 없어요
export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div>
      <div className="mt-6 rounded-2xl bg-white/5 p-6 text-center">
        <h1 className="font-title text-xl font-bold">화면을 불러오지 못했어요</h1>
        <p className="mt-2 text-sm leading-relaxed break-keep text-white/70">인터넷 연결을 확인하고 다시 시도해 주세요.</p>
      </div>
      <button type="button" onClick={() => window.location.reload()} className="mt-4 min-h-14 w-full rounded-xl bg-moon font-cute text-night active:opacity-80">다시 불러오기</button>
      {/* 오류가 난 상태를 지우려고 화면을 새로 열어요 */}
      <button type="button" onClick={() => window.location.assign("/")} className="mt-2 min-h-12 w-full rounded-xl bg-white/5 font-cute active:opacity-80">처음으로</button>
    </div>
  );
}
