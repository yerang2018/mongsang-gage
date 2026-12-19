import MoonMark from "@/app/moon-mark";
import { photoOf, pickIndex } from "@/lib/photo";

// 꿈 표지: 꿈 하나를 책 표지 같은 작품 한 장으로 보여 줘요 (2026-12-20 예랑님 "사진이나 그림 붙여서 하나의 작품처럼").
// 사진은 꿈 내용으로 찾은 Unsplash 무료 사진, 사진이 없는 예전 꿈은 운에 맞춘 달밤 그림(아래 NightArt)을 그려요.
// mini·thumb = 목록의 작은 그림(글씨 없음), shelf = 베스트셀러 칸, hero = 상세 화면의 큰 표지
type Props = {
  id: string;
  title: string;
  photo?: unknown;
  tags?: readonly string[] | null;
  by?: string; // "예*님의 꿈"
  size: "mini" | "thumb" | "shelf" | "hero";
};

const BOX = {
  mini: "w-12 rounded",
  thumb: "w-[72px] rounded-md",
  shelf: "w-full rounded-lg",
  hero: "mx-auto w-60 rounded-lg shadow-[0_18px_40px_-18px_rgb(40_28_56/55%)]",
} as const;

export default function DreamCover({ id, title, photo, tags, by, size }: Props) {
  const image = photoOf(photo);
  const label = size === "shelf" || size === "hero";
  const hero = size === "hero";
  return (
    <div className={`relative aspect-[3/4] shrink-0 overflow-hidden bg-moon ${BOX[size]}`}>
      {/* 달밤 그림은 항상 밑에 깔아 둬요: 사진이 늦게 오거나 못 와도 빈 칸이 보이지 않게 */}
      <NightArt seed={id} tag={tags?.[0]} />
      {image && (
        // eslint-disable-next-line @next/next/no-img-element -- Unsplash 규칙상 원본 주소를 그대로 써야 함
        <img src={hero ? image.regular : image.small} alt="" loading={label ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover" />
      )}
      {label && (
        <>
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(24_16_36/82%)_0%,rgb(24_16_36/38%)_38%,transparent_62%)]" />
          {/* 책등과 안쪽 테두리: 사진 한 장을 책 표지처럼 묶어 줘요 */}
          <div className="absolute inset-y-0 left-0 w-2 bg-[linear-gradient(to_right,rgb(0_0_0/28%),rgb(255_255_255/16%),transparent)]" />
          <div className={`absolute rounded-[3px] border border-night/45 ${hero ? "inset-3" : "inset-1.5"}`} />
          <div className={`absolute text-night ${hero ? "inset-x-6 bottom-6" : "inset-x-3 bottom-3"}`}>
            <p className={`line-clamp-3 font-title break-keep ${hero ? "text-2xl leading-snug" : "text-sm leading-snug"}`}>{title}</p>
            {by && <p className={`truncate opacity-85 ${hero ? "mt-2 text-xs" : "mt-1 text-[11px]"}`}>{by}</p>}
          </div>
          {hero && (
            <p className="absolute left-6 top-6 flex items-center gap-1 font-brand text-xs text-night drop-shadow">
              <MoonMark size={14} />
              몽상가게
            </p>
          )}
        </>
      )}
    </div>
  );
}

// 사진 출처 (Unsplash 규칙: 작가 이름과 링크를 보여 줘야 함)
export function CoverCredit({ photo }: { photo?: unknown }) {
  const image = photoOf(photo);
  if (!image) return null;
  return (
    <p className="mt-3 text-center text-[11px] text-white/60">
      사진{" "}
      <a href={image.author_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
        {image.author}
      </a>
      {" / "}
      <a href={image.page} target="_blank" rel="noreferrer" className="underline underline-offset-2">
        Unsplash
      </a>
    </p>
  );
}

// 사진이 없을 때 그리는 달밤: 운마다 색이 다르고, 꿈마다 달의 자리와 산 모양이 달라요
const NIGHT: Record<string, [string, string, string, string]> = {
  재물운: ["#33240f", "#b4843a", "#ffe9b0", "#241806"],
  합격운: ["#18233f", "#7090c4", "#f4f7ff", "#0f172b"],
  연애운: ["#43203a", "#d08ba0", "#ffeef2", "#2c1226"],
  건강운: ["#143330", "#7fb09a", "#f3fff6", "#0c2220"],
  귀인운: ["#2b203f", "#9480b6", "#f8f2ff", "#1c142b"],
};

function NightArt({ seed, tag }: { seed: string; tag?: string }) {
  const [top, bottom, moon, hill] = NIGHT[tag ?? ""] ?? NIGHT.귀인운;
  const at = (key: string, range: number) => pickIndex(seed + key, range);
  const x = 80 + at("x", 140);
  const y = 90 + at("y", 70);
  const r = 26 + at("r", 22);
  const far = 250 + at("far", 30);
  const near = 310 + at("near", 30);
  const sway = at("sway", 60);
  const gradient = `night-${tag ? pickIndex(tag, 9999) : 0}`;
  return (
    <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="absolute inset-0 h-full w-full">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="300" height="400" fill={`url(#${gradient})`} />
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx={at(`sx${i}`, 300)} cy={at(`sy${i}`, 230)} r={i % 4 === 0 ? 1.8 : 1.1} fill={moon} opacity={0.35 + (i % 3) * 0.2} />
      ))}
      <circle cx={x} cy={y} r={r * 1.9} fill={moon} opacity=".1" />
      <circle cx={x} cy={y} r={r} fill={moon} />
      <path d={`M0 ${far} C ${60 + sway} ${far - 60}, ${130 + sway} ${far + 24}, 190 ${far - 14} S 270 ${far - 44}, 300 ${far - 10} V400 H0Z`} fill={hill} opacity=".45" />
      <path d={`M0 ${near} C 70 ${near - 10 - sway / 2}, ${120 + sway} ${near + 30}, 200 ${near - 6} S 280 ${near + 14}, 300 ${near - 8} V400 H0Z`} fill={hill} />
    </svg>
  );
}
