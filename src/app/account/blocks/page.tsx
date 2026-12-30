import Link from "next/link";
import { redirect } from "next/navigation";
import { UnblockButton } from "@/app/safety-actions";
import { myBlocks } from "@/lib/blocks";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "차단 목록, 몽상가게" };

// 내가 차단한 판매자 목록: MY 화면 아래 "차단 목록"에서 들어와요
export default async function BlocksPage() {
  if (!isSupabaseConfigured) redirect("/");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const blocks = await myBlocks(supabase);

  return (
    <div>
      <Link href="/" className="-ml-1 inline-flex min-h-11 items-center px-1 text-sm text-white/70">
        ← MY
      </Link>
      <h1 className="mt-4 font-title text-2xl font-bold">차단 목록</h1>
      <p className="mt-2 text-sm leading-relaxed break-keep text-white/70">차단한 판매자의 꿈은 장터에서 보이지 않아요.</p>

      {blocks.length === 0 ? (
        <p className="mt-6 text-center text-sm text-white/60">차단한 판매자가 없어요.</p>
      ) : (
        <ul className="mt-6 divide-y divide-white/10">
          {blocks.map((b) => (
            <li key={b.blocked_id} className="flex items-center justify-between gap-4 py-4">
              <span className="text-sm">{b.nickname}</span>
              <UnblockButton blockedId={b.blocked_id} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
