import { NextResponse } from "next/server";
import { buildDailyFacts, kstToday } from "@/lib/ai/dailyFacts";
import { topicToday, todayStatement } from "@/lib/daily/topicToday";
import { tasteAnswer, tasteQuestions } from "@/lib/chatTaste";
import { birthTraits, parsePreviewTopic, PREVIEW_TODAY } from "@/lib/previewLanding";
import { dailyLine } from "@/lib/daily/line";
import { kstDay } from "@/lib/db/kst";
import { enforceLimits, guardOrigin } from "@/lib/guard";
import { calculateSaju } from "@/lib/saju/calculate";
import { SajuInputError } from "@/lib/saju/errors";

export const runtime = "nodejs";

/**
 * 가입 없이 생년월일(양력)만으로 받아 보는 '오늘의 도리 한마디'. AI 를 부르지 않고, 아무것도 저장하지 않아요.
 * 일진과 일간의 관계만 쓰므로 태어난 시각·성별은 결과에 영향이 없고, 시각은 있어도 되고 없어도 돼요.
 */
export async function POST(request: Request) {
  const blocked = guardOrigin(request);
  if (blocked) return blocked;
  const denied = await enforceLimits(request, { name: "daily-try", windowMs: 60000, ip: 12, user: 12 }, "잠시 뒤에 다시 시도해 줘.");
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as { year?: unknown; month?: unknown; day?: unknown; hour?: unknown; minute?: unknown; calendar?: unknown; isLeapMonth?: unknown; topic?: unknown } | null;
  const year = Number(body?.year);
  const month = Number(body?.month);
  const day = Number(body?.day);
  const lunar = body?.calendar === "lunar";
  const isLeapMonth = lunar && body?.isLeapMonth === true;
  // 음력은 없는 날짜(작은 달 30일, 윤달 없는 해의 윤달)를 변환기가 알려 주므로 여기서는 범위만 봐요
  const valid =
    Number.isInteger(year) && Number.isInteger(month) && Number.isInteger(day) &&
    year >= 1900 && year <= new Date().getUTCFullYear() && month >= 1 && month <= 12 && day >= 1 && day <= 31 &&
    (lunar || new Date(Date.UTC(year, month - 1, day)).getUTCMonth() === month - 1);
  if (!valid) return NextResponse.json({ error: "생년월일을 다시 확인해 줘." }, { status: 400 });
  // 태어난 시간은 선택. 있으면 형식만 확인해서 계산에 넘겨요. (한마디는 일진과 일간만 쓰므로 결과는 같아요)
  const hasTime = body?.hour !== undefined && body?.hour !== null;
  const hour = hasTime ? Number(body?.hour) : null;
  const minute = hasTime ? Number(body?.minute ?? 0) : 0;
  if (hasTime && (!Number.isInteger(hour) || !Number.isInteger(minute) || hour! < 0 || hour! > 23 || minute < 0 || minute > 59)) {
    return NextResponse.json({ error: "태어난 시간을 다시 확인해 줘." }, { status: 400 });
  }

  try {
    const chart = calculateSaju({ year, month, day, hour, minute, calendar: lunar ? "lunar" : "solar", isLeapMonth, gender: "female" });
    const now = new Date();
    const r = dailyLine(buildDailyFacts(chart, kstToday(now)), kstDay(now));
    // 미리보기 주제에 맞춰 '오늘의 ○○운은 N점이야' 문장을 만들어요. 성별을 모르니 연애운 가산점은 빼요.
    const today = PREVIEW_TODAY[parsePreviewTopic(body?.topic)];
    const statement = todayStatement(topicToday(chart, null, today.topic, kstDay(now)), today.name, kstDay(now));
    const preview = parsePreviewTopic(body?.topic);
    // 상담실 맛보기: 고를 수 있는 질문과 그 답 (AI 없이 계산)
    const taste = tasteQuestions(preview).map((question, i) => ({ question, answer: tasteAnswer(chart, preview, i, kstToday(now)) }));
    return NextResponse.json({ day: kstDay(now), line: r.line, tip: r.tip, caution: r.caution, ganzhi: r.ganzhi, traits: birthTraits(chart), statement, taste }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof SajuInputError) return NextResponse.json({ error: err.message }, { status: 400 });
    return NextResponse.json({ error: "한마디를 만들지 못했어. 잠시 뒤에 다시 시도해 줘." }, { status: 502 });
  }
}
