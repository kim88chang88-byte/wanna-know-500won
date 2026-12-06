import { describe, expect, it } from "vitest";
import { roomCharacter } from "@/lib/chatRooms";
import type { ChatCtx } from "@/lib/chatContext";

const reading = (topic: string): ChatCtx => ({ kind: "reading", summary: `주제: ${topic}\n한 줄 결론: 테스트` });

describe("roomCharacter", () => {
  it("주제마다 동물 친구 이름이 달라요", () => {
    expect(roomCharacter(reading("연애운")).name).toBe("몽글이");
    expect(roomCharacter(reading("재물운")).name).toBe("보름이");
    expect(roomCharacter(reading("건강운")).name).toBe("호야");
    expect(roomCharacter(reading("성공운")).name).toBe("룡이");
  });
  it("오늘의 한마디·궁합·신년운은 도리예요", () => {
    expect(roomCharacter({ kind: "daily", summary: "" }).name).toBe("도리");
    expect(roomCharacter({ kind: "compat", summary: "" }).name).toBe("도리");
    expect(roomCharacter({ kind: "reading", summary: "", topic: "study" }).name).toBe("도리");
  });
  it("도리가 아니면 말결 힌트가 있고, 이름은 받침이 없어요", () => {
    for (const t of ["연애운", "재물운", "건강운", "성공운"]) {
      const c = roomCharacter(reading(t));
      expect(c.voice).not.toBe("");
      expect((c.name.charCodeAt(c.name.length - 1) - 0xac00) % 28).toBe(0);
    }
  });
});
