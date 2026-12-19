-- 2026-11-22 예랑님 요청: 판매 카드에 꿈 원문 "미리보기"(앞부분 + ...)를 보여 줌.
-- 전체 원문은 여전히 산 사람(과 꿈꾼 사람)만 /dreams/[id] 에서 봄. 원문 전체는 이 함수가 돌려주지 않음.
-- 적용: Supabase SQL Editor 에 이 파일 전체를 붙여 넣고 Run. (기존 값은 바꾸지 않음, 함수만 다시 만듦)
drop function if exists public.get_sale_card(uuid);
create function public.get_sale_card(p_dream uuid)
returns table (
  dream_id uuid,
  title text,
  grade text,
  luck_tags text[],
  headline text,
  price_type text,
  price integer,
  sale_status text,
  sale_expires_at timestamptz,
  expired boolean,
  seller_id uuid,
  seller_nickname text,
  has_reading boolean,
  symbols text[],
  luck_score smallint,
  photo jsonb,
  text_preview text
)
language sql
security definer
set search_path = ''
stable
as $$
  select d.id, d.title, d.grade, d.luck_tags, d.headline, d.price_type, d.price, d.sale_status,
         d.sale_expires_at, now() >= d.sale_expires_at, d.original_owner_id, public.mask_nickname(p.nickname),
         d.reading is not null, d.symbols, d.luck_score, d.photo,
         -- 앞 18글자에서 자른 단어 하나를 뺀 뒤 "...": "제가 전남친을 만났는데 뽀뽀했어요" → "제가 전남친을 만났는데..."
         case when length(d.text) > 0
           then coalesce(nullif(regexp_replace(left(d.text, 18), '\s\S*$', ''), ''), left(d.text, 8)) || '...'
           else null end
  from public.dreams d
  join public.profiles p on p.id = d.original_owner_id
  where d.id = p_dream and d.sale_status in ('on_sale', 'sold') and d.hidden_at is null;
$$;
revoke all on function public.get_sale_card(uuid) from public;
grant execute on function public.get_sale_card(uuid) to anon, authenticated;
