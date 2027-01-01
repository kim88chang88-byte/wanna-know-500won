/*
 * 도리 답 끝의 다음 행동 선택지. 눌러도 무료 횟수 규칙은 그대로예요:
 * 질문을 보내는 버튼은 기존 질문처럼 1번으로 세고(cost 1), 화면만 옮기는 버튼은 세지 않아요(cost 0).
 * 직접 입력은 언제나 가능해요. 마음이 힘든 답, 오류, 횟수가 없을 때는 질문 버튼을 내놓지 않아요.
 */
export interface EndingOption {
  id: "more" | "todo" | "other";
  label: string;
  /** 눌렀을 때 보낼 질문. 없으면 질문을 보내지 않아요 */
  ask?: string;
  /** 이 버튼이 쓰는 질문 횟수 */
  cost: 0 | 1;
}

export function endingOptions(i: { left: number; quiet?: boolean; error?: boolean; text: string; hasChoices?: boolean }): EndingOption[] {
  if (i.error || i.quiet || i.hasChoices || i.text.trimStart().startsWith("🤍")) return [];
  const out: EndingOption[] = [];
  if (i.left > 0) {
    out.push({ id: "more", label: "더 자세히 알려줘", ask: "조금 더 자세히 알려줘", cost: 1 });
    out.push({ id: "todo", label: "오늘 할 일 정해줘", ask: "오늘 내가 할 일 하나만 정해줘", cost: 1 });
  }
  out.push({ id: "other", label: "다른 고민 얘기할래", cost: 0 });
  return out;
}

/** 버튼 근처에 보여 줄 차감 안내 */
export function endingCostNote(left: number): string {
  return `앞의 두 버튼은 질문 1번으로 세어져 (오늘 ${left}번 남음) · 직접 써도 돼 · 마지막 버튼은 질문을 안 써`;
}
