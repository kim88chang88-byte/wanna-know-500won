import { describe, expect, it } from "vitest";
import { cleanMood, fitMood, moodScene } from "../moods";

describe("moods", () => {
  it("모르는 값은 평소 표정", () => {
    expect(cleanMood("none")).toBeNull();
    expect(cleanMood("base")).toBeNull();
    expect(cleanMood("laugh")).toBe("laugh");
  });
  it("위기 답에서는 웃거나 정색하지 않아요", () => {
    expect(fitMood("laugh", true)).toBeNull();
    expect(fitMood("stern", true)).toBeNull();
    expect(fitMood("sad", true)).toBe("sad");
    expect(fitMood("cheer", false)).toBe("cheer");
  });
  it("그림 경로", () => {
    expect(moodScene("/images/counselors/fox.webp", "sad")).toBe("/images/counselors/mood/fox-sad.webp");
    expect(moodScene("/images/counselors/dori.webp", "sad")).toBe("/images/counselors/mood/dori-sad.webp");
    expect(moodScene("/images/counselors/dori.webp", "none")).toBe("/images/counselors/dori.webp");
    expect(moodScene("/images/counselors/fox.webp", null)).toBe("/images/counselors/fox.webp");
  });
});
