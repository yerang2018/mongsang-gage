import type { SupabaseClient } from "@supabase/supabase-js";

// 사용자 차단 (DB 0024_block_user.sql).
// 운영 DB에 0024를 넣기 전에는 함수가 없어서 오류가 와요 → 그때는 "차단 없음"으로 보고 목록을 그대로 돌려줘요

export type BlockedUser = { blocked_id: string; nickname: string; created_at: string };

/** 여러 목록에서 내가 차단한 사람의 꿈을 한 번의 조회로 뺌. 목록 순서와 모양은 그대로 */
export async function hideBlocked<T extends { dream_id: string }[][]>(supabase: SupabaseClient, ...lists: T): Promise<T> {
  const ids = [...new Set(lists.flat().map((item) => item.dream_id))];
  if (ids.length === 0) return lists;
  const { data, error } = await supabase.rpc("blocked_dream_ids", { p_ids: ids });
  if (error || !Array.isArray(data) || data.length === 0) return lists;
  const blocked = new Set(data as string[]);
  return lists.map((list) => list.filter((item) => !blocked.has(item.dream_id))) as T;
}

/** 이 사람을 내가 차단했는지 (내 차단 목록만 보이는 보안 규칙이라 남의 차단은 알 수 없어요) */
export async function isBlocked(supabase: SupabaseClient, me: string, other: string): Promise<boolean> {
  const { data, error } = await supabase.from("user_blocks").select("blocked_id").eq("blocker_id", me).eq("blocked_id", other).maybeSingle();
  return !error && !!data;
}

export async function myBlocks(supabase: SupabaseClient): Promise<BlockedUser[]> {
  const { data, error } = await supabase.rpc("my_blocks");
  return error ? [] : ((data ?? []) as BlockedUser[]);
}
