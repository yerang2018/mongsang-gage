-- 2026-12-29 사용자 차단 (애플 심사: 다른 사람 글이 보이는 앱은 신고와 함께 차단이 있어야 함)
-- 적용: Supabase SQL Editor 에 이 파일 전체를 붙여 넣고 Run. 여러 번 실행해도 안전하고, 기존 표·함수는 바꾸지 않아요.
--   (실행 전에는 앱이 알아서 "차단 없음"으로 동작해요: 장터는 그대로 보이고 차단 버튼은 안내 문구만 보여 줘요)
-- 차단하면: 그 판매자가 쓴 꿈이 내 장터·베스트셀러·방금 팔린 꿈에서 안 보이고, 판매 화면도 가려져요.
-- 이미 산 꿈은 그대로 볼 수 있어요. 상대에게는 알리지 않아요.

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- 보안 규칙: 내가 차단한 목록만 볼 수 있음. 넣기·지우기는 아래 함수로만
alter table public.user_blocks enable row level security;
drop policy if exists "내 차단 목록만 조회" on public.user_blocks;
create policy "내 차단 목록만 조회" on public.user_blocks
  for select to authenticated using (blocker_id = auth.uid());

-- 이 꿈을 쓴 사람 차단 (장터에는 닉네임이 가려져 있어서 꿈으로 판매자를 가리킴)
create or replace function public.block_seller(p_dream uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  v_seller uuid;
begin
  if uid is null then
    raise exception '로그인이 필요해요';
  end if;
  -- 남에게 보이는 꿈만: 장터에 나왔거나 팔렸거나 꿈 구해요에 내민 꿈
  select d.original_owner_id into v_seller from public.dreams d
  where d.id = p_dream and (
    d.sale_status in ('on_sale', 'sold')
    or exists (select 1 from public.trades t where t.dream_id = d.id)
    or exists (select 1 from public.request_responses x where x.dream_id = d.id)
  );
  if v_seller is null then
    raise exception '차단할 수 없는 꿈이에요';
  end if;
  if v_seller = uid then
    raise exception '나를 차단할 수는 없어요';
  end if;
  if (select count(*) from public.user_blocks b where b.blocker_id = uid) >= 200 then
    raise exception '차단은 200명까지 할 수 있어요';
  end if;
  insert into public.user_blocks (blocker_id, blocked_id) values (uid, v_seller)
  on conflict do nothing;
end;
$$;
revoke all on function public.block_seller(uuid) from public, anon;
grant execute on function public.block_seller(uuid) to authenticated;

-- 차단 해제
create or replace function public.unblock_user(p_blocked uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.user_blocks where blocker_id = auth.uid() and blocked_id = p_blocked;
$$;
revoke all on function public.unblock_user(uuid) from public, anon;
grant execute on function public.unblock_user(uuid) to authenticated;

-- 넘겨준 꿈 가운데 내가 차단한 사람이 쓴 꿈만 돌려줌 (장터 목록에서 빼는 데 씀). 로그인 안 했으면 빈 목록
create or replace function public.blocked_dream_ids(p_ids uuid[])
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select d.id from public.dreams d
  join public.user_blocks b on b.blocked_id = d.original_owner_id and b.blocker_id = auth.uid()
  where d.id = any (p_ids);
$$;
revoke all on function public.blocked_dream_ids(uuid[]) from public;
grant execute on function public.blocked_dream_ids(uuid[]) to anon, authenticated;

-- 내 차단 목록 (닉네임은 장터처럼 가려서)
create or replace function public.my_blocks()
returns table (blocked_id uuid, nickname text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.blocked_id, public.mask_nickname(coalesce(p.nickname, '이름없음')), b.created_at
  from public.user_blocks b
  join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc;
$$;
revoke all on function public.my_blocks() from public, anon;
grant execute on function public.my_blocks() to authenticated;
