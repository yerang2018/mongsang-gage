"use client";

import { useRef, useState } from "react";
import { isIosApp } from "@/lib/native-app";

/**
 * 그림 저장 버튼. 브라우저에서는 예전처럼 링크를 눌러 그대로 내려받아요.
 * 아이폰 앱에는 내려받기 기능이 없어서(누르면 그림만 화면 가득 열림), 앱에서는 공유 창을 띄워 "이미지 저장"을 고르게 해요.
 * 사진 앱에 넣으려면 ios/App/App/Info.plist 의 NSPhotoLibraryAddUsageDescription 이 있어야 해요. 없으면 공유 창에 "이미지 저장"이 안 나와요
 */
export default function SaveImage({ imageUrl, fileName, className, children }: { imageUrl: string; fileName: string; className: string; children: React.ReactNode }) {
  const file = useRef<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function saveInApp() {
    setBusy(true);
    setNote("");
    try {
      if (!file.current) {
        const res = await fetch(imageUrl);
        if (!res.ok) throw new Error("image");
        file.current = new File([await res.blob()], fileName, { type: "image/png" });
      }
      await navigator.share({ files: [file.current] });
    } catch (e) {
      const name = (e as Error).name;
      // AbortError: 공유 창을 그냥 닫음. NotAllowedError: 그림을 받는 데 오래 걸려 아이폰이 공유 창을 막음(그림은 받아 뒀으니 다시 누르면 바로 열림)
      if (name === "NotAllowedError") setNote("그림이 준비됐어요. 한 번 더 눌러 주세요.");
      else if (name !== "AbortError") setNote("그림을 불러오지 못했어요. 잠시 후 다시 눌러 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <a
        href={`${imageUrl}${imageUrl.includes("?") ? "&" : "?"}download=1`}
        onClick={(e) => {
          if (!isIosApp()) return; // 브라우저: 링크 그대로
          e.preventDefault();
          if (!busy) void saveInApp();
        }}
        aria-busy={busy}
        className={className}
      >
        {busy ? "준비 중…" : children}
      </a>
      {note && <p role="status" className="mt-2 text-center text-sm text-white/70">{note}</p>}
    </div>
  );
}
