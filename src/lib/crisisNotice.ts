import { isCrisis } from "@/lib/crisisText";

/*
 * 무료 질문이 끝난 화면 등에서 "자살예방 상담전화 109·112·119" 안내를 보여 줄지 정해요.
 * 일반 대화에서는 뜬금없으니 숨기고, 아래 신호가 하나라도 있으면 분명히 보여 줘요(보수적으로 넓게):
 *  - 이 방에서 도리가 마음이 힘든 말에 안내만 한 답(quiet)을 한 적이 있다
 *  - 도리가 마음을 달래는 답(🤍)을 한 적이 있다
 *  - 이 방에서 내가 보낸 말 중에 힘든 마음을 알아보는 글자(isCrisis)가 있다
 *  - 지금 입력창에 쓰고 있는 글에 그런 글자가 있다
 * 서버는 질문 횟수와 상관없이 이런 말을 언제나 안내로 받아 주고 질문 횟수도 쓰지 않아요. 이 함수는 화면 표시만 정해요.
 */
export interface NoticeMsg {
  role: "user" | "dori";
  text: string;
  quiet?: boolean;
  log?: boolean;
  error?: boolean;
}

export function crisisNoticeOn(msgs: NoticeMsg[], draft = ""): boolean {
  if (isCrisis(draft)) return true;
  return msgs.some((m) => {
    if (m.log) return false;
    if (m.role === "dori") return m.quiet === true || m.text.trimStart().startsWith("🤍");
    return isCrisis(m.text);
  });
}

/** 입력창 안내 글. 일반 대화에서는 중립 문구, 힘든 신호가 있으면 힘든 마음도 적어도 된다고 알려 줘요. */
export function inputPlaceholder(opts: { left: number; who: string; crisis: boolean }): string {
  if (opts.left > 0) return `${opts.who}에게 물어봐…`;
  return opts.crisis ? "질문은 끝났지만, 힘든 마음은 여기에 적어도 돼" : "오늘 무료 질문은 끝났어";
}
