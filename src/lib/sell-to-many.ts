import type { SupabaseClient } from "@supabase/supabase-js";

// 여러 명에게 팔기·베스트셀러 (DB 0022_sell_to_many.sql).
// 운영 DB에 0022를 넣기 전에는 함수가 없어서 null 이 와요 → 화면은 예전처럼 "한 꿈은 한 사람에게만"으로 안내해요
export type Bestseller = {
  dream_id: string;
  title: string;
  grade: string;
  luck_tags: string[];
  price: number;
  seller_nickname: string;
  photo: unknown;
  sales_count: number;
};

export async function getBestsellers(supabase: SupabaseClient): Promise<Bestseller[] | null> {
  const { data, error } = await supabase.rpc("market_bestsellers");
  return error ? null : ((data ?? []) as Bestseller[]);
}

export async function getSalesCount(supabase: SupabaseClient, dreamId: string): Promise<number | null> {
  const { data, error } = await supabase.rpc("dream_sales_count", { p_dream: dreamId });
  return error || typeof data !== "number" ? null : data;
}
