import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ANSWER_CYCLES, FRAME_MS, FRAME_TARGET_POSES, POSE_CHARACTERS, POSE_FRAMES, frameOrder, framesFor, isPhasePose, missingFrames, missingStills } from "../poses";
import { MOTION_OFF_KEY, motionAllowed, readMotionOff, writeMotionOff } from "@/lib/poseMotionPref";

const read = (p: string) => readFileSync(p, "utf8");
const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

// 실제로 등록된 프레임은 따로 확인하고(아래), 각 시험은 빈 상태에서 시작해요
const REAL_DORI = POSE_FRAMES.dori;
beforeEach(() => {
  delete POSE_FRAMES.dori;
});
afterEach(() => {
  POSE_FRAMES.dori = REAL_DORI;
});

describe("실제 등록된 프레임", () => {
  it("도리 기쁨·응원 4장이 등록돼 있고 파일이 640×640 으로 있어요", () => {
    expect(REAL_DORI).toEqual({ cheer: 4 });
    for (let n = 1; n <= 4; n++) {
      const b = readFileSync(`public/images/counselors/mood/dori-cheer-${n}.webp`);
      expect(b.length).toBeGreaterThan(5000);
      expect(b.readUInt16LE(26) & 0x3fff).toBe(640);
      expect(b.readUInt16LE(28) & 0x3fff).toBe(640);
    }
  });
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
  it("아직 없는 프레임 목록(아스트로용)은 상담가마다 자세 9종이에요", () => {
    expect(FRAME_TARGET_POSES).toHaveLength(9);
    expect(missingFrames("dori")).toHaveLength(9);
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

/** webp 의 가로·세로(VP8 / VP8L / VP8X). 그림 규격 점검용 */
function webpSize(file: string): { w: number; h: number } | null {
  const b = readFileSync(file);
  if (b.length < 30 || b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WEBP") return null;
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === "VP8L") {
    const v = b.readUInt32LE(21);
    return { w: 1 + (v & 0x3fff), h: 1 + ((v >> 14) & 0x3fff) };
  }
  if (kind === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  return null;
}

describe("프레임 그림 규격 점검(그림이 들어오면 자동으로 검사돼요)", () => {
  it("웹피 크기 읽기가 동작해요(기존 표정 그림 640×640)", () => {
    expect(webpSize("public/images/counselors/mood/dori-cheer.webp")).toEqual({ w: 640, h: 640 });
  });
  it("POSE_FRAMES 에 적은 프레임은 모두 있고, 정지 자세와 같은 크기(정사각형)이며 서로 크기가 같아요", () => {
    for (const [name, poses] of Object.entries(POSE_FRAMES)) {
      for (const [pose, count] of Object.entries(poses)) {
        const sizes = Array.from({ length: count as number }, (_, i) => webpSize(`public/images/counselors/mood/${name}-${pose}-${i + 1}.webp`));
        for (const s of sizes) expect(s, `${name}-${pose}`).not.toBeNull();
        expect(new Set(sizes.map((s) => `${s!.w}x${s!.h}`)).size, `${name}-${pose} 프레임 크기가 모두 같아야 해요`).toBe(1);
        expect(sizes[0]!.w, `${name}-${pose} 정사각형`).toBe(sizes[0]!.h);
      }
    }
  });
  it("프레임 그림은 정지 그림과 같은 자리·크기 클래스로 그려져요(튀지 않게)", () => {
    const app = read("src/components/chat/ChatApp.tsx");
    const frameLine = app.split("\n").find((l) => l.includes('data-testid="scene-frame"')) ?? "";
    expect(frameLine).toContain("${fg} ");
    expect(app).toContain('data-testid="scene-img" className={fg}');
  });
});

describe("전 캐릭터 적용(도리·룡이·보름이·몽실이·호야)", () => {
  it("5명 모두 같은 시스템과 같은 파일 이름 규칙을 써요", () => {
    expect(POSE_CHARACTERS.map((c) => c.key)).toEqual(["dori", "dragon", "rabbit", "panda", "fox"]);
    expect(POSE_CHARACTERS.map((c) => c.name)).toEqual(["도리", "룡이", "보름이", "몽실이", "호야"]);
    for (const c of POSE_CHARACTERS) {
      expect(missingFrames(c.key)).toHaveLength(9);
      expect(framesFor(`/images/counselors/${c.key}.webp`, "cheer")).toBeNull(); // 그림이 들어오기 전에는 정지 그림
    }
  });
  it("각 캐릭터의 기본 장면 그림이 실제로 있고 상담가 이름과 연결돼요", () => {
    for (const c of POSE_CHARACTERS) expect(readFileSync(`public/images/counselors/${c.key}.webp`).length).toBeGreaterThan(1000);
    const rooms = read("src/lib/chatRooms.ts");
    for (const key of ["dori", "dragon", "rabbit", "panda", "fox"]) expect(rooms).toContain(`scene("${key}")`);
  });
  it("캐릭터 특징이 정정된 실제 자산 기준이에요", () => {
    const by = Object.fromEntries(POSE_CHARACTERS.map((c) => [c.key, c.note]));
    expect(by.dragon).toContain("흰 구름 목도리");
    expect(by.rabbit).toContain("꽃 머리띠");
    expect(by.panda).toContain("빨간 리본");
    expect(by.fox).toContain("나뭇잎");
    for (const n of Object.values(by)) expect(n).toContain("안경");
  });
  it("아직 없는 정지 그림(새 자세)은 캐릭터마다 같은 목록이에요", () => {
    const sets = POSE_CHARACTERS.map((c) => missingStills(c.key).join(","));
    expect(new Set(sets).size).toBe(1);
  });
});
