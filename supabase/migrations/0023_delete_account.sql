-- 2026-12-29 계정 삭제 (애플 심사 필수: 앱에서 계정을 만들 수 있으면 앱 안에서 지울 수도 있어야 함)
-- 적용: Supabase SQL Editor 에 이 파일 전체를 붙여 넣고 Run. 여러 번 실행해도 안전하고, 기존 꿈·거래·구슬은 바꾸지 않아요.
-- 계정을 지우면
--   1) 한 번도 안 팔린 내 꿈: 지움 (그 꿈의 선물 링크·신고 기록도 함께)
--   2) 팔린 적 있는 내 꿈: 산 사람이 계속 볼 수 있게 남기고 장터에서만 내림
--   3) 닉네임: "탈퇴회원" + 숫자로 바꿈 (거래 기록에 판 사람·산 사람 칸이 남아야 해서 줄 자체는 남김)
--   4) 남은 구슬: 0으로. 입금 대기 중인 충전 주문은 취소
--   5) 행동 기록의 계정 연결, 선물 링크, 꿈 요청: 지움
-- 로그인 정보(카카오·Apple 연결, 이메일)는 이 함수 다음에 서버가 Supabase 관리 기능으로 지워요 (src/app/api/account/delete/route.ts)
-- 돌려주는 값: true = 거래 기록이 있어 계정 줄을 남겨야 함(로그인 정보만 지움), false = 통째로 지워도 됨

alter table public.profiles add column if not exists deleted_at timestamptz;

drop function if exists public.delete_account(uuid);
create function public.delete_account(p_user uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance bigint;
  v_keep boolean;
begin
  if not exists (select 1 from profiles where id = p_user and deleted_at is null) then
    return exists (select 1 from profiles where id = p_user); -- 없는 계정이거나 이미 지운 계정
  end if;

  -- 1) 안 팔린 내 꿈
  delete from dreams d
  where d.original_owner_id = p_user and d.owner_id = p_user
    and not exists (select 1 from trades t where t.dream_id = d.id);

  -- 2) 팔린 적 있는 내 꿈은 장터에서만 내림 (예전 방식으로 한 사람에게 팔린 'sold'는 그대로)
  update dreams set sale_status = 'none', sale_expires_at = null
  where original_owner_id = p_user and sale_status = 'on_sale';

  -- 5) 선물 링크, 꿈 요청, 행동 기록 연결
  delete from gifts where sender_id = p_user;
  delete from request_responses where responder_id = p_user;
  delete from dream_requests where requester_id = p_user;
  update events set user_id = null where user_id = p_user;
  delete from metrics_excluded_users where user_id = p_user;

  -- 4) 구슬
  update bead_orders set status = 'cancelled', closed_at = now() where user_id = p_user and status = 'pending';
  select coalesce(sum(delta), 0) into v_balance from bead_ledger where user_id = p_user;
  if v_balance <> 0 then
    insert into bead_ledger (user_id, delta, reason, ref_key) values (p_user, -v_balance, 'account_deleted', 'account_deleted');
  end if;

  -- 3) 닉네임 (겹치지 않게 숫자를 붙임)
  update profiles
  set nickname = '탈퇴회원' || lpad((floor(random() * 100000000))::bigint::text, 8, '0'), deleted_at = now()
  where id = p_user;

  -- 거래(판 것·산 것)나 운영 기록이 걸려 있으면 계정 줄을 남김
  select exists (select 1 from trades where seller_id = p_user or buyer_id = p_user)
      or exists (select 1 from dreams where owner_id = p_user or original_owner_id = p_user)
      or exists (select 1 from bead_orders where handled_by = p_user)
      or exists (select 1 from dream_reports where resolved_by = p_user)
    into v_keep;
  return v_keep;
end;
$$;

-- 서버(비밀 키)만 부를 수 있음. 브라우저에서 남의 계정을 지울 수 없게
revoke all on function public.delete_account(uuid) from public, anon, authenticated;
grant execute on function public.delete_account(uuid) to service_role;
