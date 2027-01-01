"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BEAD_REWARDS } from "@/lib/grades";
import { appleIdToken, isIosApp } from "@/lib/native-app";
import { NEXT_COOKIE, safeNextPath } from "@/lib/next-path";
import { createClient } from "@/lib/supabase/client";
import { track } from "@/lib/track-client";

// 닉네임 자동 추천 (2026-11-18): 형용사 + 동물 + 두 자리 숫자. 12자 안, 겹치면 다시 추천
const ADJECTIVES = ["포근한", "반짝이는", "졸린", "다정한", "느긋한", "씩씩한", "엉뚱한", "상냥한", "푸른", "고요한"];
const ANIMALS = ["고양이", "여우", "토끼", "곰", "다람쥐", "펭귄", "수달", "부엉이", "사슴", "고래"];
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const suggestNickname = () => `${pick(ADJECTIVES)}${pick(ANIMALS)}${Math.floor(Math.random() * 90) + 10}`;

const STEPS = ["어젯밤 꿈을 적어요", "해몽과 등급을 받아요", "나만 간직하거나 장터에서 팔아요"];

// 첫 화면: 서비스 소개 + [카카오로 시작하기] + [게스트로 들어가기].
// 카카오로 로그인한 뒤 닉네임이 아직 없으면 같은 화면에서 이어서 닉네임을 받음 (예전 두 번째 화면 '/onboarding'을 합침, 2026-11-17)
// mode "login" = 카카오 시작 버튼, "nickname" = 카카오로 로그인은 했고 닉네임만 남음
export default function Landing({ mode = "login", guest = false, apple = false }: { mode?: "login" | "nickname"; guest?: boolean; apple?: boolean }) {
  return (
    <Suspense>
      <LandingBody mode={mode} guest={guest} apple={apple} />
    </Suspense>
  );
}

function LandingBody({ mode, guest, apple }: { mode: "login" | "nickname"; guest: boolean; apple: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const [nickname, setNickname] = useState("");
  // 서버에서 그린 화면과 달라지지 않게, 화면이 뜬 뒤에 추천 이름을 채움 (직접 고칠 수 있음)
  useEffect(() => {
    if (mode === "nickname") setNickname(suggestNickname());
  }, [mode]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(params.get("error") ? "카카오 로그인을 완료하지 못했어요. 다시 시도해 주세요." : "");

  // 아이폰 앱에서만 "Apple로 시작하기"를 보여 줘요 (애플 심사 규칙: 다른 간편 로그인이 있으면 Apple 로그인도 있어야 함)
  const [iosApp, setIosApp] = useState(false);
  useEffect(() => setIosApp(isIosApp()), []);

  async function appleLogin() {
    setSaving(true);
    setError("");
    const apple = await appleIdToken();
    if (!apple) {
      setSaving(false); // 창을 닫은 경우: 오류로 보지 않고 그대로 둠
      return;
    }
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const credentials = { provider: "apple" as const, token: apple.token, nonce: apple.nonce };
    // 게스트로 쓰던 사람은 기록이 이어지게 지금 계정에 Apple을 연결하고, 이미 다른 계정에 연결된 Apple이면 그 계정으로 로그인
    let { error } = user?.is_anonymous ? await supabase.auth.linkIdentity(credentials) : await supabase.auth.signInWithIdToken(credentials);
    if (error && user?.is_anonymous) ({ error } = await supabase.auth.signInWithIdToken(credentials));
    if (error) {
      setError("Apple 로그인을 완료하지 못했어요. 잠시 후 다시 시도해 주세요.");
      setSaving(false);
      return;
    }
    router.refresh(); // 닉네임이 없으면 같은 화면에서 닉네임 입력으로, 있으면 홈으로 바뀜
    setSaving(false);
  }

  async function kakaoLogin() {
    setSaving(true);
    setError("");
    document.cookie = next
      ? `${NEXT_COOKIE}=${encodeURIComponent(next)}; path=/; max-age=3600; samesite=lax`
      : `${NEXT_COOKIE}=; path=/; max-age=0; samesite=lax`;
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const options = { redirectTo: `${window.location.origin}/auth/callback`, scopes: "", queryParams: { scope: "" } };
    const result = user?.is_anonymous
      ? await supabase.auth.linkIdentity({ provider: "kakao", options })
      : await supabase.auth.signInWithOAuth({ provider: "kakao", options });
    if (result.error) {
      setError("카카오 연결을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.");
      setSaving(false);
    }
  }

  // 게스트로 들어가기: 카카오 없이 익명 계정으로 시작 → 닉네임 정하는 화면으로
  async function guestStart() {
    setSaving(true);
    setError("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInAnonymously();
    if (error) {
      setError("게스트로 들어가지 못했어요. 잠시 후 다시 시도해 주세요.");
      setSaving(false);
      return;
    }
    router.refresh();
    setSaving(false); // 같은 화면에서 닉네임 입력으로 바뀌므로, 버튼이 "준비하는 중"에 멈추지 않게 풀어 줌
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      setError("로그인이 풀렸어요. 처음 화면에서 다시 시작해 주세요.");
      return;
    }
    const { data: existing, error: profileError } = await supabase.from("profiles").select("nickname").eq("id", user.id).single();
    if (profileError) {
      setSaving(false);
      setError("기존 정보를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.");
      return;
    }
    if (existing?.nickname) {
      setSaving(false);
      router.replace(next ?? "/");
      router.refresh();
      return;
    }
    // 닉네임이 겹치면 여기서 오류 → 같은 계정으로 다른 닉네임을 다시 시도하면 됨
    const { error } = await supabase.rpc("set_nickname", { new_nickname: nickname });
    setSaving(false);
    if (error) {
      // 영어·내부 오류 문구가 그대로 보이지 않게: 한글 안내만 보여 줘요
      setError(/[가-힣]/.test(error.message) ? error.message : "닉네임을 저장하지 못했어요. 다른 닉네임으로 다시 시도해 주세요.");
      setNickname(suggestNickname()); // 겹친 이름이면 새 추천으로 바꿔 줌
      return;
    }
    track("visit", { target: "nickname_set" }); // 서버가 방문자 번호 ↔ 새 계정을 연결 (유입 경로 이어 붙이기)
    router.replace(next ?? "/");
    router.refresh();
  }

  const length = nickname.trim().length;

  return (
    <section className="kk-landing flex min-h-[calc(100svh-3.5rem)] flex-col items-center justify-center text-center">
      <div className="w-full max-w-xs pb-6">
        {/* h1은 전역 규칙(globals.css)이 고운바탕으로 덮어쓰므로, 송명체가 나오게 글꼴을 직접 지정 */}
        <h1
          className="font-brand text-[2.5rem] leading-tight text-moon"
          style={{ fontFamily: "var(--font-brand)", letterSpacing: "normal" }}
        >
          몽상가게
        </h1>
        {mode === "login" ? (
          <>
            <p className="mt-6 font-title text-xl leading-relaxed break-keep">
              꿈을 적으면 해몽해 드려요.
              <br />
              좋은 꿈은 사고팔 수 있어요.
            </p>
            {/* 2026-12-20 "뭔 앱인지 잘 모르겠다는 후기" → 하는 일을 순서대로 세 줄 */}
            <ol className="mt-6 space-y-4 text-left">
              {STEPS.map((step, i) => (
                <li key={step} className="flex items-center gap-4 text-base break-keep">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-moon/10 font-title text-moon">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            {iosApp && (
              <button
                type="button"
                onClick={appleLogin}
                disabled={saving}
                className="mt-6 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-black px-6 py-4 text-base font-medium text-[#ffffff] transition-opacity active:opacity-80 disabled:opacity-40"
              >
                <svg width="18" height="18" viewBox="0 0 814 1000" fill="currentColor" aria-hidden="true">
                  <path d="M788 341c-6 5-108 62-108 191 0 149 131 201 135 203-1 3-21 72-70 143-43 62-88 124-157 124s-87-40-166-40c-77 0-105 41-168 41s-107-57-158-128C37 791 0 660 0 536c0-200 130-306 258-306 68 0 125 45 167 45 41 0 104-47 182-47 29 0 135 3 205 103l-24 10zM546 155c32-38 55-91 55-144 0-7-1-15-2-21-52 2-115 35-152 78-30 34-57 87-57 141 0 8 1 16 2 19 3 1 9 1 14 1 47 0 106-31 140-74z" />
                </svg>
                Apple로 시작하기
              </button>
            )}
            <button
              type="button"
              onClick={kakaoLogin}
              disabled={saving}
              className={`${iosApp ? "mt-4" : "mt-6"} min-h-14 w-full rounded-xl bg-[#FEE500] px-6 py-4 text-base font-medium text-[#191919] transition-opacity hover:opacity-90 active:opacity-80 disabled:opacity-40`}
            >
              {saving ? "연결하는 중…" : "카카오로 시작하기"}
            </button>
            <button
              type="button"
              onClick={guestStart}
              disabled={saving}
              className="mt-4 min-h-14 w-full rounded-xl border border-white/15 px-6 py-4 text-base font-medium text-[#191919] transition-opacity hover:opacity-90 active:opacity-80 disabled:opacity-40"
            >
              게스트로 들어가기
            </button>
            {/* 애플 심사: 글을 올리는 앱은 시작할 때 약관 동의를 받아야 해요 (2027-01-02). 아이폰 앱에서만 보여요 (웹은 작은 안내 글씨를 뺀 그대로) */}
            {iosApp && (
              <p className="mt-4 text-xs leading-relaxed break-keep text-white/60">
                시작하면{" "}
                <Link href="/terms" className="underline underline-offset-4">
                  이용약관
                </Link>
                과{" "}
                <Link href="/privacy" className="underline underline-offset-4">
                  개인정보 처리방침
                </Link>
                에 동의한 것으로 봐요.
              </p>
            )}
            <p className="mt-4 flex justify-center gap-6 text-sm">
              <Link href="/guide" className="inline-flex min-h-11 items-center text-moon underline underline-offset-4">사용방법</Link>
              <Link href="/market" className="inline-flex min-h-11 items-center text-moon underline underline-offset-4">장터 구경하기</Link>
            </p>
            {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
          </>
        ) : (
          <div className="mt-6">
            <h2 className="font-title text-2xl leading-relaxed">어떻게 불러드릴까요?</h2>
            <form onSubmit={save} className="mt-6">
              <label htmlFor="nickname" className="sr-only">닉네임</label>
              <input
                id="nickname"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={12}
                placeholder="닉네임을 입력해 주세요"
                className="min-h-14 w-full rounded-xl border border-white/15 bg-transparent px-4 text-base ring-moon/60 placeholder:text-white/35 focus:outline-none focus:ring-2"
              />
              <p className="mt-2 text-right text-xs text-white/60">{length}/12 (2자 이상)</p>
              <button
                disabled={saving || length < 2}
                className="mt-6 min-h-14 w-full rounded-xl bg-moon px-6 py-4 font-cute text-base text-night active:opacity-80 disabled:opacity-40"
              >
                {saving ? "준비하는 중…" : "이 이름으로 시작하기"}
              </button>
              {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>}
            </form>
            <p className="mt-6 text-sm text-moon">시작 선물 꿈 구슬 {BEAD_REWARDS.signupAnonymous.toLocaleString()}개</p>
            {!guest && <p className="mt-6 text-xs leading-relaxed text-white/60">다음에도 같은 {apple ? "Apple" : "카카오"} 계정으로 로그인하면 이 닉네임과 꿈·구슬을 그대로 사용할 수 있어요.</p>}
          </div>
        )}
      </div>
    </section>
  );
}
