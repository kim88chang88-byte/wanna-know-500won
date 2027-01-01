import { describe, expect, it } from "vitest";
import { crisisNoticeOn, inputPlaceholder, type NoticeMsg } from "@/lib/crisisNotice";
import { isCrisis as fromServerModule } from "@/lib/ai/chat";
import { isCrisis } from "@/lib/crisisText";

const u = (text: string): NoticeMsg => ({ role: "user", text });
const d = (text: string, extra: Partial<NoticeMsg> = {}): NoticeMsg => ({ role: "dori", text, ...extra });

describe("위기 안내 조건부 표시", () => {
  it("일반 대화(연애·재물·일 고민)에서는 안내를 숨긴다", () => {
    const msgs = [u("올해 재물운 어때?"), d("올해는 흐름이 좋아."), u("이직해도 될까?"), d("시기를 보면…")];
    expect(crisisNoticeOn(msgs, "")).toBe(false);
    expect(crisisNoticeOn([u("회사 그만두고 싶다"), d("일이 많이 힘들구나.")], "")).toBe(false);
  });
  it("내가 보낸 말에 힘든 마음 신호가 있으면 보인다", () => {
    expect(crisisNoticeOn([u("요즘 너무 힘들어서 죽고 싶어"), d("…")], "")).toBe(true);
    expect(crisisNoticeOn([u("내가 없으면 다들 편할 것 같아")], "")).toBe(true);
  });
  it("도리가 안내만 한 답(quiet)이나 마음 달래는 답(🤍)이 있으면 보인다", () => {
    expect(crisisNoticeOn([u("아무 말"), d("지금 마음이 무거운 것 같아", { quiet: true })], "")).toBe(true);
    expect(crisisNoticeOn([u("외로워"), d("🤍 많이 외로웠겠다")], "")).toBe(true);
  });
  it("지금 입력창에 쓰는 글에서도 바로 보인다", () => {
    expect(crisisNoticeOn([], "자살하고 싶다")).toBe(true);
    expect(crisisNoticeOn([], "연애운 알려줘")).toBe(false);
  });
  it("충전 안내 같은 기록 줄은 신호로 보지 않는다", () => {
    expect(crisisNoticeOn([{ role: "dori", text: "🤍 충전했어", log: true }], "")).toBe(false);
  });
  it("입력창 안내 글: 일반은 중립, 신호가 있으면 힘든 마음도 적어도 된다고 알린다", () => {
    expect(inputPlaceholder({ left: 2, who: "도리", crisis: false })).toBe("도리에게 물어봐…");
    expect(inputPlaceholder({ left: 0, who: "도리", crisis: false })).toBe("오늘 무료 질문은 끝났어");
    expect(inputPlaceholder({ left: 0, who: "도리", crisis: true })).toContain("힘든 마음");
  });
  it("감지 기준은 서버와 같은 하나의 정규식이다(옮기기만 했고 바뀌지 않음)", () => {
    expect(fromServerModule).toBe(isCrisis);
    for (const t of ["죽고 싶다", "사라지고 싶어", "살기 싫어", "자해 생각이 나", "모든 걸 끝내고 싶어"]) expect(isCrisis(t), t).toBe(true);
    for (const t of ["투자 자해? 아니 손절", "연애운 알려줘", "시험 끝나면 좋겠다"]) expect(isCrisis(t), t).toBe(false);
  });
});
