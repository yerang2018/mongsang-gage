import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import DeleteForm from "./delete-form";

export const metadata = { title: "계정 삭제, 몽상가게" };

// 계정 삭제 화면 (애플 심사 필수): MY 화면 맨 아래 "계정 삭제"에서 들어와요
export default async function DeleteAccountPage() {
  if (!isSupabaseConfigured) redirect("/");
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  if (!user) redirect("/");
  const withApple = user.identities?.some((i) => i.provider === "apple");

  return (
    <div>
      <Link href="/" className="-ml-1 inline-flex min-h-11 items-center px-1 text-sm text-white/70">
        ← MY
      </Link>
      <h1 className="mt-4 font-title text-2xl font-bold">계정 삭제</h1>
      <p className="mt-2 text-sm leading-relaxed break-keep text-white/70">
        계정을 지우면 되돌릴 수 없어요. 아래 내용을 확인해 주세요.
      </p>

      <ul className="mt-6 space-y-2 rounded-2xl bg-white/5 p-4 text-sm leading-relaxed break-keep">
        <li>· 닉네임과 로그인 정보가 지워져요.</li>
        <li>· 내가 적은 꿈과 해몽이 지워져요.</li>
        <li>· 남은 구슬은 사라지고 돌려받을 수 없어요.</li>
        <li>· 이미 판 꿈은 산 분이 계속 볼 수 있고, 판 사람 이름은 &quot;탈퇴회원&quot;으로 바뀌어요.</li>
      </ul>

      {/* Apple 로그인 연결은 서버에서 끊지 못해서(애플 열쇠가 없음), 애플 안내(TN3194)대로 직접 끊는 방법을 알려 줘요 */}
      {withApple && (
        <p className="mt-4 text-sm leading-relaxed break-keep text-white/70">
          Apple 로그인 연결은 아이폰 설정에서 맨 위 내 이름 → Apple로 로그인 → 몽상가게를 차례로 눌러 끊을 수 있어요.
        </p>
      )}

      <DeleteForm />
    </div>
  );
}
