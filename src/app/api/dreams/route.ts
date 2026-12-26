import { NextResponse } from "next/server";
import { basisOf, DEFAULT_CHARACTER_DESC, readingOf } from "@/lib/dream";
import { matchLore } from "@/lib/dream-lore";
import { sajuOf } from "@/lib/saju";
import { DreamInputSchema, type DreamRequestInput } from "@/lib/dream-input";
import { GeminiBusyError, GeminiError, interpretDream, isGeminiConfigured, type DreamProgress } from "@/lib/gemini";
import { gradeForScore } from "@/lib/grades";
import { findDreamPhoto } from "@/lib/photo";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// 모델을 여러 개 시도할 수 있어 넉넉히
export const maxDuration = 120;

// 화면으로 한 줄씩 보내는 소식 (NDJSON: 줄마다 JSON 하나)
export type DreamStreamEvent =
  | DreamProgress
  | { type: "done"; id: string; beadsAwarded: number }
  | { type: "safety" }
  | { type: "error"; error: string };

// 꿈 올리기: Gemini 해몽(만들어지는 중간 내용을 실시간 전송) → 등급 계산 → DB 저장 (+ 꿈 기록 구슬)
export async function POST(req: Request) {
  if (!isGeminiConfigured() || !isAdminConfigured()) {
    return NextResponse.json(
      { error: "해몽 서비스에 연결하지 못했어요. 잠시 후 다시 시도해 주세요." },
      { status: 500 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });

  const parsed = DreamInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "입력을 확인해 주세요." }, { status: 400 });
  }
  const input = parsed.data;

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: DreamStreamEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      try {
        send(await interpretAndSave(user.id, input, send));
      } catch (err) {
        console.error("dream stream error", err);
        send({ type: "error", error: "해몽 중 오류가 났어요. 다시 시도해 주세요." });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}

async function interpretAndSave(
  userId: string,
  input: DreamRequestInput,
  send: (e: DreamStreamEvent) => void,
): Promise<DreamStreamEvent> {
  // 해몽 근거: 꿈 글과 맞는 옛 해몽서 구절, 그리고 생년월일이 있으면 만세력 계산 (생년월일 자체는 AI에게 보내지 않아요)
  const lore = matchLore(input.dreamText);
  const saju = sajuOf(input.birthDate, input.birthTime, lore.element);
  let ai;
  try {
    ai = await interpretDream(
      {
        dreamText: input.dreamText,
        excludedScenes: input.excludedScenes,
        birthDate: input.birthDate,
        birthTime: input.birthTime,
        characterDesc: DEFAULT_CHARACTER_DESC,
        upcoming: input.upcoming,
        mood: input.mood,
        when: input.when,
        lore: lore.entries,
        saju,
      },
      send,
      { userId },
    );
  } catch (err) {
    if (err instanceof GeminiBusyError) return { type: "error", error: err.message };
    console.error("Gemini error", err);
    return { type: "error", error: err instanceof GeminiError ? err.message : "해몽 중 오류가 났어요. 다시 시도해 주세요." };
  }

  // 힘든 꿈: 저장하지 않고 위로의 말만
  if (ai.safety_flag) return { type: "safety" };

  // 해몽은 언제나 "소장"(나만 보기)으로 저장하고, 장터에 올릴지는 결과를 본 뒤 본인이 골라요 (2026-12-20)
  const grade = gradeForScore(ai.luck_score);
  const admin = createAdminClient();
  const { data, error } = await admin
    .rpc("record_dream", {
      p_owner: userId,
      p_text: input.dreamText,
      p_excluded_scenes: input.excludedScenes || null,
      p_visibility: "private",
      p_title: ai.title,
      p_symbols: ai.symbols,
      p_luck_score: ai.luck_score,
      p_grade: grade.code,
      p_luck_tags: ai.luck_tags,
      p_headline: ai.headline,
      p_interpretation: ai.interpretation,
      p_lucky: null, // 예전 DB 함수 인자는 유지하되, 행운의 색·물건은 더 만들지 않아요.
      p_panels: [], // 4컷 그림 보류 중이라 콘티를 만들지 않음
      p_reading: readingOf(ai, input.upcoming, basisOf(ai, lore.entries, saju)),
    })
    .single<{ dream_id: string; beads_awarded: number }>();

  if (error || !data) {
    console.error("record_dream error", error);
    return { type: "error", error: "꿈을 저장하지 못했어요." };
  }

  // 꿈 표지 사진 (최대 3.5초). 못 찾거나 저장이 안 돼도 해몽 결과는 그대로 보여 주고, 표지는 직접 그린 달밤 그림이 대신해요
  const photo = await findDreamPhoto(ai.photo_query, data.dream_id);
  if (photo) {
    const { error: photoError } = await admin.from("dreams").update({ photo }).eq("id", data.dream_id);
    if (photoError) console.warn("꿈 표지 저장 실패", photoError.message);
  }
  return { type: "done", id: data.dream_id, beadsAwarded: data.beads_awarded };
}
