import { describe, expect, it } from "vitest";
import { tidyBold } from "../boldTidy";

describe("굵은 강조 정리", () => {
  it("첫째·둘째 중 하나에만 줄이 있으면 모두 뺀다", () => {
    const t = "첫째, **월급이 들어오면 먼저 나눠 담는 습관**을 만들어 봐. 둘째, 한 달에 한 번 점검해. 셋째, 쓰는 곳을 적어 둬.";
    expect(tidyBold(t)).toBe(t.replace(/\*\*/g, ""));
  });
  it("낱말 하나에 긋거나 너무 긴 구절은 뺀다", () => {
    expect(tidyBold("‘월주’에서는 **월주** 이야기를 해.")).toBe("‘월주’에서는 월주 이야기를 해.");
  });
  it("문단마다 가장 긴 핵심 한 구절만 남긴다", () => {
    const out = tidyBold("**짧은 핵심이야** 그리고 **이쪽이 더 긴 핵심 구절이야** 마무리.");
    expect(out.match(/\*\*/g)?.length).toBe(2);
    expect(out).toContain("**이쪽이 더 긴 핵심 구절이야**");
  });
  it("모든 줄에 붙은 목록 머리말은 그대로 두고, 일부에만 붙으면 뺀다", () => {
    const all = "- **목 기운** · 설명\n- **화 기운** · 설명";
    expect(tidyBold(all)).toBe(all);
    expect(tidyBold("- **목 기운** · 설명\n- 화 기운 · 설명")).toBe("- 목 기운 · 설명\n- 화 기운 · 설명");
  });
  it("소제목 하나에는 세 군데까지만 남기고 글자는 그대로다", () => {
    const paras = ["하나 **첫 번째 핵심 구절이야**.", "둘 **두 번째 핵심 구절이야**.", "셋 **세 번째 핵심 구절이야**.", "넷 **네 번째 핵심 구절이야**."];
    const out = tidyBold(paras.join("\n\n"));
    expect(out.match(/\*\*/g)?.length).toBe(6);
    expect(out.replace(/\*\*/g, "")).toBe(paras.join("\n\n").replace(/\*\*/g, ""));
  });
});
