import { NextResponse } from "next/server";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// 계정 삭제 (애플 심사 필수). 로그인한 본인 계정만 지울 수 있어요.
// 1) DB 함수 delete_account 가 꿈·구슬·닉네임을 정리 (supabase/migrations/0023_delete_account.sql)
// 2) 로그인 정보를 지움. 거래 기록이 남는 계정은 줄을 남긴 채 이메일·카카오/Apple 연결만 지우고(soft delete),
//    거래가 없는 계정은 통째로 지워요
export async function POST() {
  if (!isAdminConfigured()) {
    return NextResponse.json({ error: ".env.local 에 SUPABASE_SECRET_KEY 를 넣고 서버를 다시 켜 주세요." }, { status: 500 });
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });

  const admin = createAdminClient();
  // 내가 한 차단과 나를 향한 차단 기록도 지움 (계정 줄이 남는 경우에도 깨끗하게)
  await admin.from("user_blocks").delete().or(`blocker_id.eq.${user.id},blocked_id.eq.${user.id}`);
  const { data: keepRow, error } = await admin.rpc("delete_account", { p_user: user.id });
  if (error) {
    console.error("delete_account error", error);
    return NextResponse.json({ error: "계정을 지우지 못했어요. 잠시 후 다시 시도해 주세요." }, { status: 500 });
  }

  const { error: authError } = await admin.auth.admin.deleteUser(user.id, keepRow === true);
  if (authError) {
    // 꿈과 구슬은 이미 정리됨. 로그인 정보만 남았으니 운영자가 확인할 수 있게 기록
    console.error("delete auth user error", user.id, authError);
    return NextResponse.json({ error: "계정 정보는 지웠지만 로그인 정보를 지우지 못했어요. 운영자에게 알려 주세요." }, { status: 500 });
  }

  await supabase.auth.signOut().catch(() => undefined); // 이 기기의 로그인 쿠키 지우기
  return NextResponse.json({ ok: true });
}
