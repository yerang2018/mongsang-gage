"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { isIosApp } from "@/lib/native-app";

// 아이폰 앱에는 브라우저의 불러오는 중 표시가 없어서, 링크를 누르고 화면이 바뀔 때까지 아무 반응이 없어 보여요.
// 앱에서만 맨 위에 얇은 줄을 보여 줘요
function Bar() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [moving, setMoving] = useState(false);

  useEffect(() => setMoving(false), [pathname, search]);
  useEffect(() => {
    if (!isIosApp()) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const to = new URL(a.href, window.location.href);
      // 다른 사이트, 같은 화면 안의 이동(#), 그림 파일은 빼요
      if (to.origin !== window.location.origin || to.pathname.includes(".")) return;
      if (to.pathname === window.location.pathname && to.search === window.location.search) return;
      setMoving(true);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  // 화면이 안 바뀌어도 줄이 계속 남지 않게
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => setMoving(false), 10_000);
    return () => clearTimeout(timer);
  }, [moving]);

  return moving ? <div role="status" aria-label="불러오는 중" className="fixed inset-x-0 top-0 z-50 h-1 animate-pulse bg-moon" /> : null;
}

export default function AppNavProgress() {
  return (
    <Suspense>
      <Bar />
    </Suspense>
  );
}
