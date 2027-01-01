import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PREVIEW_LOGIN_NOTE } from "@/lib/previewLanding";

const read = (p: string) => readFileSync(p, "utf8");

describe("도란톡 명칭", () => {
  it("로그인 안내 문구가 도란톡이에요", () => {
    expect(PREVIEW_LOGIN_NOTE).toContain("도란톡");
    expect(PREVIEW_LOGIN_NOTE).not.toContain("상담실");
  });
  it("홈 입구 카드: 배지·제목·설명 구조", () => {
    const s = read("src/components/landing/GuestChatEntry.tsx");
    expect(s).toContain("도리랑 도란도란");
    expect(s).toContain(">도란톡</p>");
    expect(s).toContain("내 사주로 답해줘 · {FREE_DAILY_LINE}");
    expect(s).not.toMatch(/도유\s?상담실/);
  });
  it("하단 탭·도란톡 화면·로그인 안내에 옛 이름이 없어요", () => {
    for (const f of ["src/components/landing/BottomTabs.tsx", "src/components/chat/ChatHome.tsx", "src/app/chat/page.tsx"]) {
      const lines = read(f).split("\n").filter((l) => !/^\s*(\/\*|\*|\/\/)/.test(l));
      expect(lines.join("\n"), f).not.toMatch(/도유\s?상담실/);
    }
  });
  it("결제·약관·개인정보·환불·관리자 화면과 통계 라벨에도 옛 이름이 없어요", () => {
    const files = [
      "src/app/terms/page.tsx",
      "src/app/privacy/page.tsx",
      "src/app/refund/page.tsx",
      "src/app/pay/toss/page.tsx",
      "src/components/admin/AdminDashboard.tsx",
      "src/components/admin/ChatEvalApp.tsx",
      "src/app/admin/chat-eval/page.tsx",
      "src/lib/visitTrack.ts",
    ];
    for (const f of files) expect(read(f), f).not.toMatch(/상담실/);
    expect(read("src/components/admin/OverviewTabs.tsx")).toContain("도란톡 건강도");
  });
  it("내부 식별자(추적 키·주소)는 그대로예요", () => {
    const v = read("src/lib/visitTrack.ts");
    for (const k of ["home_consult", "menu_consult", "chat_tab", "lp_chat"]) expect(v).toContain(`key: "${k}"`);
  });
  it("주소는 그대로 /chat 이에요", () => {
    expect(read("src/components/landing/BottomTabs.tsx")).toContain('href="/chat"');
  });
});
