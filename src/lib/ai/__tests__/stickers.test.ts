import { describe, it, expect } from "vitest";
import { cleanSticker, fitSticker, stickerAfter, stickerAllowed, topicOf, STICKER_IDS } from "../stickers";
import { CHAT_SCHEMA } from "../chat";
import { existsSync } from "node:fs";
import { join } from "node:path";

describe("도리 스티커", () => {
  it("아는 이름만 통과하고 none·모르는 값은 null", () => {
    expect(cleanSticker("pat")).toBe("pat");
    expect(cleanSticker("none")).toBeNull();
    expect(cleanSticker("zzz")).toBeNull();
    expect(cleanSticker(3)).toBeNull();
  });
  it("모든 스티커에 그림 파일이 있고 스키마에 들어가 있어요", () => {
    for (const id of STICKER_IDS) expect(existsSync(join(process.cwd(), "public/images/stickers", `${id}.webp`))).toBe(true);
    expect(CHAT_SCHEMA.properties.sticker.enum).toContain("nod");
    expect(CHAT_SCHEMA.required).toContain("sticker");
  });
  it("스티커는 말풍선 사이에 끼고, 말풍선이 하나면 그 뒤에 와요", () => {
    expect(stickerAfter("pat", 4)).toBe(0);
    expect(stickerAfter("money", 4)).toBe(1);
    expect(stickerAfter("nod", 4)).toBe(3);
    expect(stickerAfter("pat", 1)).toBe(0);
  });
});

describe("fitSticker", () => {
  it("답답하다는 말에 방전·자는 스티커가 나오면 토닥토닥으로 바꿔요", () => {
    expect(fitSticker("drained", "마케팅 너무 답답한데, 사업 접어야할까")).toBe("pat");
    expect(fitSticker("sleep", "속상하고 막막해")).toBe("pat");
  });
  it("지쳤다고 직접 말했을 때는 방전을 그대로 둬요", () => {
    expect(fitSticker("drained", "요즘 너무 지쳐서 아무것도 못 하겠어")).toBe("drained");
    expect(fitSticker("sleep", "밤마다 잠이 안 와")).toBe("sleep");
  });
  it("감정 말이 없으면 어긋난 스티커를 빼고, 다른 스티커는 건드리지 않아요", () => {
    expect(fitSticker("drained", "올해 재물운 알려줘")).toBeNull();
    expect(fitSticker("heart", "올해 재물운 알려줘")).toBe("heart");
    expect(fitSticker(null, "답답해")).toBeNull();
  });
});

describe("stickerAllowed", () => {
  it("앞 답에 스티커가 없으면 언제나 허용", () => {
    expect(stickerAllowed(false, "연애 어때?", "그럼 어떡해?")).toBe(true);
  });
  it("같은 주제 이어 묻기는 건너뜀", () => {
    expect(stickerAllowed(true, "남친이랑 헤어질까", "그럼 어떡해?")).toBe(false);
    expect(stickerAllowed(true, "남친이랑 헤어질까", "결혼은 언제쯤 해?")).toBe(false);
  });
  it("주제가 완전히 바뀌면 허용", () => {
    expect(stickerAllowed(true, "남친이랑 헤어질까", "이직 해도 될까?")).toBe(true);
  });
  it("주제를 못 알아보면 같은 주제로 봄", () => {
    expect(topicOf("그럼 어떡해?")).toBeNull();
    expect(stickerAllowed(true, "이직 고민이야", "올해 운은?")).toBe(false);
  });
});
