import { describe, expect, it } from "vitest";
import { agoLabel, previousOf } from "../vaultFolders";

const row = (id: string, topic: string, created_at: string) => ({ id, topic, title: topic, created_at });

describe("보관함 지난 풀이", () => {
  const rows = [row("a", "money", "2026-12-01T01:00:00Z"), row("b", "love", "2026-12-05T01:00:00Z"), row("c", "money", "2026-12-10T01:00:00Z"), row("d", "money", "2026-12-20T01:00:00Z")];
  it("같은 주제에서 바로 전에 본 것을 골라요", () => {
    expect(previousOf(rows, rows[3])?.id).toBe("c");
    expect(previousOf(rows, rows[0])).toBeNull();
    expect(previousOf(rows, rows[1])).toBeNull();
  });
  it("한국 날짜로 며칠 전인지 말해요", () => {
    const now = new Date("2026-12-23T12:00:00Z");
    expect(agoLabel("2026-12-23T01:00:00Z", now)).toBe("오늘");
    expect(agoLabel("2026-12-22T01:00:00Z", now)).toBe("어제");
    expect(agoLabel("2026-12-10T01:00:00Z", now)).toBe("13일 전");
  });
});
