import { describe, expect, it } from "vitest";
import { roomCharacter } from "@/lib/chatRooms";
import type { ChatCtx } from "@/lib/chatContext";

const reading = (topic: string): ChatCtx => ({ kind: "reading", summary: `주제: ${topic}\n한 줄 결론: 테스트` });

describe("roomCharacter", () => {
  it("주제마다 동물 친구 이름이 달라요", () => {
    expect(roomCharacter(reading("연애운")).name).toBe("몽실이");
    expect(roomCharacter(reading("재물운")).name).toBe("보름이");
    expect(roomCharacter(reading("건강운")).name).toBe("호야");
    expect(roomCharacter(reading("성공운")).name).toBe("룡이");
  });
  it("오늘의 한마디·궁합·신년운은 도리예요", () => {
    expect(roomCharacter({ kind: "daily", summary: "" }).name).toBe("도리");
    expect(roomCharacter({ kind: "reading", summary: "", topic: "study" }).name).toBe("도리");
  });
  it("궁합 방은 도리와 토끼 그림, 이름은 도리&보름이예요", () => {
    const c = roomCharacter({ kind: "compat", summary: "" });
    expect(c.name).toBe("도리&보름이");
    expect(c.img).toContain("friend-pair-rabbit");
  });
  it("성공·재물운은 룡이예요 (재물운 낱말이 들어 있어도)", () => {
    expect(roomCharacter(reading("성공·재물운")).name).toBe("룡이");
  });
  it("도리가 아니면 말결 힌트가 있고, 이름은 받침이 없어요", () => {
    for (const t of ["연애운", "재물운", "건강운", "성공운"]) {
      const c = roomCharacter(reading(t));
      expect(c.voice).not.toBe("");
      expect((c.name.charCodeAt(c.name.length - 1) - 0xac00) % 28).toBe(0);
    }
  });
});

describe("프리미엄·오늘의 한마디 방", () => {
  it("프리미엄 방은 프리미엄 도리와 각성한 그림을 써요", async () => {
    const { roomLook } = await import("@/lib/chatRooms");
    const ctx: ChatCtx = { kind: "reading", summary: "주제: 오늘의 운", premium: true };
    expect(roomCharacter(ctx).name).toBe("프리미엄 도리");
    expect(roomCharacter(ctx).img).toContain("friend-dori-awakened");
    expect(roomCharacter(ctx).voice).not.toBe(""); // AI 답변도 "프리미엄 도리"로 말해요
    expect(roomLook(ctx).title).toBe("프리미엄 사주 분석");
  });
  it("오늘의 한마디는 새 도리 그림이에요", () => {
    expect(roomCharacter({ kind: "daily", summary: "" }).img).toContain("friend-dori.webp");
  });
});
