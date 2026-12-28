import { AI_IMAGE_NOTICE, ageOn, partnerAgeFor, type Element5 } from "@/lib/ai/image";
import { chapterName } from "@/lib/ai/bookChapter";
import { partnerImageExists, partnerImageKey, partnerPublicUrl, variantFor, variantOrder } from "@/lib/ai/partnerStore";
import { loadDbConfig } from "@/lib/db/supabase";
import { STEMS } from "@/lib/saju/constants";
import { partnerCard } from "./loveCard";
import { partnerProfile, partnerTitle, profileSeed } from "./partnerProfile";
import type { PartnerImageView, PremiumReportView } from "./types";
import type { BirthInput } from "@/lib/saju/types";

/** 용신(첫 글자의 천간)의 오행. 없으면 물로 둬요. (partner-image 경로와 같은 규칙) */
function elementOf(yongsin: string[]): Element5 {
  const s = STEMS.find((x) => x.hanja === yongsin[0]?.[0]);
  return (s?.element as Element5 | undefined) ?? "water";
}

/**
 * 샘플 사주서 연애운 장에 붙는 '운명의 상대' 카드.
 * 글(유형·만날 시기와 장소·외모·직업·성격)은 규칙으로 만들어서 비용이 없고, 사진은 서버에 저장해 둔 것만 써요. AI 이미지는 절대 만들지 않아요.
 * 저장된 사진이 없으면 사진 없이 프로필 카드만 나와요. (실제 이용자 결과와 같은 화면이에요)
 */
export async function buildSamplePartner(report: PremiumReportView, input: BirthInput, name: string, now: Date): Promise<PartnerImageView | null> {
  const g = input.gender;
  if (g !== "male" && g !== "female") return null;
  const partnerAge = partnerAgeFor(g, ageOn(input, now));
  if (!partnerAge) return null;
  const el = elementOf(report.yongsin);
  const partner = g === "male" ? "female" : "male";
  const seed = (input.year * 400 + input.month * 31 + input.day) % 6;
  const variant = variantFor({ year: input.year, month: input.month, day: input.day, hour: input.hour });
  const profile = partnerProfile(partner, el, profileSeed(input));
  const title = partnerTitle(chapterName(name));
  const dayFull = report.pillars.find((p) => p.key === "day")?.full ?? "";
  const card = partnerCard({ element: el, seed: profileSeed(input), dayStem: dayFull[0] ?? "", pillars: report.pillars.map((p) => ({ key: p.key, full: p.full })), profile, now });
  let src: string | null = null;
  const store = loadDbConfig(process.env);
  if (store) {
    try {
      const keys = variantOrder(variant).map((v) => partnerImageKey(partner, partnerAge, el, seed, v));
      const has = await Promise.all(keys.map((k) => partnerImageExists(store.url, k)));
      const idx = has.indexOf(true);
      if (idx >= 0) src = partnerPublicUrl(store.url, keys[idx]);
    } catch {
      /* 저장소를 못 읽으면 사진 없이 프로필만 보여요 */
    }
  }
  return { src, notice: AI_IMAGE_NOTICE, alt: title, title, profile, card };
}
