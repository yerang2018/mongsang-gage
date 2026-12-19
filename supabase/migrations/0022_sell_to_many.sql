-- 2026-12-20 예랑님 요청: "꿈을 여러명에게 팔수 있기, 꿈 베스트셀러 만들기"
-- 적용: Supabase SQL Editor 에 이 파일 전체를 붙여 넣고 Run. 여러 번 실행해도 안전하고, 기존 꿈·거래·구슬 잔액은 바꾸지 않아요.
--   (실행 전에는 앱이 알아서 예전처럼 "한 꿈은 한 사람에게만"으로 동작해요)
-- 바뀌는 것
--   1) 한 꿈을 여러 사람이 살 수 있음 (같은 사람은 한 번만). 팔려도 장터에 그대로 남고, 판 사람은 팔릴 때마다 꿈값을 받음
--   2) 산 사람은 거래 기록으로 원문·해몽을 봄 (예전엔 꿈의 주인이 산 사람으로 바뀌었음)
--   3) 하루 판매 3번 제한 → 30번 (여러 명에게 팔 수 있어야 해서. 장난 거래를 막는 안전선만 남김)
--   4) 베스트셀러 목록과 "몇 명이 샀는지" 조회
-- 이미 팔린 예전 꿈(sold)은 "한 사람만 갖는 꿈"으로 판 것이라 그대로 둠

-- ───────────── 1. 거래: 꿈 하나에 거래 하나 → 꿈 하나에 산 사람마다 하나 ─────────────
create unique index if not exists trades_dream_buyer_uidx on public.trades (dream_id, buyer_id);
alter table public.trades drop constraint if exists trades_dream_id_key;

-- ───────────── 2. 산 사람은 꿈 원문·해몽을 볼 수 있음 ─────────────
drop policy if exists "내가 산 꿈 조회" on public.dreams;
create policy "내가 산 꿈 조회" on public.dreams
  for select to authenticated using (
    exists (select 1 from public.trades t where t.dream_id = dreams.id and t.buyer_id = auth.uid())
  );

-- ───────────── 3. 판매 등록: 0018과 같고 하루 제한만 30번 ─────────────
create or replace function public.list_dream_for_sale(
  p_seller uuid,
  p_dream uuid,
  p_price_type text,
  p_price integer
)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.dreams;
  today date := (now() at time zone 'Asia/Seoul')::date;
  sold_today integer;
begin
  select * into d from public.dreams where id = p_dream for update;
  if d.id is null then
    raise exception '꿈을 찾을 수 없어요';
  end if;
  if d.owner_id <> p_seller or d.original_owner_id <> p_seller then
    raise exception '내가 꾼 꿈만 팔 수 있어요 (산 꿈은 되팔 수 없어요)';
  end if;
  if d.hidden_at is not null then
    raise exception '신고가 들어와 운영자가 확인 중인 꿈이에요';
  end if;
  if d.sale_status = 'sold' then
    raise exception '이미 팔린 꿈이에요';
  end if;
  if d.sale_status = 'on_sale' then
    return d.sale_expires_at;
  end if;
  if d.grade is null or d.grade = 'C' then
    raise exception '액땜몽은 팔 수 없어요';
  end if;
  if p_price_type <> 'beads' or p_price is null or p_price <= 0 then
    raise exception '꿈값이 등급과 맞지 않아요';
  end if;

  select count(*) into sold_today
  from public.trades
  where seller_id = p_seller and (created_at at time zone 'Asia/Seoul')::date = today;
  if sold_today >= 30 then
    raise exception '오늘은 꿈을 30번이나 팔았어요. 내일 다시 팔아 주세요';
  end if;

  update public.dreams
  set visibility = 'shared', sale_status = 'on_sale', price_type = 'beads', price = p_price,
      sale_expires_at = null, listed_at = now()
  where id = p_dream;

  return null;
end;
$$;

-- ───────────── 4. 구매: 0013과 같고, 꿈의 주인·판매 상태를 바꾸지 않음 ─────────────
create or replace function public.buy_dream(p_dream uuid, p_cheer text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  buyer uuid := auth.uid();
  d public.dreams;
  msg text := nullif(btrim(coalesce(p_cheer, '')), '');
  today date := (now() at time zone 'Asia/Seoul')::date;
  sold_today integer;
  balance bigint;
  new_trade uuid;
begin
  if buyer is null then
    raise exception '로그인이 필요해요';
  end if;
  if not exists (select 1 from public.profiles where id = buyer and nickname is not null) then
    raise exception '닉네임을 먼저 정해 주세요';
  end if;

  select * into d from public.dreams where id = p_dream for update;
  if d.id is null or d.sale_status = 'none' then
    raise exception '판매 중인 꿈이 아니에요';
  end if;
  if exists (select 1 from public.trades where dream_id = d.id and buyer_id = buyer) then
    raise exception '이미 산 꿈이에요. 내 꿈서랍에서 볼 수 있어요';
  end if;
  if d.sale_status = 'sold' then
    raise exception '아쉽게도 이미 다른 친구가 산 꿈이에요';
  end if;
  if now() >= d.sale_expires_at then
    raise exception '판매 시간이 끝난 꿈이에요';
  end if;
  if d.owner_id = buyer or d.original_owner_id = buyer then
    raise exception '내 꿈은 내가 살 수 없어요';
  end if;
  if char_length(msg) > 50 then
    raise exception '응원 한마디는 50자 이내로 적어 주세요';
  end if;
  if d.price_type = 'cheer' and msg is null then
    raise exception '응원 한마디를 적어 주세요';
  end if;

  perform pg_advisory_xact_lock(hashtext('user:' || least(buyer, d.owner_id)::text));
  perform pg_advisory_xact_lock(hashtext('user:' || greatest(buyer, d.owner_id)::text));

  select count(*) into sold_today
  from public.trades
  where seller_id = d.owner_id and (created_at at time zone 'Asia/Seoul')::date = today;
  if sold_today >= 30 then
    raise exception '이 친구는 오늘 꿈을 30번이나 팔았어요. 내일 다시 와 주세요';
  end if;

  if d.price_type = 'beads' then
    select coalesce(sum(delta), 0) into balance from public.bead_ledger where user_id = buyer;
    if balance < d.price then
      raise exception '꿈 구슬이 모자라요 (필요 %개, 보유 %개)', d.price, balance;
    end if;
  end if;

  insert into public.trades (dream_id, seller_id, buyer_id, price_type, price, cheer_message)
  values (d.id, d.owner_id, buyer, d.price_type, coalesce(d.price, 0), msg)
  returning id into new_trade;

  -- 장부의 중복 방지 키는 꿈 id가 아니라 거래 id (같은 꿈이 여러 번 팔려도 판 사람이 매번 받게)
  if d.price_type = 'beads' and d.price > 0 then
    insert into public.bead_ledger (user_id, delta, reason, ref_id, ref_key)
    values (buyer, -d.price, 'dream_bought', d.id, new_trade::text);
    insert into public.bead_ledger (user_id, delta, reason, ref_id, ref_key)
    values (d.owner_id, d.price, 'dream_sold', d.id, new_trade::text);
  end if;

  return new_trade;
end;
$$;

-- ───────────── 5. 이 꿈을 산 사람 수 (누구나, 숫자만) ─────────────
create or replace function public.dream_sales_count(p_dream uuid)
returns integer
language sql
security definer
set search_path = ''
stable
as $$
  select count(*)::integer
  from public.trades t
  join public.dreams d on d.id = t.dream_id
  where t.dream_id = p_dream and d.sale_status in ('on_sale', 'sold') and d.hidden_at is null;
$$;
revoke all on function public.dream_sales_count(uuid) from public;
grant execute on function public.dream_sales_count(uuid) to anon, authenticated;

-- ───────────── 6. 꿈 베스트셀러: 지금 살 수 있는 꿈 중 많이 팔린 순 5개 ─────────────
create or replace function public.market_bestsellers()
returns table (
  dream_id uuid,
  title text,
  grade text,
  luck_tags text[],
  price integer,
  seller_nickname text,
  photo jsonb,
  sales_count integer
)
language sql
security definer
set search_path = ''
stable
as $$
  select d.id, d.title, d.grade, d.luck_tags, d.price, public.mask_nickname(p.nickname), d.photo, s.n
  from (
    select t.dream_id, count(*)::integer as n, max(t.created_at) as last_at
    from public.trades t
    group by t.dream_id
  ) s
  join public.dreams d on d.id = s.dream_id
  join public.profiles p on p.id = d.original_owner_id
  where d.sale_status = 'on_sale' and d.price_type = 'beads' and d.hidden_at is null
    and (d.sale_expires_at is null or d.sale_expires_at > now())
  order by s.n desc, s.last_at desc
  limit 5;
$$;
revoke all on function public.market_bestsellers() from public;
grant execute on function public.market_bestsellers() to anon, authenticated;

-- ───────────── 7. 최근 거래 소식: 0015와 같고, 주인이 다시 "소장"으로 돌린 꿈은 빼요 (제목이 밖으로 나가지 않게) ─────────────
create or replace function public.market_recent_sales()
returns table (dream_id uuid, title text, grade text, price_type text, price integer, sold_at timestamptz, seller_nickname text)
language sql
security definer
set search_path = ''
stable
as $$
  select d.id, d.title, d.grade, t.price_type, t.price, t.created_at, public.mask_nickname(p.nickname)
  from public.trades t
  join public.dreams d on d.id = t.dream_id
  join public.profiles p on p.id = t.seller_id
  where d.hidden_at is null and d.sale_status in ('on_sale', 'sold')
  order by t.created_at desc
  limit 5;
$$;
