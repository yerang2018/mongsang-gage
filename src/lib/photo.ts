import { z } from "zod";

// 꿈 표지 사진 (2026-12-20 예랑님 "꿈내용을 담은 사진이나 그림 붙여서 하나의 작품처럼").
// 해몽할 때 AI가 만든 영어 검색어(photo_query)로 Unsplash 무료 사진을 찾아 dreams.photo 에 저장해요. AI 그림과 달리 추가 비용이 없어요.
// 꿈 원문은 밖으로 보내지 않고, "koi fish" 같은 짧은 낱말만 보내요.
// 사진을 못 찾으면 null → 화면은 직접 그린 달밤 그림(dream-cover.tsx)을 보여 줘요.
export const PhotoSchema = z.object({
  small: z.url({ protocol: /^https$/, hostname: /^images\.unsplash\.com$/ }),
  regular: z.url({ protocol: /^https$/, hostname: /^images\.unsplash\.com$/ }),
  author: z.string(),
  author_url: z.url({ protocol: /^https$/, hostname: /^unsplash\.com$/ }),
  page: z.url({ protocol: /^https$/, hostname: /^unsplash\.com$/ }),
});
export type DreamPhoto = z.infer<typeof PhotoSchema>;

// DB에서 온 값이 이상하면 사진 없음으로 봐요
export function photoOf(value: unknown): DreamPhoto | null {
  const parsed = PhotoSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

// 영어 낱말만 남기고 짧게 (이름·숫자·한글이 섞여 나가지 않게)
export function cleanPhotoQuery(query: string | undefined): string {
  if (/coin|crypto|money|cash/i.test(query ?? "")) return "gold glitter"; // "gold coins"는 가상화폐 사진이 나와서 금빛으로 바꿔요
  return (query ?? "").toLowerCase().replace(/[^a-z\s-]/g, " ").split(/\s+/).filter(Boolean).slice(0, 3).join(" ");
}

// 같은 낱말이라도 꿈마다 다른 사진이 나오게 꿈 id로 하나를 골라요
export function pickIndex(seed: string, length: number): number {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  // 글자 하나만 달라도 멀리 떨어진 값이 나오게 한 번 더 섞어요 (별이 한곳에 몰리지 않게)
  hash = Math.imul(hash ^ (hash >>> 15), 2246822519);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489917);
  hash = (hash ^ (hash >>> 16)) >>> 0;
  return length > 0 ? hash % length : 0;
}

type UnsplashPhoto = {
  urls: { raw: string };
  links: { html: string; download_location: string };
  user: { name: string; links: { html: string } };
};

const UTM = "utm_source=mongsang_gage&utm_medium=referral";
const API = "https://api.unsplash.com";

export function isPhotoConfigured() {
  return (process.env.UNSPLASH_ACCESS_KEY ?? "").length > 20;
}

async function search(query: string, signal: AbortSignal): Promise<UnsplashPhoto[]> {
  const params = new URLSearchParams({ query, per_page: "5", orientation: "portrait", content_filter: "high" });
  const res = await fetch(`${API}/search/photos?${params}`, {
    headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}`, "Accept-Version": "v1" },
    signal,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Unsplash ${res.status}`);
  // 유료(plus) 사진은 빼고 무료 사진만
  return (((await res.json()) as { results?: UnsplashPhoto[] }).results ?? []).filter((photo) => new URL(photo.urls.raw).hostname === "images.unsplash.com");
}

// 검색어로 사진 하나를 골라요 (관련 높은 5장 중). 결과가 없으면 첫 낱말로 한 번 더. 오류·시간 초과면 null (해몽은 멈추지 않음)
export async function findDreamPhoto(rawQuery: string | undefined, seed: string, timeoutMs = 3_500): Promise<DreamPhoto | null> {
  const query = cleanPhotoQuery(rawQuery);
  if (!isPhotoConfigured() || !query) return null;
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    let results = await search(query, signal);
    const shorter = query.split(" ")[0];
    if (results.length === 0 && shorter !== query) results = await search(shorter, signal);
    const photo = results[pickIndex(seed, results.length)];
    if (!photo) return null;
    // Unsplash 규칙: 사진을 쓰면 download_location 을 한 번 불러 줘요 (결과는 안 기다림)
    void fetch(photo.links.download_location, { headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` } }).catch(() => {});
    const image = (width: number) => {
      const url = new URL(photo.urls.raw);
      for (const [key, value] of Object.entries({ w: width, h: Math.round(width * 1.35), fit: "crop", crop: "entropy", q: 75, fm: "jpg" })) url.searchParams.set(key, String(value));
      return url.toString();
    };
    return photoOf({
      small: image(360),
      regular: image(900),
      author: photo.user.name,
      author_url: `${photo.user.links.html}?${UTM}`,
      page: `${photo.links.html}?${UTM}`,
    });
  } catch (error) {
    console.warn("꿈 표지 사진을 찾지 못함", (error as Error).message);
    return null;
  }
}
