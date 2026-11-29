import { describe, expect, it } from "vitest";
import { fixPossessive, fixWrongVocative, ownSaju, repairName, scrubDeep, scrubExampleName } from "../nameRepair";

describe("이름 오타 바로잡기", () => {
  it("한 글자만 다른 이름을 되돌려요", () => {
    expect(repairName("장능혁님은 든든해요. 장혜혁님, 상은혁님도요.", "장은혁")).toBe("장은혁님은 든든해요. 장은혁님, 장은혁님도요.");
  });
  it("성+이름 자리표시를 되돌려요", () => {
    expect(repairName("장이름님은 차분해요.", "장은혁")).toBe("장은혁님은 차분해요.");
  });
  it("맞는 이름과 다른 단어는 그대로 둬요", () => {
    const s = "장은혁님은 선생님과 사장님을 만나요. 은혁님도 좋아요.";
    expect(repairName(s, "장은혁")).toBe(s);
  });
  it("세 글자 한글 이름이 아니면 손대지 않아요", () => {
    expect(repairName("장이름님", "Chang88")).toBe("장이름님");
    expect(repairName("장이름님", null)).toBe("장이름님");
    expect(repairName("김수님", "김수")).toBe("김수님");
  });
  it("두 글자 이상 다른 세 글자 말은 그대로", () => {
    expect(repairName("사람들님", "장은혁")).toBe("사람들님");
  });
});

describe("scrubExampleName", () => {
  it("남의 글에 새어 든 예시 이름을 지워요", () => {
    expect(scrubExampleName("은혁아, 오늘은 쉬어 봐.", "하나")).toBe("오늘은 쉬어 봐.");
    expect(scrubExampleName("은혁이는 불 기운이 강해.", null)).toBe("너는 불 기운이 강해.");
    expect(scrubExampleName("은혁이의 올해", "")).toBe("너의 올해");
  });
  it("실제 이름이나 고민 글에 은혁이 있으면 그대로 둬요", () => {
    expect(scrubExampleName("은혁아, 안녕", "은혁")).toBe("은혁아, 안녕");
    expect(scrubExampleName("은혁이랑 헤어졌구나", "하나", "은혁이랑 헤어졌어")).toBe("은혁이랑 헤어졌구나");
  });
  it("객체 안의 글도 고쳐요", () => {
    expect(scrubDeep({ a: ["은혁아, 응"], b: 3 }, "하나")).toEqual({ a: ["응"], b: 3 });
  });
});

describe("이름 뒤 소유격", () => {
  it("받침 있는 이름은 \"이의\"로 고쳐요", () => {
    expect(fixPossessive("재홍의 사주에서 가장 두드러진 십성인 관성", "재홍")).toBe("재홍이의 사주에서 가장 두드러진 십성인 관성");
    expect(fixPossessive("은혁의 사주는 단단해.", "장은혁")).toBe("은혁이의 사주는 단단해.");
  });
  it("받침 없는 이름·이미 맞는 말·다른 단어는 그대로 둬요", () => {
    expect(fixPossessive("지수의 사주", "지수")).toBe("지수의 사주");
    expect(fixPossessive("재홍이의 사주", "재홍")).toBe("재홍이의 사주");
    expect(fixPossessive("재홍의미는 없어", "재홍")).toBe("재홍의미는 없어");
    expect(fixPossessive("재홍의 사주", null)).toBe("재홍의 사주");
  });
});

describe("지어낸 호명 바로잡기", () => {
  it("이름을 알면 맞는 호명으로 바꿔요", () => {
    expect(fixWrongVocative("😟\n창민아, 마케팅이 힘들었겠어.", "나재홍")).toBe("😟\n재홍아, 마케팅이 힘들었겠어.");
    expect(fixWrongVocative("창민아, 힘들었지.", "재홍")).toBe("재홍아, 힘들었지.");
  });
  it("이름을 모르면 호명만 지워요", () => {
    expect(fixWrongVocative("😟 창민아, 힘들었겠어.", null)).toBe("😟 힘들었겠어.");
  });
  it("맞는 이름·사용자가 쓴 이름·평범한 말은 건드리지 않아요", () => {
    expect(fixWrongVocative("재홍아, 힘들었지.", "나재홍")).toBe("재홍아, 힘들었지.");
    expect(fixWrongVocative("창민아, 힘들었지.", "재홍", ["내 친구 창민이가 걱정돼"])).toBe("창민아, 힘들었지.");
    expect(fixWrongVocative("괜찮아, 천천히 해도 돼.", null)).toBe("괜찮아, 천천히 해도 돼.");
    expect(fixWrongVocative("이거야, 네 사주의 핵심.", "재홍")).toBe("이거야, 네 사주의 핵심.");
  });
});

describe("사주 주인 붙이기", () => {
  it("주인이 빠진 말에 너의를 붙여요", () => {
    expect(ownSaju("사주를 보면 쇠 기운이 두 글자 있어.", "너의")).toBe("너의 사주를 보면 쇠 기운이 두 글자 있어.");
    expect(ownSaju("마음이 급해. 사주로 보면 일지가 부딪혀.", "너의")).toBe("마음이 급해. 너의 사주로 보면 일지가 부딪혀.");
    expect(ownSaju("사주상 물이 많아.", "너의")).toBe("너의 사주상 물이 많아.");
  });
  it("다른 사람 풀이는 그 사람 이름으로 붙여요", () => {
    expect(ownSaju("사주를 보면 불이 강해.", "재홍이의")).toBe("재홍이의 사주를 보면 불이 강해.");
  });
  it("이미 주인이 있거나 일반 설명이거나 주인이 없으면 그대로 둬요", () => {
    for (const t of ["네 사주를 보면 좋아.", "내 사주를 보면 좋아.", "너의 사주를 보면 좋아.", "재홍이의 사주를 보면 좋아.", "이 사주를 보면 좋아.", "사주에서 쇠 기운은 반듯함을 뜻해.", "그 사람 사주를 보면 좋아."]) expect(ownSaju(t, "너의")).toBe(t);
    expect(ownSaju("사주를 보면 좋아.", null)).toBe("사주를 보면 좋아.");
  });
});
