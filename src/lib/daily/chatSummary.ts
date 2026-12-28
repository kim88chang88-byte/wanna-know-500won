import { MONTH_PICKS, pickResult, type MonthPickId } from "@/lib/daily/monthPick";
import { monthNumber, monthReport, type MonthChart } from "@/lib/daily/monthly";
import { SITUATIONS, situationResult, type SituationKey } from "@/lib/daily/situation";
import { dayLabel } from "@/lib/daily/topicToday";

/*
 * 월 운세·상황 뽑기에서 상담실로 넘기는 요약. 첫 줄의 "주제:"로 상담가가 정해져요(chatRooms.roomCharacter).
 * 리포트의 종합 풀이 대신, 방금 화면에서 본 결과를 그대로 알려 줘요.
 */

export function monthChatSummary(chart: MonthChart, monthKey: string, pick: MonthPickId | null = null): string {
  const r = monthReport(chart, monthKey);
  const rule = pick ? MONTH_PICKS[pick] : null;
  const p = pick ? pickResult(chart, monthKey, pick) : null;
  return [
    rule?.topic ? `주제: ${rule.topic} (${monthNumber(monthKey)}월 흐름)` : `주제: ${monthNumber(monthKey)}월 운세`,
    ...(rule && p ? [`고른 고민: ${rule.short}. ${p.line}`, `이 고민에 좋은 날: ${r.month}월 ${p.good.day}일(${p.good.act}), 조심: ${r.month}월 ${p.care.day}일(${p.care.act})`] : []),
    `이달 점수 ${r.score}점. ${r.line}`,
    `좋은 날: ${r.good.map((g) => `${r.month}월 ${g.day}일(${g.act})`).join(", ")}`,
    `조심할 날: ${r.month}월 ${r.care.day}일(${r.care.act})`,
  ].join("\n");
}

export function situationChatSummary(chart: MonthChart, key: SituationKey, dayKey: string): string {
  const s = SITUATIONS[key];
  const r = situationResult(chart, key, dayKey);
  return [`주제: ${s.chatTopic}`, `질문: ${s.question} (${dayLabel(dayKey)})`, `그날 점수 ${r.score}점. ${r.verdict}`, `좋은 때: ${r.good}`, `조심: ${r.care}`].join("\n");
}
