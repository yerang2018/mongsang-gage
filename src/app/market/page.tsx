import Link from "next/link";
import Brand from "@/app/brand";
import DreamCover from "@/app/dream-cover";
import MoonMark from "@/app/moon-mark";
import TabBar from "@/app/tab-bar";
import { buildBuzz, ListingRow, type Listing, type RecentSale } from "./listing-card";
import MarketTicker from "./market-ticker";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import MarketSearchForm from "./search-form";
import GradeSelect from "./grade-select";
import { analyzeMarketQuery, marketHref, resolveMarketGrade, resolveMarketSort, searchMarketListings, sortMarketListings } from "@/lib/market-search";
import { GRADES } from "@/lib/grades";
import { hideBlocked } from "@/lib/blocks";
import { getBestsellers, type Bestseller } from "@/lib/sell-to-many";

export const dynamic = "force-dynamic";

const SORTS = [
  ["new", "최신순"],
  ["grade", "등급순"],
] as const;

// 공개 꿈 장터: 판매 중인 꿈을 누구나 둘러봄. 카드를 누르면 판매 카드(/sale/[id])로
// 2026-12-20 예랑님 "글이 많음": 추천 검색어·검색 설명을 빼고 검색 칸 → 베스트셀러 → 목록만 남김
export default async function MarketPage({ searchParams }: { searchParams: Promise<{ sort?: string; q?: string; all?: string; grade?: string }> }) {
  const sp = await searchParams;
  const search = analyzeMarketQuery(sp.q);
  const query = search.query;
  // 꿈을 검색했을 땐 등급 높은 순이 기본 (직접 최신순을 누르면 최신순)
  const sort = sp.sort ? resolveMarketSort(sp.sort) : query ? "grade" : resolveMarketSort(undefined);
  const grade = resolveMarketGrade(sp.grade); // 고른 꿈 등급 (없으면 전체)

  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const searchTags = search.tags.length ? search.tags : [null];
  const browsing = !query && !grade;
  const [listingResults, recentRes, rawBestsellers, { data: auth }] = await Promise.all([
    Promise.all(searchTags.map((searchTag) => supabase.rpc("market_listings", { p_tag: searchTag, p_sort: sort }))),
    supabase.rpc("market_recent_sales"),
    browsing ? getBestsellers(supabase) : null,
    supabase.auth.getUser(),
  ]);
  const listingError = listingResults.some((result) => result.error);
  const rawPool = [...new Map(listingResults.flatMap((result) => (result.data ?? []) as Listing[]).map((dream) => [dream.dream_id, dream])).values()];
  // 내가 차단한 판매자의 꿈은 목록·방금 팔린 꿈·베스트셀러에서 뺌 (DB 0024 전에는 그대로)
  const [pool, recent, shownBestsellers] = await hideBlocked(supabase, rawPool, (recentRes.data ?? []) as RecentSale[], rawBestsellers ?? []);
  const bestsellers = rawBestsellers ? shownBestsellers : null; // null = 베스트셀러 칸을 안 보여 줌 (검색 중이거나 DB 0022 전)
  const allListings = sortMarketListings(searchMarketListings(pool, query), sort);
  const listings = grade ? allListings.filter((d) => d.grade === grade) : allListings;
  const gradeName = GRADES.find((g) => g.code === grade)?.name;
  const visibleListings = sp.all === "1" ? listings : listings.slice(0, 5);
  const here = marketHref({ sort, query, grade });
  const me = auth.user?.id;
  const writeHref = me ? "/dreams/new" : "/";

  return (
    <div className="kk-market">
      <header className="flex items-center justify-between">
        <Brand />
        {/* 로그인했으면 아래 탭(MY)으로 돌아감 */}
        {!me && (
          <Link href="/" className="inline-flex min-h-11 items-center text-xs text-white/70 underline underline-offset-4">
            시작하기
          </Link>
        )}
      </header>

      <div className="kk-market-news"><MarketTicker items={buildBuzz(allListings, recent)} /></div>
      <div className="kk-market-heading mt-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="font-title text-[28px] font-bold leading-snug"><Link href="/market" aria-label="꿈 장터 첫 화면으로">꿈 장터</Link></h1>
          <MoonMark size={22} className="text-moon/65" />
        </div>
        <Link href="/grades" className="inline-flex min-h-11 items-center gap-2 text-sm text-white/60">
          등급 안내 ›
        </Link>
      </div>
      <p className="mt-2 text-sm break-keep text-white/70">꿈을 사면 꿈 이야기와 해몽이 모두 열려요.</p>
      <MarketSearchForm query={query} sort={sort} grade={grade} />

      {bestsellers && <BestsellerShelf items={bestsellers} />}

      {/* 정렬은 목록을 내려 볼 때 위에 붙어요. 아이폰 앱에서는 시계·배터리 표시 바로 아래에 붙어요 (브라우저에서는 0) */}
      <div className="kk-market-filters sticky top-[env(safe-area-inset-top)] z-30 -mx-4 mt-6 border-b border-white/10 bg-background px-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-white/70">{query ? "찾은 꿈" : "판매 중"} {listings.length}개</p>
          <div className="flex items-center gap-2">
            <GradeSelect
              value={grade ?? ""}
              options={[
                { value: "", label: "전체 등급", href: marketHref({ sort, query }) },
                ...GRADES.filter((g) => g.priceType === "beads").map((g) => ({ value: g.code, label: g.name, href: marketHref({ sort, query, grade: g.code }) })),
              ]}
            />
            <nav className="flex shrink-0 text-xs" aria-label="정렬">
              {SORTS.map(([s, label]) => (
                <Link key={s} href={marketHref({ sort: s, query, grade })} aria-current={sort === s ? "page" : undefined} className={`inline-flex min-h-11 items-center px-1.5 ${sort === s ? "font-bold text-moon" : "text-white/60"}`}>
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>

      {listingError ? (
        <p className="mt-6 rounded-xl bg-white/5 p-4 text-sm text-white/70">장터를 불러오지 못했어요. 잠시 뒤 다시 확인해 주세요.</p>
      ) : listings.length === 0 ? (
        <div className="kk-market-empty mt-6 rounded-2xl p-6 text-center text-sm text-white/60">
          <MoonMark size={36} className="mx-auto text-moon/65" />
          <p className="mt-4">{grade ? `${gradeName} 꿈은 아직 장터에 없어요.` : query ? "찾는 꿈이 아직 장터에 없어요." : "아직 장터에 나온 꿈이 없어요."}</p>
          <Link href={grade || query ? "/market" : writeHref} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-moon px-6 font-cute text-night">
            {grade || query ? "전체 꿈 보기" : "내 꿈 해몽받기"}
          </Link>
        </div>
      ) : (
        <ul className="kk-market-list divide-y divide-white/10">
          {visibleListings.map((d) => (
            <li key={d.dream_id}>
              <ListingRow d={d} mine={d.seller_id === me} query={query} sort={sort} />
            </li>
          ))}
        </ul>
      )}

      {!listingError && sp.all !== "1" && listings.length > 5 && (
        <Link href={`${here}${here.includes("?") ? "&" : "?"}all=1`} className="mt-4 flex min-h-12 items-center justify-center rounded-xl border border-moon/20 text-sm font-medium text-moon">전체보기 ({listings.length}개)</Link>
      )}

      {/* 중고 거래 앱의 "글쓰기"처럼 오른쪽 아래에 떠 있는 버튼 */}
      <div className="kk-fab kk-market-actions pointer-events-none fixed inset-x-0 bottom-4 z-40 mx-auto flex max-w-md justify-end px-4">
        <Link
          href={writeHref}
          className="kk-market-compose pointer-events-auto inline-flex min-h-12 items-center rounded-full bg-moon px-6 font-cute text-base text-night active:scale-[0.97]"
        >
          + 내 꿈 해몽받기
        </Link>
      </div>
      <TabBar />
    </div>
  );
}

// 꿈 베스트셀러: 많이 팔린 순. 실제로 산 사람 수만 보여 주고, 아직 없으면 지어내지 않고 한 줄로 알려요
function BestsellerShelf({ items }: { items: Bestseller[] }) {
  return (
    <section className="mt-6" aria-labelledby="bestseller-heading">
      <h2 id="bestseller-heading" className="font-title text-xl">꿈 베스트셀러</h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm break-keep text-white/60">아직 자리가 비어 있어요. 가장 많이 팔린 꿈이 여기에 올라와요.</p>
      ) : (
        <ol className="-mx-4 mt-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
          {items.map((d, i) => (
            <li key={d.dream_id} className="w-36 shrink-0 snap-start scroll-ml-4">
              <Link href={`/sale/${d.dream_id}`} className="block">
                <DreamCover id={d.dream_id} title={d.title} photo={d.photo} tags={d.luck_tags} by={`${d.seller_nickname}님의 꿈`} size="shelf" />
                <p className="mt-2 flex items-baseline gap-2 text-sm">
                  <b className="font-title text-lg text-moon">{i + 1}위</b>
                  <span className="text-white/70">{d.sales_count.toLocaleString()}명이 샀어요</span>
                </p>
                <p className="text-sm font-bold">{d.price.toLocaleString()}구슬</p>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
