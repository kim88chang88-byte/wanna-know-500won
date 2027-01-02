import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const doc = readFileSync("docs/정책-초안/카카오-광고동의-검토-및-고정댓글-적용안.md", "utf8");

describe("카카오 광고동의·고정댓글 계획 문서", () => {
  it("초안·법률 검토 전이라고 밝히고, 채널 추가를 동의로 보지 않는다고 적었다", () => {
    expect(doc).toContain("법률 검토를 받지 않았");
    expect(doc).toContain("채널 친구 추가 ≠ 광고 수신 동의");
  });
  it("권장 고정댓글은 알림·혜택·결과를 약속하지 않는다", () => {
    const m = doc.match(/> \*\*고정댓글\(기본형\)\*\*\n> ([^\n]+)/);
    expect(m).not.toBeNull();
    expect(m![1]).not.toMatch(/알림|소식|혜택|이벤트|운이|놓치지|지금 안/);
    expect(m![1]).toContain("'도유사주'");
  });
  it("동의·발송은 코드에도 실제 방침·약관에도 들어가지 않았다", () => {
    for (const f of ["src/app/privacy/page.tsx", "src/app/terms/page.tsx"]) expect(readFileSync(f, "utf8"), f).not.toMatch(/광고성 (정보|메시지)/);
    expect(readFileSync("supabase/schema.sql", "utf8")).not.toContain("ad_consents");
    for (const f of ["src/components/landing/KakaoChannelCard.tsx", "src/components/landing/MenuButton.tsx"]) expect(readFileSync(f, "utf8"), f).not.toMatch(/consent|sendMessage|알림톡|친구톡/);
  });
});
