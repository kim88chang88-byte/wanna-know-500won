import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { ANSWER_CYCLES, FRAME_MS, POSE_FRAMES, frameOrder, framesFor, isPhasePose, missingFrames } from "../poses";
import { MOTION_OFF_KEY, motionAllowed, readMotionOff, writeMotionOff } from "@/lib/poseMotionPref";

const read = (p: string) => readFileSync(p, "utf8");
const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

afterEach(() => {
  delete POSE_FRAMES.dori;
});

describe("미세 애니메이션 프레임", () => {
  it("4장은 1→2→3→4→3→2, 3장은 1→2→3→2 로 돌아요", () => {
    expect(frameOrder(4)).toEqual([1, 2, 3, 4, 3, 2]);
    expect(frameOrder(3)).toEqual([1, 2, 3, 2]);
    expect(frameOrder(0)).toEqual([]);
    expect(FRAME_MS).toBe(200);
    expect(ANSWER_CYCLES).toBeGreaterThan(0);
  });
  it("프레임 그림이 없으면 null(정지 그림 그대로)", () => {
    expect(framesFor("/images/counselors/dori.webp", "cheer")).toBeNull();
    expect(framesFor("/images/counselors/dori.webp", null)).toBeNull();
  });
  it("프레임 장수를 적으면 파일 경로 순서가 나와요", () => {
    POSE_FRAMES.dori = { cheer: 4, listen: 3 };
    expect(framesFor("/images/counselors/dori.webp", "cheer")).toEqual([1, 2, 3, 4, 3, 2].map((n) => `/images/counselors/mood/dori-cheer-${n}.webp`));
    expect(framesFor("/images/counselors/dori.webp", "listen")?.length).toBe(4);
    expect(framesFor("/images/counselors/fox.webp", "cheer")).toBeNull();
  });
  it("듣는 중·생각 중은 단계 자세, 나머지는 답 자세", () => {
    expect(isPhasePose("listen") && isPhasePose("think")).toBe(true);
    expect(isPhasePose("cheer") || isPhasePose("sleepy") || isPhasePose(null)).toBe(false);
  });
  it("아직 없는 프레임 목록(아스트로용)은 상담가마다 자세 10종이에요", () => {
    expect(missingFrames("dori")).toHaveLength(10);
    POSE_FRAMES.dori = { cheer: 4 };
    expect(missingFrames("dori")).not.toContain("cheer");
  });
});

describe("움직임 끄기", () => {
  it("직접 고른 선택이 먼저이고, 없으면 기기의 동작 줄이기를 따라요", () => {
    expect(motionAllowed(null, false)).toBe(true);
    expect(motionAllowed(null, true)).toBe(false);
    expect(motionAllowed(false, true)).toBe(true);
    expect(motionAllowed(true, false)).toBe(false);
  });
  it("저장하고 읽어요", () => {
    const st = mem();
    expect(readMotionOff(st)).toBeNull();
    writeMotionOff(st, true);
    expect(st.getItem(MOTION_OFF_KEY)).toBe("1");
    expect(readMotionOff(st)).toBe(true);
    writeMotionOff(st, false);
    expect(readMotionOff(st)).toBe(false);
    expect(readMotionOff(null)).toBeNull();
  });
  it("화면 연결: 프레임은 끝나면 기본 자세로, 메뉴에 끄기 항목이 있어요", () => {
    const app = read("src/components/chat/ChatApp.tsx");
    expect(app).toContain('data-testid="motion-toggle"');
    expect(app).toContain("const settledToBase = frames !== null && !phasePose && (anim.done || !freshAnswer);");
    expect(app).toContain("frame={freshAnswer ? anim.frame : null}");
    expect(app).toContain('data-testid="scene-frame"');
  });
});
