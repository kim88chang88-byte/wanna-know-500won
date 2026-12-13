import { describe, expect, it } from "vitest";
import { loadingVideoFor, loadingVideoSrc } from "../loadingVideos";

describe("로딩 영상 고르기", () => {
  it("성공운은 룡이, 건강운은 호야, 연애·결혼운은 몽실이, 궁합은 수달·토끼, 재물운은 보름이 영상, 그 밖의 운세는 기본(신년운) 영상이에요", () => {
    expect(loadingVideoFor("성공운")).toBe("success");
    expect(loadingVideoFor("건강운")).toBe("health");
    expect(loadingVideoFor("연애·결혼운")).toBe("love");
    expect(loadingVideoFor("둘의 궁합")).toBe("compat");
    expect(loadingVideoFor("재물운")).toBe("wealth");
    expect(loadingVideoFor("2027 신년운")).toBe("newyear");
  });
  it("영상 파일 주소를 이름으로 만들어요", () => {
    expect(loadingVideoSrc("newyear").mp4).toBe("/videos/newyear-loading.mp4");
    expect(loadingVideoSrc("success").poster).toBe("/videos/success-loading-poster.webp");
  });
});
