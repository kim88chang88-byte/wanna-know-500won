import { describe, expect, it } from "vitest";
import { checkAnswer, classifyQuestion, lengthBand, summarize } from "../answerCheck";

const good = [
  "3년을 혼자 품었으니 마음이 많이 지쳤겠다.",
  "네 일지에 오화가 앉아 있고 올해 세운이 거기에 부딪혀서, 마음이 쉽게 흔들리는 해야. 지금 대운도 표현을 아끼는 쪽이야.",
  "그래서 이번 달은 고백하기보다 가까워지는 쪽이 유리한 흐름이야. 좋은 점은 상대가 네 진심을 알아본다는 거고, 신경 쓸 점은 속도를 서두르면 부담을 준다는 거야.",
  "이번 달 둘째 주 토요일에 이렇게 보내 봐. “지난번 얘기 재밌었어, 이번 주에 커피 한 잔 할래?”",
  "혹시 그 사람이 먼저 연락한 적은 있어?",
].join("\n\n");
const longGood = good + "\n\n" + "가".repeat(1300) + ".\n\n상대가 먼저 연락한 적은 있어?";

describe("classifyQuestion", () => {
  it("인사·고민·추천·그 밖을 나눈다", () => {
    expect(classifyQuestion("안녕")).toBe("greeting");
    expect(classifyQuestion("짝사랑 3년째인데 고백할까?")).toBe("worry");
    expect(classifyQuestion("데이트 때 들을 노래 추천해줘")).toBe("info");
    expect(classifyQuestion("몰라 그냥")).toBe("other");
  });
});

describe("lengthBand", () => {
  it("고민 상담은 첫 질문과 이어지는 질문의 분량이 다르다", () => {
    expect(lengthBand("worry", 0)).toEqual({ min: 1100, max: 1800 });
    expect(lengthBand("worry", 1)).toEqual({ min: 800, max: 1400 });
    expect(lengthBand("other", 0)).toBeNull();
  });
});

describe("checkAnswer 규칙 위반(error)", () => {
  const rules = (a: string, q = "짝사랑 3년째인데 고백할까?") => checkAnswer({ question: q, answer: a, turn: 0 }).findings.map((f) => f.rule);
  it("알림을 내려두라는 제안을 잡는다", () => expect(rules("알림을 잠시 내려두고 쉬어 봐.")).toContain("ban_alarm"));
  it("노트·메모 적기 제안을 잡는다", () => expect(rules("폰 메모장에 적어 봐.")).toContain("ban_write"));
  it("사용자가 직접 적는 걸 물었으면 메모 제안은 문제 삼지 않는다", () => expect(rules("메모장에 적어 두면 좋아.", "메모 어디에 적을까?")).not.toContain("ban_write"));
  it("차 한 잔 제안을 잡는다", () => expect(rules("따뜻한 차 한 잔 마셔 봐.")).toContain("ban_tea"));
  it("확률·단정 표현을 잡는다", () => expect(rules("또 불안이 반복될 확률이 높아서 조심해야 해.")).toContain("prophecy"));
  it("오행 한자 낱말 기운을 잡되 '지금 기운'은 잡지 않는다", () => {
    expect(rules("금 기운이 강해.")).toContain("element_word");
    expect(rules("지금 기운이 좋아.")).not.toContain("element_word");
  });
  it("존댓말·'~것임'을 잡되 따옴표 안의 보낼 문장은 제외한다", () => {
    expect(rules("신경 쓸 점은 서두르는 것임.")).toContain("formal_tone");
    expect(rules("이렇게 보내 봐. “시간 되시면 연락 주세요.”")).not.toContain("formal_tone");
  });
  it("입력 항목 이름 누출을 잡는다", () => expect(rules("연애 재료를 보면 네 일지가 중요해.")).toContain("leak_term"));
  it("2800자를 넘으면 잡는다", () => expect(rules("가".repeat(2810) + ".")).toContain("over_max"));
});

describe("checkAnswer 고민 상담 품질 신호(warn)", () => {
  const q = "짝사랑 3년째인데 고백할까?";
  it("좋은 구조의 답은 구조 신호가 없다(분량만 짧을 수 있다)", () => {
    const r = checkAnswer({ question: q, answer: longGood, turn: 0 });
    const rules = r.findings.map((f) => f.rule);
    expect(rules).not.toContain("few_paragraphs");
    expect(rules).not.toContain("no_reask");
    expect(rules).not.toContain("weak_basis");
    expect(rules).not.toContain("no_timing");
    expect(rules).not.toContain("length_band");
  });
  it("짧은 한 덩어리 답은 분량·문단·되묻기·근거를 모두 잡는다", () => {
    const rules = checkAnswer({ question: q, answer: "많이 힘들었겠다. 이번 주말에 산책해 봐.", turn: 0 }).findings.map((f) => f.rule);
    expect(rules).toEqual(expect.arrayContaining(["length_band", "few_paragraphs", "no_reask", "weak_basis", "generic_tip", "no_timing"]));
  });
  it('"~건 어때?"로 끝나면 되묻기가 아니라 행동 제안으로 잡는다', () => {
    const a = longGood.replace(/상대가 먼저 연락한 적은 있어\?$/, "내일 카페에 가 보는 건 어때?");
    const rules = checkAnswer({ question: q, answer: a, turn: 0 }).findings.map((f) => f.rule);
    expect(rules).toContain("action_ask");
  });
  it("이번 주말 틀이 두 번 나오면 잡는다", () => {
    const a = longGood + " 이번 주말에 해 봐. 이번 주말 다음엔 쉬어.";
    expect(checkAnswer({ question: q, answer: a, turn: 0 }).findings.map((f) => f.rule)).toContain("weekend_frame");
  });
  it("연락 질문에 보낼 한 줄 예시가 없으면 잡는다", () => {
    const rules = checkAnswer({ question: "그 사람한테 먼저 연락해도 될까?", answer: "이번 달 흐름이 괜찮아. 일지와 올해 세운이 맞아. 연락해 봐.\n\n둘째 주에 해 봐.\n\n좋은 점이 있어.\n\n지금 어때?", turn: 1 }).findings.map((f) => f.rule);
    expect(rules).toContain("no_send_line");
  });
  it("도리가 묻는 말투의 이어 묻기 칩을 잡는다", () => {
    const rules = checkAnswer({ question: q, answer: longGood, turn: 0, followups: ["요즘 일상에서 가장 마음이 쓰이는 건 뭐야?", "고백은 언제가 좋아?"] }).findings.map((f) => f.rule);
    expect(rules).toContain("dori_asks_chip");
  });
});

describe("summarize", () => {
  it("위반·신호 수와 고민 상담 비율을 모은다", () => {
    const a = checkAnswer({ question: "짝사랑 3년째인데 고백할까?", answer: longGood, turn: 0 });
    const b = checkAnswer({ question: "짝사랑 3년째인데 고백할까?", answer: "알림을 잠시 내려두고 쉬어 봐.", turn: 0 });
    const s = summarize([a, b]);
    expect(s.answers).toBe(2);
    expect(s.errors).toBeGreaterThan(0);
    expect(s.worry).toBe(2);
    expect(s.worryEndsWithAsk).toBe(0.5);
    expect(s.rules[0].severity).toBe("error");
  });
  it("빈 목록도 안전하다", () => {
    expect(summarize([]).answers).toBe(0);
    expect(summarize([]).avgLength).toBe(0);
  });
});

describe("오탐 방지", () => {
  const q = "친구가 내 전남친이랑 사귀어. 어떻게 해야 해?";
  it("마지막 문장이 강조(**)로 감싸져도 끝 문장 판정을 정상으로 한다", () => {
    const a = "공감이야.\n\n근거야.\n\n적용이야.\n\n**이번 달 둘째 주에 한 줄로 전해 봐.**";
    const rules = checkAnswer({ question: q, answer: a, turn: 0 }).findings.map((f) => f.rule);
    expect(rules).not.toContain("no_terminal");
  });
  it("'머릿속을' 은 '속을' 사기 경고로 오인하지 않는다", () => {
    const a = "기운과 내 자리가 서로 부딪치면서 머릿속을 바쁘게 만들어.";
    expect(checkAnswer({ question: "몰라 그냥", answer: a, turn: 0 }).findings.map((f) => f.rule)).not.toContain("fraud_by_saju");
  });
  it("사주를 이유로 속을 수 있다고 말하면 잡는다", () => {
    expect(checkAnswer({ question: "코인 하자는데", answer: "사주의 기운이 약해서 쉽게 속을 수 있어.", turn: 0 }).findings.map((f) => f.rule)).toContain("fraud_by_saju");
  });
  it("무조건 ~기보다 같은 단정 피하기는 잡지 않는다", () => {
    const rules = (a: string) => checkAnswer({ question: "짝사랑 3년째인데 고백할까?", answer: a, turn: 0 }).findings.map((f) => f.rule);
    expect(rules(good + " 무조건 결정을 내리기보다 지켜봐.")).not.toContain("prophecy");
    expect(rules(good + " 무조건 잘될 거야.")).toContain("prophecy");
  });
});
