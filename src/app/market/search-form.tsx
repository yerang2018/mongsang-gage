import Link from "next/link";
import { MARKET_QUERY_LIMIT, marketHref, type MarketSort } from "@/lib/market-search";

// 꿈 검색 (2026-12-20: 추천 검색어·설명 글은 빼고 칸 하나만)
export default function MarketSearchForm({ query, sort, grade }: { query: string; sort: MarketSort; grade?: string | null }) {
  return (
    <form key={query} action="/market" role="search" className="mt-4">
      <div className="flex items-stretch gap-2">
        <input
          name="q"
          type="search"
          aria-label="꿈 찾기"
          defaultValue={query}
          maxLength={MARKET_QUERY_LIMIT}
          placeholder="면접, 돈, 연애, 돼지…"
          className="min-h-12 min-w-0 flex-1 rounded-xl border border-white/15 bg-night px-4 text-base focus:outline-moon"
        />
        {sort === "grade" && <input type="hidden" name="sort" value="grade" />}
        {grade && <input type="hidden" name="grade" value={grade} />}
        <button type="submit" className="min-h-12 shrink-0 rounded-xl bg-moon px-5 font-cute text-night">찾기</button>
      </div>
      {query && (
        <p className="mt-1 flex items-center justify-between gap-3 text-sm text-white/75">
          <span className="min-w-0 truncate">“{query}” 검색 결과</span>
          <Link href={marketHref({ sort, grade })} className="inline-flex min-h-11 shrink-0 items-center text-moon underline underline-offset-4">지우기</Link>
        </p>
      )}
    </form>
  );
}
