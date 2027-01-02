import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FREE_DAILY } from "@/lib/freeRules";
import { TRACK_EVENTS, isTrackEvent } from "@/lib/visitTrack";

const read = (p: string) => readFileSync(p, "utf8");

describe("도란톡 직접 물어보기 버튼", () => {
  const picker = read("src/components/chat/ConcernPicker.tsx");
  const home = read("src/components/chat/ChatHome.tsx");

  it("주제를 고르기 전에도 보이고, 고르면 그 상담가 방으로 가요", () => {
    // 버튼은 cur(선택된 주제) 분기 밖에 있어서 주제를 안 골라도 보여요
    const afterBranch = picker.split(") : (")[1] ?? "";
    expect(afterBranch).toContain('data-testid="concern-free"');
    expect(picker).toContain('직접 물어보기');
    expect(picker).toContain('const freeRoom = cur ?? concernRoom("people")');
    expect(picker).toContain("onFree(freeRoom.key)");
  });
  it("기존 질문 3개 선택 경로는 그대로예요", () => {
    expect(picker).toContain("<AskButtons questions={cur.questions} onPick={(q) => onAsk(cur.key, q)} />");
    expect(home).toContain("onAsk={(k, q) => void startConcern(k, q)}");
  });
  it("직접 입력은 질문을 보내지 않고 방만 열어요(자동 전송 없음)", () => {
    expect(home).toContain("onFree={(k) => void startConcern(k, null)}");
    expect(home).toContain("setAutoAsk(question);"); // null 이면 ChatApp 의 자동 전송이 일어나지 않아요(!autoAsk 로 건너뜀)
    expect(read("src/components/chat/ChatApp.tsx")).toContain("if (!ready || !autoAsk || readOnly) return;");
  });
  it("차감 시점을 화면에 밝혀요", () => {
    expect(picker).toContain("방에 들어가는 것만으로는 무료 횟수가 줄지 않아");
    expect(picker).toContain("질문을 보내면 1번 차감");
    expect(FREE_DAILY).toBe(3);
  });
  it("무료 규칙·로그인·결제 코드는 이 기능에서 바뀌지 않아요", () => {
    expect(home).toContain("chatLogin=1");
    expect(home).not.toMatch(/takeQuestion|chatTake|pay\/toss/);
  });
  it("측정 이벤트가 등록돼 있어요", () => {
    expect(TRACK_EVENTS).toContain("concern_free");
    expect(isTrackEvent("concern_free")).toBe(true);
  });
});
