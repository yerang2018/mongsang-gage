"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { DreamStreamEvent } from "@/app/api/dreams/route";
import SafetyNotice from "@/app/safety-notice";
import { BEAD_REWARDS } from "@/lib/grades";
import DreamWaiting, { type LiveReading } from "./dream-waiting";
import { isValidBirthDate, todayInKorea } from "@/lib/birth-date";
import { MOOD_OPTIONS, UPCOMING_OPTIONS, WHEN_OPTIONS, hasUpcomingEvent, type Mood, type Upcoming, type When } from "@/lib/dream-context";
import ChoiceChips from "./choice-chips";
import AiConsent, { hasAiConsent, saveAiConsent } from "./ai-consent";
import { isIosApp } from "@/lib/native-app";

// 적던 꿈을 이 탭에서만 잠깐 기억해요. 실수로 뒤로 가거나 처리방침을 보고 돌아와도 글이 남아 있게. 해몽이 끝나면 지워요
const DRAFT_KEY = "mongsang_dream_draft";
function saveDraft(text: string) {
  try {
    if (text) window.sessionStorage.setItem(DRAFT_KEY, text);
    else window.sessionStorage.removeItem(DRAFT_KEY);
  } catch {}
}

const EMPTY_LIVE: LiveReading = { readings: [], scoring: false, retrying: false };

export default function NewDreamPage() {
  const router = useRouter();
  const [dreamText, setDreamText] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [birthTime, setBirthTime] = useState("");
  const [upcoming, setUpcoming] = useState<Upcoming | "">("");
  const [mood, setMood] = useState<Mood | "">("");
  const [when, setWhen] = useState<When | "">("");
  const [loading, setLoading] = useState(false);
  const [live, setLive] = useState<LiveReading>(EMPTY_LIVE);
  const [error, setError] = useState("");
  const [safety, setSafety] = useState(false);
  const [askingAi, setAskingAi] = useState(false);
  useEffect(() => {
    try {
      setDreamText((now) => now || window.sessionStorage.getItem(DRAFT_KEY) || "");
    } catch {}
  }, []);

  // 서버가 해몽을 만드는 동안 한 줄씩 보내는 소식(NDJSON)을 받아 기다림 화면에 반영
  function apply(e: DreamStreamEvent) {
    switch (e.type) {
      case "title":
        return setLive((l) => ({ ...l, title: e.value, retrying: false }));
      case "symbols":
        return setLive((l) => ({ ...l, symbols: e.value }));
      case "reading":
        return setLive((l) => ({ ...l, readings: [...l.readings, { symbol: e.symbol, meaning: e.meaning }] }));
      case "scoring":
        return setLive((l) => ({ ...l, scoring: true }));
      case "retry":
        return setLive({ ...EMPTY_LIVE, retrying: true });
    }
  }

  async function submit(agreed = false) {
    if (!isValidBirthDate(birthDate)) {
      setError("생년월일을 확인해 주세요.");
      return;
    }
    // 아이폰 앱: 처음 한 번은 Google AI에 보내도 되는지 물어본 뒤에만 보내요 (애플 심사 규칙)
    if (isIosApp() && !agreed && !hasAiConsent()) {
      setAskingAi(true);
      return;
    }
    setLoading(true);
    setError("");
    setLive(EMPTY_LIVE);
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const res = await fetch("/api/dreams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // 4컷 그림 보류 중이라 "그리지 않을 장면" 칸은 숨기고 빈 값으로 보냄
        body: JSON.stringify({
          dreamText, excludedScenes: "", birthDate, ...(birthTime && { birthTime }),
          // 고르지 않은 질문은 보내지 않아요
          ...(upcoming && { upcoming }), ...(mood && { mood }), ...(when && hasUpcomingEvent(upcoming) && { when }),
        }),
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "오류가 났어요.");
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const e = JSON.parse(line) as DreamStreamEvent;
          if (e.type === "error") throw new Error(e.error);
          if (e.type === "safety") {
            saveDraft("");
            return setSafety(true);
          }
          if (e.type === "done") {
            saveDraft("");
            const q = new URLSearchParams({ new: "1", ...(e.beadsAwarded ? { beads: String(e.beadsAwarded) } : {}) });
            router.push(`/dreams/${e.id}?${q}`);
            return;
          }
          apply(e);
        }
      }
      throw new Error("해몽이 중간에 끊겼어요. 다시 시도해 주세요.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "오류가 났어요.");
      setLoading(false);
    }
  }

  if (safety) return <SafetyNotice />;
  if (loading) return <DreamWaiting live={live} />;

  const len = dreamText.trim().length;

  return (
    <div>
      <Link href="/" className="-ml-1 inline-flex min-h-11 items-center px-1 text-sm text-white/70">
        ← 꿈 서랍
      </Link>
      <h1 className="mt-4 font-title text-2xl font-bold">어젯밤 무슨 꿈 꿨어요?</h1>

      <textarea
        aria-label="꿈 내용"
        value={dreamText}
        onChange={(e) => {
          setDreamText(e.target.value);
          saveDraft(e.target.value);
        }}
        rows={7}
        maxLength={2000}
        placeholder="예) 시골집 마당에 커다란 돼지가 들어왔는데, 금화를 물고 있었어요. 엄마가 웃으면서 잡으라고 했고 저는 신났어요."
        className="mt-4 w-full rounded-2xl bg-white/10 p-4 text-base outline-none ring-moon/60 placeholder:text-white/30 focus:ring-2"
      />
      <p className="text-right text-xs text-white/60">{len}/2000</p>

      <ChoiceChips label="요즘 가장 앞둔 일은?" hint="(선택)" options={UPCOMING_OPTIONS} value={upcoming} onChange={setUpcoming} />
      {hasUpcomingEvent(upcoming) && <ChoiceChips label="그 일은 언제쯤이에요?" hint="(선택)" options={WHEN_OPTIONS} value={when} onChange={setWhen} />}

      {/* 안 적어도 되는 칸은 접어 둠 (2026-12-20 "단순하게") */}
      <details className="mt-6 rounded-xl border border-white/10 px-4">
        <summary className="flex min-h-12 cursor-pointer items-center text-sm text-white/75">더 자세한 해몽을 원하면 (선택)</summary>
        <div className="pb-4">
          <ChoiceChips label="그 꿈에서 느낀 기분은?" options={MOOD_OPTIONS} value={mood} onChange={setMood} />
          <label className="mt-6 block text-sm text-white/70">
            생년월일 (양력)
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              min="1900-01-01"
              max={todayInKorea()}
              className="mt-2 min-h-12 w-full min-w-0 rounded-xl bg-white/10 px-4 py-3 text-base outline-none ring-moon/60 focus:ring-2"
            />
          </label>
          <label className="mt-4 block text-sm text-white/70">
            태어난 시간
            <input
              type="time"
              value={birthTime}
              onChange={(e) => setBirthTime(e.target.value)}
              aria-describedby="birth-date-help"
              className="mt-2 min-h-12 w-full min-w-0 rounded-xl bg-white/10 px-4 py-3 text-base outline-none ring-moon/60 focus:ring-2"
            />
          </label>
          <p id="birth-date-help" className="mt-2 text-xs text-white/60">생년월일을 적으면 만세력으로 타고난 기운을 계산해 해몽에 더해요. 계산에만 쓰고 저장하지 않아요.</p>
        </div>
      </details>

      <button
        type="button"
        onClick={() => submit()}
        disabled={loading || len < 10}
        className="mt-6 w-full rounded-2xl bg-moon py-4 font-cute text-lg text-night active:scale-[0.98] disabled:opacity-40"
      >
        {loading ? "꿈에 남은 징조를 읽는 중" : "해몽받기"}
      </button>
      {error && <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>}
      <p className="mt-4 text-center text-sm leading-relaxed break-keep text-white/70">해몽은 나만 볼 수 있어요. 팔지 말지는 결과를 보고 골라요.</p>
      <p className="mt-2 text-center text-xs text-white/60">꿈을 적으면 구슬 {BEAD_REWARDS.dreamRecord}개 (하루 {BEAD_REWARDS.dreamRecordDailyLimit}번까지)</p>
      {askingAi && (
        <AiConsent
          onClose={() => setAskingAi(false)}
          onAgree={() => {
            saveAiConsent(true);
            setAskingAi(false);
            submit(true);
          }}
        />
      )}
    </div>
  );
}
