import { NextResponse } from "next/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// 판매 그만하기: 장터에 올린 내 꿈을 다시 소장(나만 보기)으로 (2026-12-20).
// 이미 산 사람은 거래 기록으로 계속 볼 수 있고, 새로 사는 것만 멈춰요. 예전에 "판매 완료"된 꿈은 바꾸지 않아요
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "꿈을 찾을 수 없어요." }, { status: 404 });
  if (!isAdminConfigured()) return NextResponse.json({ error: "잠시 후 다시 시도해 주세요." }, { status: 500 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });

  const { data, error } = await createAdminClient()
    .from("dreams")
    .update({ sale_status: "none", visibility: "private" })
    .eq("id", id)
    .eq("original_owner_id", user.id)
    .eq("owner_id", user.id)
    .eq("sale_status", "on_sale")
    .select("id");
  if (error) {
    console.error("keep dream error", error);
    return NextResponse.json({ error: "바꾸지 못했어요. 다시 시도해 주세요." }, { status: 500 });
  }
  if (!data?.length) return NextResponse.json({ error: "지금 판매 중인 내 꿈이 아니에요." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
