import type { Reading } from "@/lib/dream";
import { objectParticle } from "@/lib/korean";

export type ReadingView = {
  interpretation: string;
  reading: Reading | null;
  luck_tags?: string[] | null;
};

// React가 텍스트를 그대로 이스케이프해요. HTML을 해석하지 않고 핵심 문구만 강조합니다.
function Highlight({ text }: { text: string }) {
  const marked = text.includes("**") ? text : text.replace(/^(.{1,140}?[.!?])(?=\s|$)/u, "**$1**");
  return <>{marked.split(/(\*\*[^*]+\*\*)/g).map((part, i) => part.startsWith("**") && part.endsWith("**")
    ? <mark key={i} className="rounded-sm bg-moon/15 px-0.5 font-medium text-moon">{part.slice(2, -2)}</mark>
    : part)}</>;
}

const GIFT_PEOPLE: Record<string, { person: string; reason: string; message: string }> = {
  합격운: { person: "시험이나 면접을 앞두고 긴장하는 사람", reason: "이 꿈에 담긴 합격운을 응원하는 마음으로 전해 보세요. 결과를 보장하는 선물이 아니라, 준비해 온 시간을 믿어 준다는 뜻을 담을 수 있어요.", message: "준비한 만큼 차분히 해내길 바라. 좋은 꿈 하나 보낼게." },
  재물운: { person: "새로운 일이나 사업을 시작하는 사람", reason: "넉넉함과 기회를 바라는 마음을 담아 보내기 좋은 꿈이에요. 새 출발을 지켜보고 응원한다는 메시지와 함께 전해 보세요.", message: "새로 시작하는 일이 잘 풀렸으면 좋겠어. 좋은 기운을 나눌게." },
  연애운: { person: "새로운 인연을 기다리는 사람", reason: "따뜻한 만남과 관계를 바라는 마음을 담아 전할 수 있어요. 특정인의 마음이나 재회를 약속하기보다 편안한 인연을 응원해 보세요.", message: "너를 편안하게 해주는 좋은 인연이 찾아오길 바라." },
  건강운: { person: "몸과 마음이 지쳐 쉬어 갈 시간이 필요한 사람", reason: "무탈하고 편안한 하루를 바라는 응원으로 보내 보세요. 건강의 회복을 보장하기보다 곁에서 마음을 보탠다는 뜻을 전할 수 있어요.", message: "오늘은 네 마음이 조금 더 편안했으면 좋겠어." },
  귀인운: { person: "새 환경에 적응하며 응원이 필요한 사람", reason: "좋은 만남과 도움을 바라는 마음을 담아 보내기 좋아요. 혼자 애쓰지 않아도 된다는 말을 함께 전해 보세요.", message: "새로운 곳에서도 네 편이 되어 줄 사람들을 만나길 바라." },
};

export default function ReadingSections({ dream }: { dream: ReadingView; gradeName?: string }) {
  const r = dream.reading;
  // 상자를 겹겹이 두르지 않고, 가는 줄로만 나눠요. 눈에 띄는 칸은 "기운 점수"와 "오늘 쓰는 법" 둘뿐
  const basis = r?.basis && (r.basis.lore.length > 0 || r.basis.saju) ? r.basis : null;
  const block = "mt-8 border-t border-white/10 pt-6 text-sm leading-loose";
  const heading = "font-title text-lg font-bold";
  const gift = r?.gift_recommendation ?? GIFT_PEOPLE[dream.luck_tags?.[0] ?? ""] ?? {
    person: "요즘 응원 한마디가 필요한 사람", reason: "이 꿈에서 마음에 남은 장면을 떠올리며 그 사람에게 전하고 싶은 말을 적어 보세요.", message: "네 하루에 좋은 기운이 머물렀으면 좋겠어.",
  };
  return (
    <>
      {r?.aura && (
        <section className="mt-6 rounded-2xl bg-moon/10 p-5" aria-labelledby="aura-heading">
          <h2 id="aura-heading" className={heading}>이 꿈이 주는 기운</h2>
          <p className="mt-2 text-sm text-white/75">
            <b className="font-medium text-moon">{r.aura.event}</b>{objectParticle(r.aura.event)} 앞둔 나에게 얼마나 맞을까요?
          </p>
          <p className="mt-3 flex items-baseline gap-1.5">
            <span className="shrink-0 whitespace-nowrap font-title text-3xl text-moon">{r.aura.score}점</span>
            <span className="text-xs text-white/65">/ 100 · 응원 점수예요. 결과를 정해 주지는 않아요</span>
          </p>
          <p className="mt-3 text-sm leading-relaxed break-keep text-white/85">{r.aura.reason}</p>
        </section>
      )}
      <section className={r?.aura ? block : "mt-6 text-sm leading-loose"}>
        <h2 className={heading}>이 꿈이 품은 징조</h2>
        <p className="mt-3 whitespace-pre-line"><Highlight text={dream.interpretation} /></p>
      </section>
      {basis && (
        <section className={block} aria-labelledby="basis-heading">
          <h2 id="basis-heading" className={heading}>이 해몽의 근거</h2>
          <p className="mt-2 text-xs text-white/65">
            {basis.lore.length > 0 && basis.saju ? "옛 해몽서와 만세력 계산을" : basis.saju ? "만세력 계산을" : "옛 해몽서를"} 참고해 풀었어요.
          </p>
          {basis.lore.length > 0 && (
            <>
              <h3 className="mt-4 text-sm font-medium text-moon">옛 해몽서 구절</h3>
              <ul className="mt-2 space-y-4">{basis.lore.map((e) => <li key={e.original}>
                <p lang="zh-Hant" className="text-white/65">{e.original}</p>
                <p className="text-white/85">{e.meaning}</p>
                <p className="text-xs text-white/65">{e.source}</p>
              </li>)}</ul>
            </>
          )}
          {basis.saju && (
            <>
              <h3 className="mt-4 text-sm font-medium text-moon">만세력 계산</h3>
              <p className="mt-2 text-white/85">타고난 기운 <b className="font-medium text-moon">{basis.saju.element}</b></p>
              <p className="text-white/85">{basis.saju.note}</p>
              <p className="text-xs text-white/65">한국천문연구원 자료를 바탕으로 만든 공개 만세력 계산 도구로 계산했어요.</p>
            </>
          )}
          <p className="mt-4 text-xs leading-relaxed text-white/65">{basis.lore.length > 0 && basis.saju ? "옛 책의 풀이와 만세력은" : basis.saju ? "만세력은" : "옛 책의 풀이는"} 참고 자료예요. 재미로 보는 해몽이고, 앞일을 정해 주지는 않아요.</p>
        </section>
      )}
      {r && <>
        <section className={block}>
          <h2 className={heading}>상징을 풀어보면</h2>
          <ul className="mt-3 space-y-4">{r.symbol_readings.map((s) => <li key={s.symbol}>
            <p className="font-cute text-moon">「{s.symbol}」</p>
            <p className="mt-1 whitespace-pre-line text-white/85"><Highlight text={s.meaning} /></p>
          </li>)}</ul>
        </section>
        <section className={block}>
          <h2 className={heading}>이 꿈에 담긴 나의 속마음</h2>
          <p className="mt-3 whitespace-pre-line text-white/85"><Highlight text={r.scene_reading} /></p>
        </section>
        <section className={block}>
          <h2 className={heading}>오늘의 조언</h2>
          <h3 className="mt-3 text-sm font-medium text-moon">해 보면 좋아요</h3>
          <p className="mt-1 whitespace-pre-line"><Highlight text={r.advice.do} /></p>
          <h3 className="mt-4 text-sm font-medium text-white/80">조심해요</h3>
          <p className="mt-1 whitespace-pre-line"><Highlight text={r.advice.avoid} /></p>
        </section>
        {(r.fortune_timing?.trim() || r.today_action?.trim()) && (
          <section className="mt-8 rounded-2xl bg-moon p-5 text-night" aria-labelledby="use-heading">
            <h2 id="use-heading" className="font-title text-lg">이 기운, 이렇게 써요</h2>
            {r.fortune_timing?.trim() && (
              <>
                <h3 className="mt-4 text-xs font-medium opacity-80">언제 쓰면 좋을까요</h3>
                <p className="mt-1 text-sm leading-relaxed break-keep">{r.fortune_timing}</p>
              </>
            )}
            {r.today_action?.trim() && (
              <>
                <h3 className="mt-4 text-xs font-medium opacity-80">오늘 할 행동 한 줄</h3>
                <p className="mt-1 font-title text-xl leading-snug break-keep">{r.today_action}</p>
              </>
            )}
          </section>
        )}
      </>}
      <section className={block}>
        <h2 className={heading}>이 꿈을 보내주면 좋은 사람</h2>
        <p className="mt-3 font-medium text-moon">{gift.person}</p>
        <p className="mt-2"><Highlight text={gift.reason} /></p>
        <p className="mt-4 text-white/75">“{gift.message}”</p>
      </section>
    </>
  );
}
