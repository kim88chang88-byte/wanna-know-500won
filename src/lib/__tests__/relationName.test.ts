import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { callName, fixWrongVocative, possessiveName, subjName, fixPossessive } from "@/lib/ai/nameRepair";
import { possessive, vocative, withName } from "@/lib/callName";
import { fixNameSubject } from "@/lib/ai/detailPolish";
import { isRelationLabel, scrubBannedPhrases } from "@/lib/relationWords";
import { openingBubble, prefaceBubble } from "@/components/premium/PremiumBook";

const MOM = "엄마" + "야";

describe("관계 말과 이름을 나눠요", () => {
  it("관계 호칭을 알아봐요", () => {
    for (const w of ["엄마", "아빠", "친구", "형님 아들", "친한 형님 아들", "직장 동료", "딸", "남편", "지수 엄마", "그 사람"]) expect(isRelationLabel(w), w).toBe(true);
    for (const w of ["지수", "은혁", "장은혁", "도윤", "Amy", "", null]) expect(isRelationLabel(w as string), String(w)).toBe(false);
  });
  it("관계 말에는 아·야(호명)를 붙이지 않아요", () => {
    for (const w of ["엄마", "아빠", "친구", "딸", "형님 아들"]) {
      expect(callName(w), w).toBe("");
      expect(vocative(w), w).toBe("");
    }
    expect(callName("재홍")).toBe("재홍아");
    expect(vocative("지수")).toBe("지수야");
  });
  it("관계 말은 3인칭 조사로만 써요 (딸이의 같은 말이 없어요)", () => {
    expect(possessiveName("엄마")).toBe("엄마의");
    expect(possessiveName("딸")).toBe("딸의");
    expect(possessive("형님 아들")).toBe("형님 아들의");
    expect(subjName("딸")).toBe("딸은");
    expect(subjName("엄마")).toBe("엄마는");
    expect(withName("딸")).toBe("딸과");
    expect(possessiveName("재홍")).toBe("재홍이의");
    expect(fixPossessive("딸의 사주", "딸")).toBe("딸의 사주");
  });
  it("관계 말을 '너는'으로 바꾸지 않아요", () => {
    expect(fixNameSubject("엄마는 올해 좋아", "엄마")).toBe("엄마는 올해 좋아");
    expect(fixNameSubject("재홍은 올해 좋아 ", "재홍")).toContain("너는");
  });
  it("AI 가 관계 말로 호명하면 지워요", () => {
    const out = fixWrongVocative("아빠야, 올해는 건강이 먼저야", "아빠");
    expect(out).not.toMatch(/^아빠야/);
    expect(scrubBannedPhrases(`${MOM}, 올해는 좋아`)).toBe("올해는 좋아");
    expect(scrubBannedPhrases(`${MOM}! 놀랐지`)).toBe("놀랐지");
    expect(scrubBannedPhrases(`이건 ${MOM} 좋은 흐름이야`)).not.toContain(MOM);
    expect(scrubBannedPhrases("오늘은 엄마와 통화해 봐")).toBe("오늘은 엄마와 통화해 봐");
  });
  it("프리미엄 인사에도 관계 말 호명이 없어요", () => {
    expect(prefaceBubble("엄마")).not.toContain("엄마");
    expect(openingBubble("엄마").startsWith("엄마")).toBe(false);
    expect(prefaceBubble("재홍")).toContain("재홍아");
  });
});

describe("금지 표현은 소스 어디에도 없어요", () => {
  function walk(dir: string, out: string[] = []): string[] {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (f === "node_modules" || f === "__tests__" || f === ".next") continue;
      if (statSync(p).isDirectory()) walk(p, out);
      else if (/\.(ts|tsx|md|json|sql)$/.test(f)) out.push(p);
    }
    return out;
  }
  it("src·docs 본문에 없어요", () => {
    const hits = [...walk("src"), ...walk("docs"), ...walk("public")].filter((p) => readFileSync(p, "utf8").includes(MOM));
    expect(hits).toEqual([]);
  });
});
