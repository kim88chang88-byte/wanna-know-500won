import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AI_MOODS, MOODS } from "../moods";
import { POSE_AVAILABLE, REQUIRED_POSES, isFarewell, isNight, missingPoses, pickPose, poseScene, type PoseInput } from "../poses";

const base: PoseInput = { typing: false, busy: false, answer: null, serious: false, fresh: false, lastUser: null, hour: 14 };
const pick = (o: Partial<PoseInput>) => pickPose({ ...base, ...o });

describe("자세 고르기", () => {
  it("입력 중=듣는 중, 답 기다리는 중=생각 중", () => {
    expect(pick({ typing: true })).toBe("listen");
    expect(pick({ busy: true })).toBe("think");
    expect(pick({ busy: true, typing: true })).toBe("think");
  });
  it("답의 감정에 따라: 기쁨·응원·위로·설명·놀람", () => {
    for (const mood of ["laugh", "cheer", "sad", "explain", "surprise"]) expect(pick({ answer: { mood } })).toBe(mood);
  });
  it("표정이 없는 답: 낮에는 평소, 밤에는 졸림", () => {
    expect(pick({ answer: {} })).toBeNull();
    expect(pick({ answer: {}, hour: 23 })).toBe("sleepy");
    expect(pick({ answer: {}, hour: 2 })).toBe("sleepy");
    expect(isNight(5)).toBe(false);
    expect(isNight(22)).toBe(false);
  });
  it("첫 만남은 기본 인사, 작별 인사에는 배웅", () => {
    expect(pick({ fresh: true })).toBe("greet");
    expect(pick({ answer: { mood: "laugh" }, lastUser: "고마워 이만 갈게" })).toBe("bye");
    expect(isFarewell("안녕히 계세요")).toBe(true);
    expect(isFarewell("내일 또 봐")).toBe(true);
    expect(isFarewell("오늘 운세 어때?")).toBe(false);
    expect(isFarewell("안녕")).toBe(false);
  });
  it("심각한 고민에서는 차분한 자세만", () => {
    const s = { serious: true };
    expect(pick({ ...s, answer: { mood: "laugh" } })).toBeNull();
    expect(pick({ ...s, answer: { mood: "surprise" } })).toBeNull();
    expect(pick({ ...s, answer: {}, hour: 1 })).toBeNull();
    expect(pick({ ...s, answer: { mood: "sad" } })).toBe("sad");
    expect(pick({ ...s, typing: true })).toBe("listen");
    expect(pick({ ...s, busy: true })).toBe("think");
    expect(pick({ ...s, fresh: true })).toBeNull();
    expect(pick({ answer: { mood: "laugh", quiet: true } })).toBeNull();
    expect(pick({ answer: { mood: "laugh", error: true } })).toBeNull();
  });
});

describe("자세 그림", () => {
  it("그림이 있는 자세만 바뀌고, 없는 자세는 평소 그림이에요", () => {
    expect(poseScene("/images/counselors/dori.webp", "think")).toBe("/images/counselors/mood/dori-think.webp");
    expect(poseScene("/images/counselors/dori.webp", "sleepy")).toBe("/images/counselors/dori.webp");
    expect(poseScene("/images/counselors/dori.webp", "listen")).toBe("/images/counselors/dori.webp");
    expect(poseScene("/images/counselors/dori.webp", null)).toBe("/images/counselors/dori.webp");
  });
  it("목록에 적힌 그림 파일이 모두 실제로 있어요", () => {
    for (const [name, list] of Object.entries(POSE_AVAILABLE)) for (const p of list) expect(existsSync(`public/images/counselors/mood/${name}-${p}.webp`), `${name}-${p}`).toBe(true);
  });
  it("아직 없는 자세 목록을 상담가별로 알려 줘요(아스트로 제작 요청용)", () => {
    expect(REQUIRED_POSES).toEqual(["greet", "listen", "surprise", "sleepy", "bye"]);
    expect(missingPoses("dori")).toEqual(REQUIRED_POSES);
    expect(missingPoses("nobody")).toEqual(REQUIRED_POSES);
  });
  it("그림이 없는 표정은 AI 선택지에 넣지 않아요(그림이 들어오면 자동으로 들어가요)", () => {
    expect(MOODS.map((m) => m.id)).toContain("surprise");
    expect(AI_MOODS.map((m) => m.id)).not.toContain("surprise");
    expect(AI_MOODS.length).toBe(6);
  });
  it("전환은 기존 크로스페이드를 그대로 써요", () => {
    expect(readFileSync("src/components/chat/ChatApp.tsx", "utf8")).toContain("poseScene(character.scene, pose)");
    expect(readFileSync("src/components/chat/ChatApp.tsx", "utf8")).toContain("animate-[moodIn_.9s_ease-in-out_both]");
  });
});
