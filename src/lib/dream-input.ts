import { z } from "zod";
import { isValidBirthDate } from "./birth-date";
import { MOOD_OPTIONS, UPCOMING_OPTIONS, WHEN_OPTIONS } from "./dream-context";

export const DreamInputSchema = z.object({
  dreamText: z.string().trim().min(10, "꿈 내용을 조금만 더 적어 주세요 (10자 이상).").max(2000, "꿈 내용은 2000자 이내로 줄여 주세요."),
  excludedScenes: z.string().trim().max(200).optional().default(""),
  birthDate: z.string().trim().refine((value) => isValidBirthDate(value), "생년월일을 확인해 주세요.").optional().default(""),
  // 해몽 전 질문 3개 (모두 선택, 정해진 선택지만 받음)
  upcoming: z.enum(UPCOMING_OPTIONS).optional(),
  mood: z.enum(MOOD_OPTIONS).optional(),
  when: z.enum(WHEN_OPTIONS).optional(),
  birthTime: z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "태어난 시간을 확인해 주세요.").optional().or(z.literal("")).default(""),
  pledge: z.literal(true, { error: "판매 서약에 체크해 주세요." }),
  visibility: z.enum(["private", "shared"]).default("private"),
});

export type DreamRequestInput = z.infer<typeof DreamInputSchema>;
