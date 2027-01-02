import type { SajuResult } from "ssaju";
import { groupOf } from "../topic";
import type { BookChart, BookSection, BookTable, ElementView, WealthProfile } from "../types";
import { ELEMENT_HABIT } from "./dict";
import { hiddenGods, hiddenSummary, wealthElementOf, type PosKey } from "./insight";

/*
 * 재물운 장의 "돈 팔자 유형"과 "돈그릇". 모두 코드로만 계산해요(AI 호출 없음, 같은 입력이면 같은 결과).
 * - 유형: 들어오는 길 / 버는 힘 / 감당하는 힘 / 때, 네 축에서 한쪽씩 골라 4글자 코드와 이름을 붙여요.
 * - 돈그릇: 평생 재물 기운(대운별 지수의 평균)은 그릇의 크기, 지금 대운의 지수는 물이 찬 높이예요.
 * 재미로 읽는 성향 풀이이고, 특정 상품이나 종목을 권하거나 결과를 장담하지 않아요.
 */

const STABLE = ["정재", "정관", "정인", "식신", "비견"];
const WILD = ["편재", "편관", "편인", "상관", "겁재"];

/*
 * 돈 팔자 네 축 (사주의 전통 개념을 두 갈래로 나눈 것이라, 갈림선은 도유사주가 정한 기준이에요)
 *  들어오는 길: 정재 ≥ 편재 → B 개울(꾸준히) / 아니면 T 소나기(몰아서). 재성이 없으면 정 계열 vs 편 계열 십성 수로 봐요.
 *  버는 힘: 식상 ≥ 관성 → A 재능(식상생재) / 아니면 O 조직(관성·인성으로 버는 쪽)
 *  감당하는 힘: 신약이 아니면 G 큰 판 / 신약이면 C 알뜰
 *  때: 재물 그래프의 가장 높은 시기가 30세 이전에 시작하면 E 일찍 / 아니면 H 늦은 수확
 */
const AXES = [
  { a: { letter: "B", label: "꾸준히", word: "Brook", desc: "돈이 개울처럼 꾸준히 흘러드는 쪽" }, b: { letter: "T", label: "몰아서", word: "Torrent", desc: "돈이 소나기처럼 몰려드는 쪽" } },
  { a: { letter: "A", label: "재능", word: "Ability", desc: "재능과 아이디어가 돈이 되는 쪽" }, b: { letter: "O", label: "조직", word: "Organization", desc: "자리와 신뢰가 돈이 되는 쪽" } },
  { a: { letter: "G", label: "큰 판", word: "Grand", desc: "판을 크게 벌려도 버티는 쪽" }, b: { letter: "C", label: "알뜰", word: "Careful", desc: "알뜰하게 키울수록 탈이 없는 쪽" } },
  { a: { letter: "E", label: "일찍", word: "Early", desc: "재물 기운이 일찍 올라오는 쪽" }, b: { letter: "H", label: "늦은 수확", word: "Harvest", desc: "뒤로 갈수록 크게 올라오는 쪽" } },
] as const;

const NOUN: Record<string, string> = { BA: "솜씨 샘물 장인", BO: "든든한 샘터 주인", TA: "한 방 재주꾼", TO: "큰 물 승부사" };
const MOD: Record<string, string> = { GE: "일찍 판 키우는", GH: "후반에 크게 피는", CE: "빨리 자리 잡는", CH: "갈수록 단단해지는" };
const AXIS_TEXT: Record<string, string> = {
  B: "돈이 개울처럼 꾸준히 흘러드는 쪽이야. 정재처럼 정해진 수입에서 힘이 나.",
  T: "돈이 소나기처럼 몰려드는 쪽이야. 편재처럼 한 번에 크게 들어오는 기회에 강해.",
  A: "재능과 아이디어가 돈이 되는 쪽이야. 잘하는 것을 갈고닦을수록 수입으로 이어져(식상생재).",
  O: "조직과 자격, 신뢰가 돈이 되는 쪽이야. 자리를 잡고 인정받을수록 수입이 안정돼.",
  G: "내 힘이 재물 기운을 감당할 만큼 든든해서, 판을 크게 벌려도 버티는 쪽이야.",
  C: "재물 기운에 비해 내 힘이 가벼운 편이라, 알뜰하게 키울수록 탈이 없는 쪽이야.",
  E: "재물 기운이 비교적 이른 시기에 올라오는 쪽이야. 일찍 기회가 보이는 타입이야.",
  H: "재물 기운이 뒤로 갈수록 크게 올라오는 쪽이야. 늦게 피는 만큼 오래 가는 타입이야.",
};
const STYLE_TIP: Record<string, string> = {
  B: "꾸준히 들어오는 수입이니, 들어오는 날 바로 나눠 담는 자동 규칙을 만들면 힘이 커져.",
  T: "몰려올 때를 대비해, 평소에 ‘큰돈이 들어오면 이렇게 나눈다’는 순서를 미리 정해 둬.",
  A: "잘하는 것 하나를 기록과 결과물로 남겨 두면 그게 곧 돈이 되는 길이 돼.",
  O: "자격, 경력, 평판을 하나씩 쌓아 두는 게 가장 믿을 만한 투자야.",
  G: "판을 키울 땐 ‘잃어도 생활이 흔들리지 않는 한도’를 먼저 정한 뒤 그 안에서 키워 봐.",
  C: "크게 벌이기보다 작게 여러 번 시험해 보고, 잘 되는 것만 키워 가는 방식이 잘 맞아.",
  E: "이른 기회가 올 때 서두르기 쉬우니, 좋은 일이 보여도 하루 묵히고 숫자로 한 번 더 확인해 봐.",
  H: "지금 당장 빛이 안 나도 괜찮아. 때가 올 때까지 실력과 사람을 쌓아 두면 그때 크게 쓰여.",
};

const TIERS: Array<{ min: number; tier: string; note: string }> = [
  { min: 60, tier: "큰 무쇠솥", note: "평생 재물 기운이 넉넉하게 담기는 큰 그릇이야. 크게 담을 수 있는 만큼 판을 키울 때 힘이 나." },
  { min: 50, tier: "든든한 뚝배기", note: "꾸준히 데워지고 오래 식지 않는 든든한 그릇이야. 차근차근 채울수록 단단해져." },
  { min: 42, tier: "알찬 도자기 그릇", note: "크기보다 쓰임새가 돋보이는 야무진 그릇이야. 알맞게 채우고 알맞게 쓰는 힘이 강점이야." },
  { min: 0, tier: "작지만 단단한 옹기", note: "작은 그릇은 금방 차올라서 새는 곳만 막으면 오히려 든든해. 크기보다 알차게 채우는 습관이 더 크게 작용해." },
];

export function tierOf(size: number): { tier: string; note: string } {
  const t = TIERS.find((x) => size >= x.min) ?? TIERS[TIERS.length - 1];
  return { tier: t.tier, note: t.note };
}

function surfaceGods(r: SajuResult, hourUnknown: boolean): string[] {
  const out: string[] = [];
  for (const k of ["year", "month", "day", "hour"] as const) {
    if (k === "hour" && hourUnknown) continue;
    if (k !== "day") out.push(r.tenGods[k].stem ?? "");
    out.push(r.tenGods[k].branch ?? "");
  }
  return out.filter(Boolean);
}

/** 재물 그래프에서 "가장 힘을 받는 때"와 지금 위치를 한 줄로 */
export function peakLine(chart: BookChart | null): string {
  const pts = chart?.points.filter((p) => !p.locked) ?? [];
  const peak = pts.find((p) => p.peak === 1);
  if (!peak) return "";
  const cur = pts.find((p) => p.current);
  const span = (p: { age: number; endAge: number }) => `${p.age}~${p.endAge}세`;
  const head = `재물 기운이 가장 힘을 받는 때는 ${span(peak)}야.`;
  if (!cur) return head;
  if (cur === peak) return `${head} 지금이 바로 그 시기야.`;
  if (peak.age > cur.age) return `${head} 지금은 그 물이 차오르는 중이야.`;
  const next = pts.filter((p) => p.age > cur.age).sort((x, y) => y.value - x.value)[0];
  return next ? `${head} 다음으로 힘이 실리는 때는 ${span(next)}야.` : head;
}

export function buildWealthProfile(r: SajuResult, ctx: { elements: ElementView[]; gradeLabel: string; hourUnknown: boolean }, chart: BookChart | null): WealthProfile {
  const gods = surfaceGods(r, ctx.hourUnknown);
  const g = (name: string) => gods.filter((x) => groupOf(x) === name).length;
  const jeong = gods.filter((x) => x === "정재").length;
  const pyeon = gods.filter((x) => x === "편재").length;
  const stable = gods.filter((x) => STABLE.includes(x)).length;
  const wild = gods.filter((x) => WILD.includes(x)).length;
  const peakAge = chart?.points.find((p) => p.peak === 1)?.age;
  const picks: Array<"a" | "b"> = [
    jeong + pyeon > 0 ? (jeong >= pyeon ? "a" : "b") : stable >= wild ? "a" : "b",
    g("식상") >= g("관성") ? "a" : "b",
    ctx.gradeLabel === "신약" ? "b" : "a",
    peakAge === undefined || peakAge <= 30 ? "a" : "b",
  ];
  const code = AXES.map((ax, i) => ax[picks[i]].letter).join("");
  const noun = `${code[0]}${code[1]}`;
  const mod = `${code[2]}${code[3]}`;
  const pts = (chart?.points ?? []).filter((p) => p.endAge >= 20 && !p.locked);
  const size = pts.length ? Math.round(pts.reduce((a, p) => a + p.value, 0) / pts.length) : 50;
  const fill = chart?.points.find((p) => p.current)?.value ?? size;
  const { tier, note } = tierOf(size);
  return {
    name: `${MOD[mod]} ${NOUN[noun]}`,
    code,
    tagline: peakLine(chart) || "재물 기운이 힘을 받는 때를 그래프에서 확인해 봐.",
    axes: AXES.map((ax, i) => ({ a: ax.a, b: ax.b, pick: picks[i] })),
    bowl: { tier, size, fill, note },
    ...(wealthElementOf(r.dayStem) ? { element: { me: wealthElementOf(r.dayStem)!.me, wealth: wealthElementOf(r.dayStem)!.wealth } } : {}),
  };
}

function monthOf(label: string): number {
  return Number(/(\d+)월/.exec(label)?.[1] ?? NaN);
}
const season = (m: number) => (m >= 2 && m <= 4 ? "봄" : m >= 5 && m <= 7 ? "여름" : m >= 8 && m <= 10 ? "가을" : "겨울");

/** 재물운 장 앞뒤에 붙는 풀이 글 */
export function moneyIntroSections(r: SajuResult, w: WealthProfile, hourUnknown: boolean, chart: BookChart | null, elements: ElementView[] = []): BookSection[] {
  const axisLines = w.axes.map((ax) => `- **${ax[ax.pick].label}** · ${AXIS_TEXT[ax[ax.pick].letter]}`).join("\n");
  const natal: Partial<Record<PosKey, string>> = { year: r.pillars.year, month: r.pillars.month, day: r.pillars.day };
  if (!hourUnknown) natal.hour = r.pillars.hour;
  const surface = surfaceGods(r, hourUnknown).filter((x) => groupOf(x) === "재성").length;
  const hid = hiddenSummary(hiddenGods(r.dayStem, natal), "재성");
  let where: string;
  if (surface > 0) where = `원국에 재물 기운(재성)이 겉으로 ${surface}개 보여서, 그릇 바닥이 단단한 편이야.`;
  else if (hid) where = `겉으로 드러난 재물 글자(재성)는 없지만 지지 속에 ${hid}이 숨어 있어. 눈에 띄지 않게 쌓아 두었다가 필요할 때 꺼내 쓰는 그릇이야. 재성이 안 보인다고 돈과 거리가 먼 건 아니야.`;
  else {
    const cur = r.daeun.current;
    const next = r.daeun.list.find((d) => (!cur || d.startAge > cur.startAge) && (groupOf(d.stemTenGod) === "재성" || groupOf(d.branchTenGod) === "재성"));
    where = `원국에는 재물 글자(재성)가 보이지 않아. 작은 그릇이라는 뜻이 아니라, 재물 기운이 들어오는 시기에 크게 채워지는 ‘비어 있는 그릇’에 가까워.${next ? ` ${next.startAge}~${next.endAge}세 대운에 재물 기운이 들어오니 그때를 미리 준비해 봐.` : ""}`;
  }
  const curP = chart?.points.find((p) => p.current);
  const nowLine = curP ? `지금 대운은 물이 ${w.bowl.fill >= w.bowl.size ? "그릇 크기만큼 넉넉히" : "아직 차오르는 중으로"} 차 있는 때야(지수 ${curP.value}). 높고 낮음은 좋고 나쁨이 아니라 지금 어울리는 속도를 알려 줘.` : "";
  const out: BookSection[] = [
    { heading: `나의 돈 팔자 · ${w.name} (${w.code})`, body: `${w.tagline}\n\n${axisLines}` },
    { heading: `돈그릇 크기 · ${w.bowl.tier}`, body: `${w.bowl.note} ${where} ${nowLine}`.replace(/\s+/g, " ").trim() },
  ];
  const we = wealthElementOf(r.dayStem);
  if (we) {
    const n = elements.find((e) => e.name === we.wealth)?.count;
    const have =
      n === undefined
        ? ""
        : n === 0
          ? ` 내 여덟 글자에는 ${we.wealth} 기운이 한 글자도 안 보여. 모자란 게 아니라, 이 기운이 들어오는 운에서 크게 채워지는 비어 있는 자리야.`
          : n <= 2
            ? ` 내 여덟 글자에는 ${we.wealth} 기운이 ${n}글자 있어. 많지 않아도 또렷하게 쓰이는 정도야.`
            : ` 내 여덟 글자에는 ${we.wealth} 기운이 ${n}글자나 있어. 재물 기운이 곁에 넉넉한 편이야.`;
    out.push({
      heading: `내 재물 오행 · ${we.wealth}(${we.wealthNature})`,
      body: `나는 ${we.me}(${we.meNature}) 기운으로 태어났고, 오행에서 ${we.meNature}이 다스리는 기운은 ${we.wealth}(${we.wealthNature})이야. 그래서 ${we.wealth} 기운이 내 재물 기운이고, 사주에서는 이걸 재성(정재·편재)이라고 불러.${have} 아래에서 말하는 재성 이야기는 모두 이 ${we.wealth} 기운에 대한 거야.`,
    });
  }
  return out;
}

export function moneyTailSections(w: WealthProfile, cal: BookTable | null, yongsinEl: string | null): BookSection[] {
  const out: BookSection[] = [];
  if (cal && cal.rows.length > 0) {
    const open = cal.rows.filter((x) => typeof x.bar === "number");
    const ranked = [...open].sort((a, b) => (b.bar ?? 0) - (a.bar ?? 0));
    const top = ranked[0];
    // 본문의 순서는 달력의 점수 순위(높은 순, 같으면 앞 달)와 같아요. 달력에도 1~3위가 표시돼요.
    const second = ranked[1];
    const third = ranked[2];
    const low = ranked[ranked.length - 1];
    if (top) {
      const m = monthOf(top.label);
      out.push({
        heading: "재물 시기 한눈에",
        body: `앞으로 12달 중 재물 기운이 가장 힘을 받는 때는 ${top.label}(지수 ${top.bar}) 무렵이고${second ? `, 그다음은 ${second.label}(지수 ${second.bar})${third ? `, 세 번째는 ${third.label}(지수 ${third.bar})` : ""}이야` : ""}. ${Number.isFinite(m) ? `${season(m)}에 흐름이 풀리기 쉬우니, 그 전까지는 서두르기보다 준비하는 쪽이 좋아.` : ""} 반대로 ${low.label} 무렵은 속도를 늦추고 지출과 문서를 점검하기 좋은 때야. 달력의 높낮이는 계획을 세우는 참고일 뿐이고, 같은 달이라도 내가 어떻게 움직이느냐로 모양이 달라져.`.replace(/\s+/g, " ").trim(),
      });
    }
  }
  const tips = w.axes.map((ax) => `- ${STYLE_TIP[ax[ax.pick].letter]}`).join("\n");
  out.push({ heading: "투자 스타일", body: `${w.name} 유형이 돈을 다룰 때 마음이 편한 방식이야.\n\n${tips}\n\n특정 종목이나 상품을 권하는 게 아니라 돈을 다루는 성향을 읽은 거야. 큰 결정은 꼭 내 상황과 전문가의 설명을 함께 확인해 줘.` });
  const habit = yongsinEl && ELEMENT_HABIT[yongsinEl] ? `\n\n내 사주에 힘이 되는 ${yongsinEl} 기운을 곁에 두는 습관도 좋아: ${ELEMENT_HABIT[yongsinEl].habit}.` : "";
  out.push({
    heading: "지갑 열기 전 세 가지 질문",
    body: `- 이 소비가 내 그릇에 다시 돌아오는 물일까?\n- 내일의 나도 잘 썼다고 말해 줄까?\n- 24시간이 지나도 여전히 갖고 싶을까?\n\n세 번 곱씹는 습관만 들여도 새는 곳이 줄어. 그리고 한 달에 한 번, 통장 잔고와 문서를 정갈하게 정리하는 날을 정해 봐.${habit}`,
  });
  return out;
}
