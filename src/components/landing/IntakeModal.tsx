"use client";

import SafeImage from "./SafeImage";
import { doriFace } from "@/lib/doriFace";
import { possessive } from "@/lib/callName";
import BirthTimeSelect from "@/components/BirthTimeSelect";
import { conclusionOf, fetchPartnerImage, fetchRestChapters, mergeChapters, retryChapters, withAbnormal } from "@/lib/premium/mergeChapters";
import AiNotice, { AbnormalBanner } from "@/components/premium/AiNotice";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  COMPAT_STEPS,
  EMPTY_BIRTH,
  EMPTY_FORM,
  STEPS,
  buildBirthFields,
  buildBirthInput,
  buildConcern,
  validatePartnerStep,
  validateStep,
  COMBINED_STEPS,
  dateTextToFields,
  formatDateInput,
  type AnyStepId,
  type BirthFields,
  type IntakeForm,
  type PartnerStepId,
  type StepId,
} from "@/lib/intake";
import { isCompatFortune } from "@/lib/premium/compat";
import type { PublicReading } from "@/lib/ai/reading";
import { dayKey, getBrowserStorage } from "@/lib/drawCounter";
import { rememberConcern } from "@/lib/followup";
import { AskChips } from "./AskChips";
import { ChatEntry } from "@/components/chat/ChatEntry";
import AdminCopyResult from "@/components/admin/AdminCopyResult";
import { summarizeReport } from "@/lib/chatContext";
import { cleanMbti } from "@/lib/mbtiBrief";
import NextSteps, { TopChatEntry } from "./NextSteps";
import KakaoChannelCard from "./KakaoChannelCard";
import { chipsForFortune, MAX_CONCERN_TAGS, MAX_CONCERN_TEXT, type Concern, type ConcernId } from "@/lib/concerns";
import { MACHINES } from "./data";
import { IMAGES } from "./images";
import LoadingBar, { GENERAL_MIN_MS, PREMIUM_MIN_MS } from "./LoadingBar";
import { ReadingCard } from "./ReadingCard";
import StoryReport from "./StoryReport";
import CompatStory from "./CompatStory";
import CompatAsk from "./CompatAsk";
import { josa } from "@/lib/premium/josa";
import { birthSummary, isStoryReport, readingKind } from "@/lib/storyHelpers";
import { VaultSaveBar, type VaultSaveStatus } from "./VaultSaveBar";
import { profileSummary, profileToForm, sameBirth, type SavedProfile } from "@/lib/profile";
import { MAX_LABEL, MAX_PEOPLE, type SavedPerson } from "@/lib/people";
import InvitePanel from "./InvitePanel";
import { BRANCHES, STEMS } from "@/lib/saju/constants";
import type { Pillar, SajuChart } from "@/lib/saju/types";
import { CloseButton, ModalShell } from "./Modals";
import { ResultHero } from "./PhotoCard";
import TopicTodayCard from "./TopicTodayCard";
import { dayLabel, TODAY_TOPIC_NAME, todayKey, todayTopicOf } from "@/lib/daily/topicToday";
import { monthKeyOf, monthNumber } from "@/lib/daily/monthly";
import MonthCard from "./MonthCard";
import { isMonthPick } from "@/lib/daily/monthPick";
import SituationCard from "./SituationCard";
import { situationOf } from "@/lib/daily/situation";
import { monthChatSummary, situationChatSummary } from "@/lib/daily/chatSummary";
import ResultShareCard from "./ResultShareCard";
import InviteNudge from "./InviteNudge";
import SajuGuide from "./SajuGuide";
import ResultBurst from "./ResultBurst";
import ScrollHint from "./ScrollHint";
import ManseReport from "@/components/premium/ManseReport";
import PurchaseModal from "@/components/pay/PurchaseModal";
import type { PremiumReportView } from "@/lib/premium/types";
import type { BirthInput } from "@/lib/saju/types";
import SpendConfirm from "./SpendConfirm";
import PersonNameFields from "./PersonNameFields";
import { cleanNickname, cleanRelation, composeLabel, resolvePersonName, shortName, splitLabel } from "@/lib/personName";
import { loadingVideoFor } from "@/lib/loadingVideos";
import { readingCoinCost, spendPlan, type SpendWallet } from "@/lib/spendPlan";

export interface IntakeTarget {
  /** 어떤 뽑기에서 열었는지 (예: "연애운") */
  fortune: string;
  price: string;
  /** 프리미엄 자판기에서 열었으면 true. 사주 리포트(원국·오행·신강신약·대운)를 함께 보여줘요. */
  premium?: boolean;
  /** 연속 도장으로 받은 보너스 뽑기를 쓰는 중이면 true */
  bonus?: boolean;
}

interface Props {
  target: IntakeTarget;
  /** 로그인 회원의 남은 무료·뽑기권·조약돌. 있으면 "풀이 보기" 전에 무엇이 쓰이는지 확인창을 보여줘요. */
  wallet?: SpendWallet | null;
  onClose: () => void;
  /** 풀이를 성공적으로 받았을 때 한 번 호출돼요. 로그인 회원이면 서버가 센 횟수를 함께 줘요. (뽑기 횟수 기록용) */
  onComplete: (serverCounts?: { today: number; month: number } | null) => void;
  /** 로그인한 회원이면 true. 아니면 "로그인하면 생년월일시를 기억해요" 안내를 보여줘요. */
  loggedIn?: boolean;
  /** 로그인 계정 표식. 토스 결제 뒤 돌아와 이어 갈 때 같은 계정인지 가려요. */
  userTag?: string | null;
  /** 로그인 닉네임. 결과 화면 제목("○○님의 2027 신년운 해설")에 써요. */
  nickname?: string | null;
  /** 로그인한 회원이 전에 저장해 둔 생년월일시. 있으면 질문지를 미리 채우고 고민 단계부터 시작해요. */
  savedProfile?: SavedProfile | null;
  /** 안내 문구의 "로그인하기" 버튼 */
  onRequestLogin?: () => void;
  /** 서버가 생년월일시를 저장했을 때 */
  onProfileSaved?: (p: SavedProfile) => void;
}

/** 로그인 안내 문구 (질문지 첫 화면·결과 화면에서 써요) */
export const LOGIN_NUDGE = "로그인하면 도리가 생년월일시를 기억해서 다시 입력할 필요가 없어!";

const BUBBLE: Record<AnyStepId, string> = {
  birth: "먼저 생년월일, 성별, 태어난 시간을 알려줄래? (시간은 몰라도 괜찮아!) ❄️",
  date: "먼저, 언제 태어났어? ❄️",
  time: "태어난 시간도 알면 더 또렷하게 볼 수 있어. 몰라도 괜찮아!",
  gender: "성별도 알려줄래?",
  mbti: "마지막으로, MBTI도 알려줄래? 알면 네 성향을 사주 옆에 나란히 놓고 볼 수 있어. 몰라도 괜찮아! ❄️",
  concern: "요즘 마음에 걸리는 게 있어? 골라주면 그 얘기를 더 살려서 풀어줄게 ❄️",
  consent: "풀이를 만들기 전에, 몇 가지만 확인할게.",
  pdate: "이번엔 궁합을 볼 상대방이야! 상대방은 언제 태어났어? 💞",
  ptime: "상대방이 태어난 시간도 알면 더 또렷해. 몰라도 괜찮아!",
  pgender: "상대방의 성별도 알려줄래?",
};

const INPUT =
  "w-full rounded-xl border border-hanok-line bg-hanok-cream px-3 py-2.5 text-sm text-hanok-ink focus:outline-none focus:ring-2 focus:ring-hanok-amber/50";
const CHOICE_ON = "bg-hanok-ink text-hanok-cream border-hanok-ink";
const CHOICE_OFF = "bg-hanok-cream text-hanok-text border-hanok-line hover:bg-hanok-sand";

function ChoiceButton({
  selected,
  onClick,
  children,
  className = "",
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`py-2.5 px-3 rounded-xl border text-sm font-bold transition-colors ${selected ? CHOICE_ON : CHOICE_OFF} ${className}`}
    >
      {children}
    </button>
  );
}

type ReadingStatus = "ok" | "unavailable" | "failed";

/** 프리미엄 리포트를 받아요. 실패해도 예외 대신 사용자에게 보여 줄 문장을 돌려줘요. */
async function fetchPremiumReport(input: BirthInput, level: "basic" | "full", topic: string, concern: Concern | null, partner: BirthInput | null, signal: AbortSignal, partnerName: string | null = null, callAs: string | null = null): Promise<{ report: PremiumReportView | null; error: string | null; rest?: unknown; body?: unknown; abnormal?: number[]; abnormalNote?: string; aiNotice?: boolean; aiGated?: boolean }> {
  try {
    const reqBody = { ...input, level, topic, concern, ...(partner ? { partner, ...(partnerName ? { partnerName } : {}) } : {}), ...(callAs !== null ? { callAs } : {}) };
    const res = await fetch("/api/premium", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reqBody),
      signal,
    });
    const data = (await res.json().catch(() => null)) as { report?: PremiumReportView; error?: string; pendingChapters?: string[]; aiNotice?: boolean; aiGated?: boolean; abnormalPages?: number[]; abnormalNote?: string } | null;
    if (res.ok && data?.report) return { report: data.report, error: null, aiNotice: data.aiNotice === true, aiGated: data.aiGated === true, rest: data.pendingChapters?.length ? reqBody : undefined, body: reqBody, abnormal: Array.isArray(data.abnormalPages) ? data.abnormalPages : [], abnormalNote: data.abnormalNote };
    return { report: null, error: data?.error ?? "사주 리포트를 불러오지 못했어. 잠시 뒤에 다시 시도해 줘." };
  } catch {
    if (signal.aborted) return { report: null, error: null };
    return { report: null, error: "사주 리포트를 불러오지 못했어. 잠시 뒤에 다시 시도해 줘." };
  }
}

function PillarCell({ pillar }: { pillar: Pillar | null }) {
  if (!pillar) {
    return (
      <td className="p-2 border border-hanok-line/70 text-hanok-line text-2xl">
        <div>?</div>
        <div>?</div>
      </td>
    );
  }
  const stem = STEMS.find((s) => s.hanja === pillar.stem);
  const branch = BRANCHES.find((b) => b.hanja === pillar.branch);
  return (
    <td className="p-2 border border-hanok-line/70">
      <div className="text-2xl font-cute text-hanok-ink leading-tight">
        {pillar.stem}
        <small className="block text-[11px] text-hanok-muted font-sans">{stem?.hangul}</small>
      </div>
      <div className="text-2xl font-cute text-hanok-ink leading-tight mt-1">
        {pillar.branch}
        <small className="block text-[11px] text-hanok-muted font-sans">{branch?.hangul}</small>
      </div>
    </td>
  );
}

const PILL = "rounded-full border px-5 py-2.5 text-sm font-bold transition-colors";

function Pill({ selected, onClick, children, testId }: { selected: boolean; onClick: () => void; children: React.ReactNode; testId?: string }) {
  return (
    <button type="button" data-testid={testId} onClick={onClick} aria-pressed={selected} className={`${PILL} ${selected ? CHOICE_ON : CHOICE_OFF}`}>
      {children}
    </button>
  );
}

function DoriSpeaker({ fortune, premium }: { fortune: string; premium?: boolean }) {
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-hanok-line bg-hanok-cream shadow-sm">
      <SafeImage src={doriFace(fortune, premium)} alt="" className="h-full w-full object-contain" fallback="🦦" fallbackClass="text-2xl" />
    </span>
  );
}

function FieldTitle({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-hanok-sand px-4 py-3 text-sm font-bold text-hanok-ink">{children}</p>;
}

/** 처음 쓰는 분(비회원·저장된 정보가 없는 회원)용: 생년월일·성별·태어난 시간을 한 화면에서 직접 적어요. */
/** 운세를 볼 사람 고르기: 나 · 기억해 둔 사람 · 새로 입력 */
function WhoPicker({ face, me, people, onMe, onPerson, onNew }: { face: { fortune: string; premium?: boolean }; me: { name: string; summary: string } | null; people: SavedPerson[]; onMe: () => void; onPerson: (p: SavedPerson) => void; onNew: () => void }) {
  const card = "relative mx-auto flex w-[76%] min-w-[15rem] items-center justify-center rounded-2xl border px-7 py-3 text-center transition-colors";
  return (
    <div data-testid="who-picker" className="space-y-2">
      <div className="flex items-start gap-2.5 mb-3">
        <DoriSpeaker fortune={face.fortune} premium={face.premium} />
        <p className="flex-1 rounded-2xl rounded-tl-sm bg-hanok-sand border border-hanok-line/70 px-3.5 py-2.5 text-sm text-hanok-ink">누구의 운세를 볼까?</p>
      </div>
      {me && (
        <button type="button" data-testid="who-me" onClick={onMe} className={`${card} border-hanok-amber bg-hanok-sand hover:bg-hanok-line/50`}>
          <span>
            <b className="block text-sm text-hanok-brown">나{me.name ? ` (${me.name})` : ""}</b>
            <span className="text-[11px] text-hanok-muted">{me.summary}</span>
          </span>
          <span aria-hidden="true" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-hanok-brown">›</span>
        </button>
      )}
      {people.map((p) => (
        <button key={p.id} type="button" data-testid="who-person" onClick={() => onPerson(p)} className={`${card} border-hanok-line/70 bg-hanok-cream hover:bg-hanok-sand`}>
          <span>
            <b className="block text-sm text-hanok-ink">{p.label}</b>
            <span className="text-[11px] text-hanok-muted">{profileSummary(p.birth)}</span>
          </span>
          <span aria-hidden="true" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-hanok-muted">›</span>
        </button>
      ))}
      <button type="button" data-testid="who-new" onClick={onNew} className={`${card} border-dashed border-hanok-line bg-hanok-cream text-sm font-bold text-hanok-brown hover:bg-hanok-sand`}>
        <span>+ 다른 사람을 새로 입력</span>
      </button>
    </div>
  );
}

/** 궁합 상대 고르기: 기억해 둔 사람을 줄로 보여 주고, 없으면 "새로 입력"으로 넘어가요. */
function PartnerList({ people, onPick, onNew }: { people: SavedPerson[]; onPick: (p: SavedPerson) => void; onNew: () => void }) {
  const card = "relative mx-auto flex w-full items-center justify-center rounded-2xl border px-7 py-3 text-center transition-colors";
  return (
    <div data-testid="saved-people" className="mb-3 space-y-2">
      {people.map((p) => (
        <button key={p.id} type="button" data-testid="saved-person" onClick={() => onPick(p)} className={`${card} border-hanok-line/70 bg-hanok-cream hover:bg-hanok-sand`}>
          <span>
            <b className="block text-sm text-hanok-ink">{p.label}</b>
            <span className="text-[11px] text-hanok-muted">{profileSummary(p.birth)}</span>
          </span>
          <span aria-hidden="true" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-hanok-muted">›</span>
        </button>
      ))}
      <button type="button" data-testid="partner-new" onClick={onNew} className={`${card} border-dashed border-hanok-line bg-hanok-cream text-sm font-bold text-hanok-brown hover:bg-hanok-sand`}>
        <span>+ 목록에 없는 사람 새로 입력</span>
      </button>
    </div>
  );
}

/** 별명을 안 적었을 때 쓰는 이름: 생년월일 */
/** 이름 칸 바로 아래: 이름(실명 가능)과 정보를 저장해도 되는 사람이라는 확인을 받아요. */
function PersonOkCheck({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start gap-2 text-xs text-hanok-text leading-relaxed">
      <input type="checkbox" name="personOk" data-testid="person-ok" className="mt-0.5" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        실명이나 별명을 적어도 괜찮고, 이 정보를 저장해도 되는 사람이야. <span className="text-[11px] text-hanok-muted">(체크해야 저장돼)</span>
      </span>
    </label>
  );
}

function autoLabel(b: { year: number; month: number; day: number }): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${b.year}.${p(b.month)}.${p(b.day)}`;
}

export function CombinedBirthFields({ f, patch }: { f: IntakeForm; patch: (p: Partial<IntakeForm>) => void }) {
  const [dateText, setDateText] = useState(() => (f.calendar === "solar" ? f.solarDate : f.lunarYear && f.lunarMonth && f.lunarDay ? `${f.lunarYear.padStart(4, "0")}-${f.lunarMonth.padStart(2, "0")}-${f.lunarDay.padStart(2, "0")}` : ""));
  function onDate(raw: string) {
    const t = formatDateInput(raw);
    setDateText(t);
    patch(dateTextToFields(t, f.calendar));
  }
  function onCalendar(c: "solar" | "lunar") {
    patch(dateTextToFields(dateText, c));
  }
  return (
    <div className="space-y-5" data-testid="combined-birth">
      <div className="space-y-3">
        <FieldTitle>생년월일</FieldTitle>
        <div className="flex gap-2" role="group" aria-label="양력 또는 음력">
          <Pill selected={f.calendar === "solar"} onClick={() => onCalendar("solar")} testId="cal-solar">
            양력
          </Pill>
          <Pill selected={f.calendar === "lunar"} onClick={() => onCalendar("lunar")} testId="cal-lunar">
            음력
          </Pill>
        </div>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          name="birthDate"
          aria-label="생년월일"
          placeholder="예: 2000-01-01"
          maxLength={10}
          value={dateText}
          onChange={(e) => onDate(e.target.value)}
          className={INPUT}
        />
        <p className="text-[11px] text-hanok-muted">숫자만 적어도 돼. (예: 20000101)</p>
        {f.calendar === "lunar" && (
          <label className="flex items-center gap-2 text-xs text-hanok-text">
            <input type="checkbox" checked={f.isLeapMonth} onChange={(e) => patch({ isLeapMonth: e.target.checked })} />
            윤달이야
          </label>
        )}
      </div>

      <div className="space-y-3">
        <FieldTitle>성별</FieldTitle>
        <div className="flex gap-2" role="group" aria-label="성별">
          <Pill selected={f.gender === "female"} onClick={() => patch({ gender: "female" })} testId="gender-female">
            여자
          </Pill>
          <Pill selected={f.gender === "male"} onClick={() => patch({ gender: "male" })} testId="gender-male">
            남자
          </Pill>
        </div>
      </div>

      <hr className="border-hanok-line" />

      <div className="space-y-3">
        <FieldTitle>태어난 시간</FieldTitle>
        <BirthTimeSelect
          time={f.time}
          known={f.timeKnown}
          onChange={(n) => patch({ time: n.time, timeKnown: n.known })}
          selectClassName={INPUT}
        />
      </div>
    </div>
  );
}

/** 날짜·시간·성별 질문 화면. 내 것과 상대방 것이 같은 화면을 써요. */
function BirthStepFields({ kind, f, patch }: { kind: "date" | "time" | "gender"; f: BirthFields; patch: (p: Partial<BirthFields>) => void }) {
  return (
    <>
    {kind === "date" && (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="양력 또는 음력">
          <ChoiceButton selected={f.calendar === "solar"} onClick={() => patch({ calendar: "solar" })}>
            양력
          </ChoiceButton>
          <ChoiceButton selected={f.calendar === "lunar"} onClick={() => patch({ calendar: "lunar" })}>
            음력
          </ChoiceButton>
        </div>

        {f.calendar === "solar" ? (
          <label className="block text-xs font-semibold text-hanok-text">
            생년월일
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              name="date"
              placeholder="예: 2000-01-01"
              maxLength={10}
              value={f.solarDate}
              onChange={(e) => patch({ solarDate: formatDateInput(e.target.value) })}
              className={`${INPUT} mt-1`}
            />
          </label>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              <label className="block text-xs font-semibold text-hanok-text">
                음력 연
                <input
                  inputMode="numeric"
                  name="ly"
                  placeholder="1990"
                  value={f.lunarYear}
                  onChange={(e) => patch({ lunarYear: e.target.value })}
                  className={`${INPUT} mt-1`}
                />
              </label>
              <label className="block text-xs font-semibold text-hanok-text">
                월
                <input
                  inputMode="numeric"
                  name="lm"
                  placeholder="4"
                  value={f.lunarMonth}
                  onChange={(e) => patch({ lunarMonth: e.target.value })}
                  className={`${INPUT} mt-1`}
                />
              </label>
              <label className="block text-xs font-semibold text-hanok-text">
                일
                <input
                  inputMode="numeric"
                  name="ld"
                  placeholder="23"
                  value={f.lunarDay}
                  onChange={(e) => patch({ lunarDay: e.target.value })}
                  className={`${INPUT} mt-1`}
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs text-hanok-text">
              <input
                type="checkbox"
                checked={f.isLeapMonth}
                onChange={(e) => patch({ isLeapMonth: e.target.checked })}
              />
              윤달이야
            </label>
          </>
        )}
      </div>
    )}

    {kind === "time" && (
      <BirthTimeSelect
        time={f.time}
        known={f.timeKnown}
        onChange={(n) => patch({ time: n.time, timeKnown: n.known })}
        selectClassName={INPUT}
      />
    )}

    {kind === "gender" && (
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="성별">
        <ChoiceButton selected={f.gender === "female"} onClick={() => patch({ gender: "female" })}>
          여성
        </ChoiceButton>
        <ChoiceButton selected={f.gender === "male"} onClick={() => patch({ gender: "male" })}>
          남성
        </ChoiceButton>
      </div>
    )}
    </>
  );
}

/** MBTI 네 글자 고르기: 가로로 E/I · S/N · T/F · J/P 네 칸이 놓이고, 각 칸에서 위아래 두 글자 중 하나를 눌러요. 네 칸을 모두 고르면 값이 되고, 하나라도 비면 비어 있는 걸로 봐요. */
const MBTI_PAIRS: ReadonlyArray<readonly [string, string, string]> = [
  ["E", "I", "에너지"],
  ["S", "N", "보는 방식"],
  ["T", "F", "결정 방식"],
  ["J", "P", "생활 방식"],
];

function MbtiPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [letters, setLetters] = useState<string[]>(() => (value.length === 4 ? value.split("") : ["", "", "", ""]));
  const pick = (row: number, ch: string) => {
    const next = letters.map((l, i) => (i === row ? (l === ch ? "" : ch) : l));
    setLetters(next);
    onChange(next.every(Boolean) ? next.join("") : "");
  };
  const shown = letters.map((l) => l || "_").join(" ");
  return (
    <div data-testid="mbti-picker" className="mt-1">
      <div className="mb-2 text-center font-cute text-2xl tracking-[0.3em] text-hanok-brown" aria-live="polite" data-testid="mbti-shown">
        {shown}
      </div>
      <div className="grid grid-cols-4 gap-2" role="group" aria-label="MBTI 고르기">
        {MBTI_PAIRS.map(([x, y, label], row) => (
          <div key={x} className="flex flex-col items-stretch gap-1.5">
            <span className="text-center text-[10.5px] leading-tight text-hanok-muted">{label}</span>
            {/* 위아래 둘 중 하나를 고르는 세로 토글: 연한 트랙 위에서 고른 글자가 흰 알약으로 올라와요 */}
            <div className="flex flex-col gap-1 rounded-[18px] bg-hanok-sand p-1">
              {[x, y].map((ch) => (
                <button
                  key={ch}
                  type="button"
                  data-testid={`mbti-letter-${ch}`}
                  aria-pressed={letters[row] === ch}
                  onClick={() => pick(row, ch)}
                  className={`h-11 rounded-[14px] text-lg font-bold transition-all ${letters[row] === ch ? "bg-hanok-cream text-hanok-brown shadow-[0_1px_4px_rgba(60,30,120,0.25)]" : "text-hanok-muted"}`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-[11px] text-hanok-muted">네 칸을 모두 고르면 저장돼. 하나라도 모르겠으면 건너뛰어도 돼.</p>
      <p className="mt-2 rounded-xl bg-hanok-sand px-3 py-2 text-[11px] leading-relaxed text-hanok-text">
        <b className="text-hanok-ink">MBTI는 사주를 읽을 때 곁에 놓고 참고로 볼 뿐이야.</b> 네 글자로 사람 속을 다 알 수는 없어서, 사주가 들려주는 이야기와 나란히 놓고 비교하며 살펴볼게.
      </p>
    </div>
  );
}

/** 선택 항목 한 줄: 왼쪽에 쉬운 말 설명, 오른쪽에 짧은 답(응/좋아)과 체크칸 */
function OptRow({ name, checked, onChange, pill, children }: { name: string; checked: boolean; onChange: (v: boolean) => void; pill: string; children: ReactNode }) {
  return (
    <label className="flex items-center justify-between gap-3 text-xs leading-relaxed text-hanok-text">
      <span>{children}</span>
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-hanok-line bg-hanok-sand px-3 py-1.5 text-[13px] font-bold text-hanok-brown">
        <input type="checkbox" name={name} className="h-5 w-5" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        {pill}
      </span>
    </label>
  );
}

export default function IntakeModal({ target, wallet = null, onClose, onComplete, loggedIn = false, userTag = null, nickname = null, savedProfile = null, onRequestLogin, onProfileSaved }: Props) {
  // 저장된 생년월일시가 있으면 미리 채우고, 이미 입력한 질문(생년월일·시간·성별)은 건너뛰어 고민 단계에서 시작해요.
  const [form, setForm] = useState<IntakeForm>(() => (savedProfile ? { ...EMPTY_FORM, ...profileToForm(savedProfile) } : EMPTY_FORM));
  // 궁합 리포트면 상대방의 생년월일시·성별을 더 받아요. (상대방 정보는 계산에만 쓰고 저장하지 않아요)
  const compat = target.premium === true && isCompatFortune(target.fortune);
  // 2027 신년운 카드(카드 이름은 "2027 신년운")인지: 상담실·질문 추천이 2027년 기준으로 열려요
  const isStudy = !compat && target.fortune.includes("신년운");
  // 저장된 정보가 없는 분(비회원·처음 쓰는 회원)은 생년월일·성별·시간을 한 화면에서 적어요.
  const combined = !compat && !savedProfile;
  const baseSteps: readonly AnyStepId[] = compat ? COMPAT_STEPS : combined ? COMBINED_STEPS : STEPS;
  // 프리미엄 사주(궁합 제외)에서는 고민 다음, 동의 전에 MBTI 단계를 따로 둬요(고민 질문에 집중하도록).
  const steps: readonly AnyStepId[] = target.premium === true && !compat ? baseSteps.flatMap((x) => (x === "consent" ? (["mbti", x] as const) : [x])) : baseSteps;
  const firstAfterMe = steps.indexOf(compat ? "pdate" : "concern");
  // 이번 달 운세는 고민을 하나만 골라요. 고른 고민은 결과의 카드와 상담실 버튼에 반영돼요.
  const monthly = !target.premium && monthKeyOf(target.fortune) !== null;
  const [partner, setPartner] = useState<BirthFields>(EMPTY_BIRTH);
  // 기억해 둔 다른 사람 (로그인 회원 + 궁합일 때만 불러와요. 표가 아직 없으면 조용히 빈 목록)
  const [people, setPeople] = useState<SavedPerson[]>([]);
  const [savePerson, setSavePerson] = useState(false); // 기본은 꺼짐: 이용자가 직접 켜야 저장해요 (로그인한 회원만 보여요)
  const [personRel, setPersonRel] = useState("");
  const [personNick, setPersonNick] = useState("");
  const [pickedPerson, setPickedPerson] = useState<string | null>(null);
  /** 궁합 상대: 기억해 둔 사람 목록에서 "새로 입력"을 눌렀는지 */
  const [partnerNew, setPartnerNew] = useState(false);
  // 링크로 받아 온 상대 정보: 상대에게 "확인 뒤 24시간 안에 지워진다"고 약속했으니 내 "기억해 둔 사람"에는 저장하지 않아요
  const [fromInvite, setFromInvite] = useState(false);
  // 궁합이 아닌 풀이에서, 지금 적은 정보가 다른 사람 것일 때 기억해 두기 (선택 동의, 기본은 꺼짐)
  const [saveOther, setSaveOther] = useState(false);
  const [otherRel, setOtherRel] = useState("");
  const [otherNick, setOtherNick] = useState("");
  // 다른 사람을 기억해 둘 때: 이름(실명 가능)과 정보를 저장해도 되는 사람이라는 확인 (둘 다 같이 써요)
  const [personOk, setPersonOk] = useState(false);
  /** 결과 화면에 보여 줄 상대방 정보 (궁합일 때만) */
  const [resultPartner, setResultPartner] = useState<{ birth: BirthInput; name: string } | null>(null);
  const [meKey, setMeKey] = useState(0);
  // 누구의 운세인지: null 이면 "나", 아니면 고른 다른 사람(이름이 없으면 name 은 null). 궁합은 두 사람이 정해져 있어서 고르지 않아요.
  const [subject, setSubject] = useState<{ name: string | null; relation: string | null } | null>(null);
  const [newPerson, setNewPerson] = useState(false); // "다른 사람을 새로 입력"으로 들어온 경우
  const [whoDone, setWhoDone] = useState(false);
  const [stepIndex, setStepIndex] = useState(() => (savedProfile ? firstAfterMe : 0));
  // 선택 동의: 둘 다 기본은 꺼짐. (이미 저장해 둔 회원이 정보를 고치는 경우만, 전에 동의한 "기억하기"를 켜 둬요)
  const [saveProfile, setSaveProfile] = useState(false); // 기본은 꺼짐: 이용자가 직접 켜야 저장해요
  const [shareConcern, setShareConcern] = useState(false); // 고민을 적었을 때만 보이고, 기본은 꺼짐
  // 보던 풀이를 내 보관함에 저장 (로그인한 회원이 선택. 기본은 꺼짐)
  const [saveVault, setSaveVault] = useState(false);
  const [vaultStatus, setVaultStatus] = useState<VaultSaveStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [freeUsed, setFreeUsed] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  /** 풀이를 보려다 충전하러 간 경우: 결제가 끝나면 소모 확인창으로 바로 이어 가요 */
  const [payForReading, setPayForReading] = useState(false);
  const [resume, setResume] = useState<{ coins: number } | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [phase, setPhase] = useState<"form" | "loading" | "result">("form");
  const [chart, setChart] = useState<SajuChart | null>(null);
  const [reading, setReading] = useState<PublicReading | null>(null);
  const [readingStatus, setReadingStatus] = useState<ReadingStatus>("ok");
  const [aiNotice, setAiNotice] = useState(false);
  const [aiGated, setAiGated] = useState(false);
  const [premiumReport, setPremiumReport] = useState<PremiumReportView | null>(null);
  /** "이 장 다시 받기"에 쓰는 요청 본문(생년월일 등). 풀이를 받을 때마다 갱신해요 */
  const [retryBody, setRetryBody] = useState<unknown>(null);
  /** 일반 풀이가 비정상으로 나왔는지(AI 풀이 실패·한도 초과 등). 처음부터 AI를 쓰지 않는 풀이는 해당 없음 */
  const [readingAbnormal, setReadingAbnormal] = useState(false);
  /** 나머지 장·운명의 짝 그림을 아직 받는 중이면 true (보관함 자동 저장은 다 받은 뒤에 해요) */
  const [restPending, setRestPending] = useState(false);
  const [premiumError, setPremiumError] = useState<string | null>(null);
  const loadingAnimal = IMAGES[MACHINES.find((m) => m.fortune === target.fortune)?.image ?? ""] ?? "/images/friend-dori.webp";
  const [loadDone, setLoadDone] = useState(false);
  const [birthNote, setBirthNote] = useState<string | null>(null);
  const [askInput, setAskInput] = useState<BirthInput | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // 창이 닫히면 진행 중인 요청도 멈춰요.
  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (!loggedIn) return;
    let alive = true;
    fetch("/api/people", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { people?: SavedPerson[] } | null) => {
        if (alive && j && Array.isArray(j.people)) setPeople(j.people);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [loggedIn]);

  /** 기억해 둔 사람을 "내 정보 자리"에 불러와요. (다른 운세를 볼 때. 내 기억 정보는 바꾸지 않아요) */
  function pickForMe(p: SavedPerson) {
    setForm((f) => ({ ...f, ...profileToForm(p.birth) }));
    setSaveProfile(false);
    setMeKey((k) => k + 1);
    setError(null);
    setStepIndex(firstAfterMe); // 궁합이면 상대방 질문으로, 아니면 고민 단계로
  }

  // 운세를 볼 사람 고르기 (로그인 회원이 기억해 둔 사람이 있을 때만, 궁합이 아닌 풀이에서)
  /** 궁합 상대 고르기: 로그인했고 기억해 둔 사람이 있으면 목록부터 보여 줘요(링크로 받은 사람이 있으면 건너뜀). */
  const partnerList = compat && loggedIn && people.length > 0 && !partnerNew && !fromInvite;
  const whoOpen = loggedIn && !compat && people.length > 0 && !whoDone;
  function chooseMe() {
    setSubject(null);
    setNewPerson(false);
    setSaveOther(false);
    if (savedProfile) {
      setForm({ ...EMPTY_FORM, ...profileToForm(savedProfile) });
      setSaveProfile(true);
      setMeKey((k) => k + 1);
      setStepIndex(firstAfterMe);
    }
    setError(null);
    setWhoDone(true);
  }
  function choosePerson(p: SavedPerson) {
    setNewPerson(false);
    setSaveOther(false);
    pickForMe(p);
    {
      const pn = resolvePersonName(p.label, p.relation);
      setSubject(p.label !== autoLabel(p.birth) ? { name: pn.nickname, relation: pn.relation } : { name: null, relation: null });
    }
    setWhoDone(true);
  }
  function chooseNew() {
    setSubject(null);
    setNewPerson(true);
    setSaveOther(false);
    setPersonOk(false);
    setForm(EMPTY_FORM);
    setSaveProfile(false);
    setMeKey((k) => k + 1);
    setError(null);
    setStepIndex(0);
    setWhoDone(true);
  }
  /** 궁합 상대의 짧은 이름(이름·별명 > 관계). 고른 사람이면 저장된 값, 새로 적었으면 입력값 */
  function partnerShortName(): string {
    const picked = people.find((x) => x.id === pickedPerson);
    if (picked) return shortName(resolvePersonName(picked.label, picked.relation)) ?? "";
    return shortName({ relation: cleanRelation(personRel), nickname: cleanNickname(personNick) }) ?? "";
  }
  /** 보여 줄 이름: 다른 사람의 운세면 그 사람 이름, 아니면 내 닉네임 */
  const viewName: string | null = subject ? subject.name ?? subject.relation : newPerson ? cleanNickname(otherNick) ?? cleanRelation(otherRel) : nickname;

  /** 기억해 둔 사람을 고르면 상대방 질문을 건너뛰고 고민 단계로 가요. */
  function pickPerson(p: SavedPerson) {
    setPartner({ ...EMPTY_BIRTH, ...profileToForm(p.birth) });
    setPickedPerson(p.id);
    setSavePerson(false);
    setError(null);
    setStepIndex(steps.indexOf("concern"));
  }

  /** 링크로 받은 상대 정보를 불러오면 상대방 질문을 건너뛰고 고민 단계로 가요. */
  function takeInvited(birth: BirthFields, name: string | null) {
    setPartner({ ...EMPTY_BIRTH, ...birth });
    setPickedPerson(null);
    setFromInvite(true);
    setSavePerson(false);
    setPersonOk(false);
    {
      const pn = splitLabel(name);
      setPersonRel(pn.relation ?? "");
      setPersonNick(pn.nickname ?? "");
    }
    setError(null);
    setStepIndex(steps.indexOf("concern"));
  }

  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;

  function update(patch: Partial<IntakeForm>) {
    setForm((f) => ({ ...f, ...patch }));
    setError(null);
  }

  function updatePartner(patch: Partial<BirthFields>) {
    setPartner((p) => ({ ...p, ...patch }));
    setError(null);
  }

  /** 프리미엄 책의 "이 장 다시 받기"(무료): 비정상으로 나온 장만 다시 써서 끼워 넣어요 */
  async function retryPremium(nos: number[]): Promise<{ ok: boolean; msg?: string }> {
    const rep = premiumReport;
    if (!rep || !retryBody) return { ok: false, msg: "다시 받을 수 없어. 처음부터 다시 풀이를 열어 줘." };
    const keys = rep.book.filter((p) => nos.includes(p.no)).map((p) => p.key);
    const r = await retryChapters({ ...(retryBody as object), conclusion: conclusionOf(rep) }, keys);
    if (!r) return { ok: false, msg: "다시 받지 못했어. 잠시 뒤에 다시 눌러 줘." };
    if (r.error) return { ok: false, msg: r.error };
    const fixed = nos.filter((n) => !r.abnormal.includes(n));
    setPremiumReport((prev) => (prev ? withAbnormal(mergeChapters(prev, r.replaced), r.abnormal, fixed, r.note) : prev));
    return fixed.length === nos.length ? { ok: true } : { ok: false, msg: "아직 다 채워지지 않았어. 조금 있다가 다시 눌러 줘." };
  }

  async function submit() {
    const input = buildBirthInput(form);
    if (!input) return;
    const partnerInput = compat ? buildBirthFields(partner) : null;
    if (compat && !partnerInput) return;
    setFreeUsed(false);
    setLoadDone(false);
    setPhase("loading");
    const loadStartedAt = Date.now();
    setError(null);
    const concern = buildConcern(form);
    // 저장된 정보를 그대로 쓰는 경우엔 다시 저장하지 않아요.
    const wantSave = loggedIn && saveProfile && !saveOther && !sameBirth(savedProfile, input);
    // 상대방을 기억해 두기 (선택 동의. 풀이와 따로 보내고, 실패해도 풀이엔 영향 없어요)
    if (compat && loggedIn && !fromInvite && savePerson && personOk && !pickedPerson && partnerInput && people.length < MAX_PEOPLE) {
      void fetch("/api/people", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ relation: cleanRelation(personRel), nickname: cleanNickname(personNick), label: composeLabel({ relation: cleanRelation(personRel), nickname: cleanNickname(personNick) }) || autoLabel(partnerInput), birth: partnerInput }) }).catch(() => {});
    }
    // 궁합이 아닌 풀이에서 다른 사람 것을 기억해 두기 (풀이와 따로 보내고, 실패해도 풀이엔 영향 없어요)
    if (!compat && loggedIn && saveOther && !sameBirth(savedProfile, input) && (people.length < MAX_PEOPLE || people.some((x) => sameBirth(x.birth, input)))) {
      // 같은 사람이면 서버가 새로 만들지 않고 이름·관계만 고쳐요. 저장되면 목록에도 바로 반영해요.
      void fetch("/api/people", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ relation: cleanRelation(otherRel), nickname: cleanNickname(otherNick), label: composeLabel({ relation: cleanRelation(otherRel), nickname: cleanNickname(otherNick) }) || autoLabel(input), birth: input }) })
        .then(async (r) => {
          const j = (await r.json().catch(() => null)) as { person?: SavedPerson | null } | null;
          const person = r.ok ? j?.person : null;
          if (person) setPeople((prev) => [person, ...prev.filter((x) => x.id !== person.id)]);
        })
        .catch(() => {});
    }
    const wantShare = shareConcern && concern !== null;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      // 사주 리포트도 함께 받아요. 프리미엄은 전체, 일반 자판기는 기본(원국·오행·신강신약). 실패해도 기본 풀이는 그대로 보여줘요.
      const partnerLabel = compat ? ((l) => (l && partnerInput && l !== autoLabel(partnerInput) ? l : null))(partnerShortName()) : null;
      const callAs = subject ? (subject.name ?? "") : newPerson ? cleanNickname(otherNick) ?? "" : null; // 부를 수 있는 이름·별명만(관계 말은 보내지 않아요) // 다른 사람이면 그 사람 이름(없으면 빈 값 = 이름 없이)
      const premiumPromise = fetchPremiumReport(input, target.premium && !compat ? "full" : "basic", target.fortune, concern, partnerInput, ctrl.signal, partnerLabel, callAs);
      const res = await fetch("/api/reading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, topic: target.fortune, concern, saveProfile: wantSave, shareConcern: wantShare, premium: target.premium === true, bonus: target.bonus === true, ...(callAs !== null ? { callAs } : {}) }),
        signal: ctrl.signal,
      });
      const data = (await res.json().catch(() => null)) as {
        chart?: SajuChart;
        reading?: PublicReading | null;
        readingStatus?: ReadingStatus;
        counts?: { today: number; month: number } | null;
        abnormal?: boolean;
        profileSaved?: boolean;
        birthAdjustNote?: string | null;
        boundaryNote?: string | null;
        error?: string;
      } | null;
      if (res.status === 402 && ["free_used", "coin_needed"].includes((data as { code?: string } | null)?.code ?? "")) setFreeUsed(true);
      if (!res.ok || !data?.chart) throw new Error(data?.error ?? "풀이를 만들지 못했어. 잠시 뒤에 다시 해볼래?");
      const status: ReadingStatus = data.readingStatus ?? "failed";
      const p = await premiumPromise;
      if (ctrl.signal.aborted) return;
      setRetryBody(p.body ?? null);
      setPremiumReport((() => { const base = p.report && cleanMbti(form.mbti) && target.premium === true && !compat ? { ...p.report, mbti: cleanMbti(form.mbti) } : p.report; return base && target.premium === true && !compat ? withAbnormal(base, p.abnormal ?? [], [], p.abnormalNote) : base; })());
      setPremiumError(p.error);
      // 나머지 장은 이어서 받아 와서 끼워 넣어요.
      setRestPending(!!p.rest);
      const imgDone: Promise<unknown> = p.rest ? fetchPartnerImage(p.rest, ctrl.signal).then((img) => { if (img && !ctrl.signal.aborted) setPremiumReport((prev) => (prev ? { ...prev, partnerImage: img } : prev)); }) : Promise.resolve();
      const restDone: Promise<unknown> = p.rest ? fetchRestChapters({ ...(p.rest as object), conclusion: conclusionOf(p.report) }, ctrl.signal, (part, ab, note) => { if (ctrl.signal.aborted) return; setPremiumReport((prev) => (prev ? withAbnormal(mergeChapters(prev, part), ab, [], note) : prev)); }).then((rep) => { if (ctrl.signal.aborted) return; if (rep.aiNotice) setAiNotice(true); }) : Promise.resolve();
      void Promise.allSettled([imgDone, restDone]).then(() => { if (!ctrl.signal.aborted) setRestPending(false); });
      setChart(data.chart);
      setAskInput(input);
      setResultPartner(partnerInput ? { birth: partnerInput, name: ((l) => (l && l !== autoLabel(partnerInput) ? l : "상대방"))(partnerShortName()) } : null);
      setBirthNote([data.birthAdjustNote, data.boundaryNote].filter(Boolean).join("\n") || null);
      setReading(data.reading ?? null);
      setReadingStatus(status);
      // 프리미엄은 장 풀이를 못 받았을 때, 500원은 접어 둔 긴 풀이(folds)를 못 받았을 때 안내를 띄워요.
      setAiNotice(target.premium ? p.aiNotice === true : !data.reading?.folds);
      setReadingAbnormal(!compat && data.abnormal === true);
      setAiGated(target.premium === true && p.aiGated === true);
      if (data.profileSaved) onProfileSaved?.(input);
      // 응답이 일찍 와도 막대가 순식간에 100% 로 뛰지 않게, 프리미엄은 최소 PREMIUM_MIN_MS(집필 장면), 그 밖의 풀이는 GENERAL_MIN_MS(총 8초쯤) 동안은 로딩을 보여줘요. (결과로 넘어가는 시점도 함께 미뤄요)
      {
        const wait = (target.premium === true && !compat ? PREMIUM_MIN_MS : GENERAL_MIN_MS) - (Date.now() - loadStartedAt);
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        if (ctrl.signal.aborted) return;
      }
      // 막대를 끝까지 채우는 모습을 잠깐 보여주고 결과로 넘어가요.
      setLoadDone(true);
      await new Promise((r) => setTimeout(r, target.premium === true && !compat ? 6200 : 3800)); // 프리미엄은 금가루·표지 연출까지 길게. 100% 까지 부드럽게 채우는 시간(0.9초) + 축하 장면(색종이·폭죽)을 보여 줄 시간
      if (ctrl.signal.aborted) return;
      setPhase("result");
      // 지난 고민을 도리가 다시 물어볼 수 있게, 고른 항목 이름만 이 기기에 기억해요. (직접 쓴 글은 저장하지 않아요)
      if (concern) rememberConcern(getBrowserStorage(), concern.tags, dayKey(new Date()));
      // 풀이(AI 한마디 또는 사주 리포트)를 실제로 받았을 때만 뽑기 횟수로 세요.
      // AI 키가 없는 상태(unavailable)에서도 사주 리포트가 나갔으면 센 것으로 봐요. (서버도 같은 기준으로 기록해요)
      if ((status === "ok" && data.reading) || status === "unavailable") onComplete(data.counts ?? null);
      else if (p.report) onComplete(null);
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setError(err instanceof Error ? err.message : "알 수 없는 오류가 생겼어.");
      setStepIndex(0); // 날짜가 잘못됐을 가능성이 가장 커서 처음 질문으로 돌아가요.
      setPhase("form");
    }
  }

  useEffect(() => {
    if (!resume || !wallet) return;
    if (wallet.coins !== resume.coins) {
      setResume(null);
      setConfirmOpen(true);
      return;
    }
    const t = setTimeout(() => {
      setResume(null);
      setConfirmOpen(true);
    }, 2500);
    return () => clearTimeout(t);
  }, [resume, wallet]);

  // "모두 동의하고 풀이 보기": 켜질 수 있는 선택 항목을 화면에 모두 켠 다음 바로 시작해요. (상대방 정보 저장은 따로 확인이 필요해서 켜지 않아요)
  const [allGo, setAllGo] = useState(false);
  useEffect(() => {
    if (!allGo || !form.consent) return;
    setAllGo(false);
    proceed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allGo, form.consent]);
  function agreeAllAndGo() {
    setForm((f) => ({ ...f, consent: true }));
    if (loggedIn) {
      setSaveProfile(true);
      setSaveOther(false);
      setSaveVault(true);
    }
    if (buildConcern(form)) setShareConcern(true);
    setAllGo(true);
  }

  function next(e: React.FormEvent) {
    e.preventDefault();
    proceed();
  }

  function proceed() {
    const problem = step === "pdate" || step === "ptime" || step === "pgender" ? validatePartnerStep(step as PartnerStepId, partner) : validateStep(step as StepId, form);
    if (problem) {
      setError(problem);
      return;
    }
    if (isLast) {
      if (wallet) setConfirmOpen(true);
      else void submit();
    } else setStepIndex((i) => i + 1);
  }

  function toggleConcern(id: ConcernId) {
    setForm((f) => {
      if (f.concernTags.includes(id)) return { ...f, concernTags: f.concernTags.filter((t) => t !== id) };
      if (monthly) return { ...f, concernTags: [id] };
      if (f.concernTags.length >= MAX_CONCERN_TAGS) return f;
      return { ...f, concernTags: [...f.concernTags, id] };
    });
    setError(null);
  }

  function back() {
    setError(null);
    setStepIndex((i) => Math.max(0, i - 1));
  }

  // 프리미엄 결과 화면만 미드나잇+골드 톤으로 보여줘요. (입력·로딩 화면은 기존 그대로)
  // 둘의 궁합은 500원 풀이와 같은 밝은 템플릿으로 보여줘요. (10쪽 책·어두운 테마는 조약돌 19개 종합 사주만)
  const luxe = target.premium === true && !compat && phase === "result";
  const storyMode = !luxe && premiumReport ? isStoryReport(premiumReport) : false;
  const bookMode = luxe && !!premiumReport && premiumReport.level === "full" && premiumReport.book.length > 0;
  const nyTitle = isStudy && !luxe && !compat;
  // 500원 성공·재물·연애·건강운은 "12월 27일의 재물운"처럼 날짜를 앞세워요. (신년운·궁합·프리미엄은 그대로)
  const todayTopic = !target.premium && !compat ? todayTopicOf(target.fortune) : null;
  const todayDay = todayKey();
  const todayName = todayTopic ? TODAY_TOPIC_NAME[todayTopic] : "";
  const todayTitle = !todayTopic ? "" : (subject !== null || newPerson) && viewName?.trim() ? `${possessive(viewName)} ${dayLabel(todayDay)} ${todayName}` : `${dayLabel(todayDay)}의 ${todayName}`;
  // "2027년 1월 운세": 풀이 대신 월 카드만 보여줘요.
  const monthKey = !target.premium ? monthKeyOf(target.fortune) : null;
  const monthTitle = !monthKey ? "" : `${(subject !== null || newPerson) && viewName?.trim() ? possessive(viewName) : "내"} ${monthNumber(monthKey)}월 운세`.replace(/^내 (\d+월) 운세$/, "$1의 내 운세");
  // "오늘 고백해도 될까?" 같은 상황 뽑기도 전용 카드만 보여줘요.
  const situation = !target.premium ? situationOf(target.fortune) : null;
  const monthPick = form.concernTags.find(isMonthPick) ?? null;
  const dailyChat = premiumReport && askInput && chart && (monthKey || situation) ? { kind: "reading" as const, summary: monthKey ? monthChatSummary(chart, monthKey, monthPick) : situationChatSummary(chart, situation!, todayDay), birth: askInput, name: viewName?.trim() || null, ...(subject !== null || newPerson ? { other: true as const } : {}) } : null;
  const resultTitle = phase === "result" && chart && premiumReport && (
    <div
      data-testid="result-title"
      data-no-click-fx=""
      className={`relative mb-4 overflow-hidden rounded-2xl px-4 py-4 text-center ${nyTitle ? "pb-14 pt-5" : ""} ${luxe ? "border border-[#e6c887]/50 bg-gradient-to-b from-[#e6c887]/15 to-transparent" : "border-2 border-hanok-line bg-gradient-to-br from-hanok-sand via-hanok-cream to-amber-50 shadow-[0_6px_20px_rgba(120,80,20,0.08)]"}`}
    >
      {nyTitle && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img data-testid="result-title-bg" src="/images/ny-title.webp" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-hanok-cream/75 via-hanok-cream/25 to-hanok-cream/0" />
        </>
      )}
      <h3 id="intake-title" className={`relative font-cute text-[25px] sm:text-[28px] font-normal leading-tight break-keep ${luxe ? "text-[#fbf3de]" : "text-hanok-brown"}`}>
        {compat && resultPartner ? `${josa(nickname?.trim() ? `${nickname.trim()}님` : "나", "과/와")} ${resultPartner.name}의 궁합♥` : monthTitle || (situation ? target.fortune : "") || todayTitle || `${viewName?.trim() ? (luxe ? `${viewName.trim()}님의` : possessive(viewName)) : subject ? "" : "나의"} ${luxe ? "종합 사주 프리미엄 분석" : `${readingKind(target.fortune)} 해설`}`}
      </h3>
      {askInput && (
        <p
          data-testid="result-title-birth"
          className={`relative mx-auto mt-2.5 inline-block rounded-full px-3.5 py-1 text-[14px] font-bold tracking-tight ${luxe ? "border border-[#e6c887]/50 text-[#f6dfa8]" : "bg-hanok-cream text-hanok-brown ring-1 ring-hanok-amber"}`}
        >
          {compat && resultPartner ? `나 ${birthSummary(askInput)}` : birthSummary(askInput)}
        </p>
      )}
      {compat && resultPartner && (
        <p data-testid="result-title-partner" className="mx-auto mt-1.5 block w-fit rounded-full bg-hanok-cream px-3.5 py-1 text-[14px] font-bold tracking-tight text-hanok-brown ring-1 ring-hanok-amber">
          {`${resultPartner.name} ${birthSummary(resultPartner.birth)}`}
        </p>
      )}
    </div>
  );
  // 궁합 결과 화면에서는 가격 알약을 숨겨요. (입력 단계에서는 그대로 보여요)
  const hidePriceTag = compat && phase === "result";
  const header = hidePriceTag ? null : (
    <div className="text-center mb-4">
      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${luxe ? "border border-[#e6c887]/50 text-[#e6c887]" : "bg-hanok-line/50 text-hanok-brown"}`}>
        {target.fortune} · {target.price}
      </span>
    </div>
  );

  // 로딩 중에는 장면이 팝업 안을 가득 채워요. (일반은 밤하늘, 프리미엄은 보랏빛 밤 + 금박)
  const fullLoading = phase === "loading";
  return (
    <ModalShell
      labelId="intake-title"
      panelClass={`max-w-md ${luxe ? "min-[560px]:max-w-[620px] md:max-w-[800px]" : ""} ${fullLoading ? "p-0 overflow-hidden" : "p-5 sm:p-6 max-h-[90vh] overflow-y-auto"} ${luxe ? "border border-[#e6c887]/40" : "border-2 border-hanok-line"}`}
      onClose={onClose}
      closeOnOverlay={false}
      luxe={luxe}
    >
      {!fullLoading && <CloseButton onClose={onClose} luxe={luxe} />}
      {resultTitle || (
        <h3 id="intake-title" className="sr-only">
          생년월일시 입력
        </h3>
      )}
      {todayTopic && phase === "result" && chart && premiumReport && askInput && <TopicTodayCard chart={chart} birth={askInput} topic={todayTopic} dayKey={todayDay} />}
      {!luxe && !fullLoading && header}

      {phase === "loading" && (
        <div role="status" className={fullLoading ? "text-center" : "py-10 text-center"}>
          <LoadingBar done={loadDone} animal={loadingAnimal} premium={target.premium === true && !compat} newYear video={loadingVideoFor(target.fortune)} label={`${target.fortune} · ${target.price}`} onClose={onClose} />
        </div>
      )}

      {phase === "result" && chart && (
        <div data-testid="intake-result" data-no-click-fx="" className="result-reveal relative">
          <ResultBurst luxe={luxe} />
          {monthKey || situation ? (
            <>
              {monthKey ? (
                <MonthCard chart={chart} monthKey={monthKey} chat={dailyChat} pick={monthPick} />
              ) : (
                situation && <SituationCard chart={chart} situation={situation} dayKey={todayDay} chat={dailyChat} />
              )}
              {loggedIn && premiumReport && (
                <VaultSaveBar autoSave={saveVault} ready snapshot={{ topic: target.fortune, premium: false, report: premiumReport, reading: null, kkotgeoji: null, reason: null, note: birthNote, pick: monthPick }} />
              )}
              <KakaoChannelCard />
            </>
          ) : premiumReport ? (
            <>
              {/* 1) 한 줄 결론(카드 틀 없이 글자로) */}
              {/* 프리미엄 책에서는 한 줄 결론을 맨 위가 아니라 20쪽 사주서의 마지막 쪽 끝에 둬. */}
              {!storyMode && !bookMode && <ResultHero report={premiumReport} aiQuote={reading?.kkotgeoji ?? null} luxe={luxe} />}

              {loggedIn && (
                <VaultSaveBar
                  luxe={luxe}
                  autoSave={saveVault}
                  onStatus={setVaultStatus}
                  ready={!restPending}
                  snapshot={{ topic: target.fortune, premium: target.premium === true && !compat, report: premiumReport, reading, kkotgeoji: reading?.kkotgeoji ?? null, reason: reading?.reason ?? null, story: reading?.story ?? null, folds: reading?.folds ?? null, heads: reading?.heads ?? null, note: birthNote }}
                />
              )}

              {!target.premium && (
                <TopChatEntry
                  fortune={target.fortune}
                  vault={vaultStatus === "saved" ? "saved" : vaultStatus === "saving" ? "saving" : "none"}
                  chat={storyMode && askInput ? { kind: "reading", summary: summarizeReport(premiumReport), birth: askInput, name: viewName?.trim() || null, ...(!compat && (subject !== null || newPerson) ? { other: true as const } : {}), ...(isStudy ? { topic: "study" as const } : {}) } : null}
                />
              )}

              {birthNote && (
                <p data-testid="birth-adjust-note" className={`mt-4 p-3 rounded-2xl border text-xs leading-relaxed ${luxe ? "bg-white/[0.04] border-[#e6c887]/25 text-[#e8dfca]/80" : "bg-hanok-sand border-hanok-line/70 text-hanok-text"}`}>
                  {birthNote.split("\n").map((l) => (
                    <span key={l} className="block">
                      {l}
                    </span>
                  ))}
                </p>
              )}

              {aiGated && <AiNotice dark={luxe} gated={aiGated} />}
              {readingAbnormal && !bookMode && (
                <AbnormalBanner dark={luxe} onRetry={() => { void submit(); }} />
              )}

              {!bookMode && <div className="mt-3"><SajuGuide dark={luxe} /></div>}

              {storyMode ? (
                <>
                  {/* 2) 이야기 순서: 내 정보·고민 → 네 기둥 → 한마디로 → 접어 둔 풀이 → 도리의 쪽지 */}
                  {todayTopic && (
                    <div data-testid="topic-base" className="mb-3 mt-4 border-t-2 border-[#f0e0bb] pt-3">
                      <p className="text-[15px] font-extrabold text-hanok-ink">변하지 않는 내 바탕</p>
                      <p className="mt-0.5 text-xs font-semibold text-hanok-muted">타고난 성향이야. 아래 내용은 다음에 뽑아도 비슷해.</p>
                    </div>
                  )}
                  <div data-testid="premium-result">
                    {compat && premiumReport.compat ? (
                      <CompatStory report={premiumReport} intro={null} partnerName={resultPartner?.name ?? "상대"} name={nickname} shareInCard
                        lastWord={<><ResultHero report={premiumReport} aiQuote={premiumReport.compat?.ai?.last ?? null} luxe={false} hideLucky /><ResultShareCard report={premiumReport} aiQuote={premiumReport.compat?.ai?.last ?? null} shareNames={{ me: nickname, partner: resultPartner?.name ?? null }} reading={reading} /><InviteNudge /></>}
                        closing={premiumReport.compat ? <CompatAsk compat={premiumReport.compat} /> : undefined}
                      />
                    ) : (
                      <StoryReport report={premiumReport} reading={reading} intro={null} name={subject ? (subject.name ?? "") : nickname}
                        lastWord={<><ResultHero report={premiumReport} aiQuote={reading?.kkotgeoji ?? null} luxe={false} hideLucky /><ResultShareCard report={premiumReport} aiQuote={reading?.kkotgeoji ?? null} reading={reading} /><InviteNudge /></>}
                        closing={askInput ? <AskChips input={askInput} luxe={false} topic={isStudy ? "study" : target.fortune} hideTitle /> : undefined}
                        chatBelow={Boolean(askInput)}
                      />
                    )}
                  </div>
                </>
              ) : (
                <>
                  {/* 2) 오늘 도리의 풀이 → 주제별 맞춤 분석 + 사주 리포트 */}
                  {/* 프리미엄 결과에서는 500원 풀이와 겹치는 "오늘 도리의 풀이"를 빼고 20쪽 사주서로 바로 이어가. */}
                  {reading && !luxe && <ReadingCard reading={reading} luxe={luxe} />}

                  <div data-testid="premium-result" className="mt-6">
                    <ManseReport report={premiumReport} onRetry={retryBody ? retryPremium : undefined} hideHeadline flush={luxe} finale={bookMode ? <><ResultHero report={premiumReport} aiQuote={reading?.kkotgeoji ?? null} luxe /><ResultShareCard report={premiumReport} aiQuote={reading?.kkotgeoji ?? null} reading={reading} /></> : undefined} />
                  </div>

                </>
              )}

              {!target.premium && (
                <NextSteps
                  fortune={target.fortune}
                  chat={storyMode && askInput ? { kind: "reading", summary: summarizeReport(premiumReport), birth: askInput, name: viewName?.trim() || null, ...(!compat && (subject !== null || newPerson) ? { other: true as const } : {}), ...(isStudy ? { topic: "study" as const } : {}) } : null}
                />
              )}
              <KakaoChannelCard />
            </>
          ) : (
            <>
              <p role="status" data-testid="premium-error" className="p-4 rounded-2xl bg-hanok-sand border border-hanok-line text-center text-sm text-hanok-brown">
                {premiumError ?? "사주 리포트를 불러오지 못했어."}
              </p>
              {reading?.kkotgeoji && (
                <p data-testid="reading-quote" className="mt-3 p-4 rounded-2xl bg-hanok-sand/60 border border-hanok-line/70 text-center text-sm text-hanok-ink leading-relaxed">
                  {reading.kkotgeoji}
                </p>
              )}
              {!reading && readingStatus !== "unavailable" && (
                <p data-testid="reading-missing" className="mt-3 text-center text-xs text-hanok-muted">
                  도리가 잠깐 물놀이하러 갔어. 잠시 뒤에 다시 뽑아볼래?
                </p>
              )}
            </>
          )}

          {!premiumReport && (
          <details className="mt-4 rounded-2xl border border-hanok-line p-3">
            <summary className="cursor-pointer text-xs font-bold text-hanok-text">내 사주 네 기둥 보기</summary>
            <p className="text-[11px] text-hanok-muted text-center mt-2">
              양력 {chart.solarDate.year}.{chart.solarDate.month}.{chart.solarDate.day}
            </p>
            <table className="w-full mt-2 text-center border-collapse">
              <thead>
                <tr className="text-xs text-hanok-muted">
                  <th className="pb-1.5 font-semibold">시</th>
                  <th className="pb-1.5 font-semibold">일</th>
                  <th className="pb-1.5 font-semibold">월</th>
                  <th className="pb-1.5 font-semibold">연</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <PillarCell pillar={chart.hour} />
                  <PillarCell pillar={chart.day} />
                  <PillarCell pillar={chart.month} />
                  <PillarCell pillar={chart.year} />
                </tr>
              </tbody>
            </table>
            {chart.uncertainPillars.length > 0 && (
              <p className="mt-3 text-[11px] text-hanok-brown">
                이 날은 절기가 바뀌는 날이라, 태어난 시간을 알아야 연·월 기둥이 정확해져.
              </p>
            )}
            {chart.warnings.map((w) => (
              <p key={w} className="mt-2 text-[11px] text-hanok-brown">
                {w}
              </p>
            ))}
          </details>
          )}

          {phase === "result" && premiumReport && (
            <AdminCopyResult report={premiumReport} reading={reading} topic={target.fortune} name={viewName?.trim() || null} partnerName={compat ? resultPartner?.name ?? null : null} />
          )}

          {phase === "result" && premiumReport && askInput && !(storyMode && !compat) && !monthKey && !situation && (
            <div className="mt-6 text-center">
              <p data-testid="chat-guide" className={`mb-3 text-[13.5px] leading-relaxed ${luxe ? "text-[#e8dfca]/85" : "text-hanok-text"}`}>
                혹시 이번 장을 읽다가 조금 더 궁금하거나, 자잘하게라도 물어보고 싶은 게 있으면 도란톡으로 와~
              </p>
              <ChatEntry
                luxe={luxe}
                trackAs="result_chat"
                ctx={{
                  kind: compat && premiumReport.compat ? "compat" : "reading",
                  summary: summarizeReport(premiumReport),
                  birth: askInput,
                  ...(compat && resultPartner ? { partnerBirth: resultPartner.birth, partnerName: resultPartner.name } : {}),
                  name: viewName?.trim() || null,
                  ...(!compat && (subject !== null || newPerson) ? { other: true as const } : {}),
                  ...(isStudy ? { topic: "study" as const } : {}),
                  ...(luxe ? { premium: true as const } : {}),
                }}
              />
            </div>
          )}

          {!loggedIn && (
            <div data-testid="login-nudge-result" className={`mt-4 rounded-2xl border px-4 py-3 text-center ${luxe ? "bg-white/[0.04] border-[#e6c887]/30" : "bg-hanok-sand border-hanok-line"}`}>
              <p className={`text-xs font-bold ${luxe ? "text-[#f3e7c9]" : "text-hanok-ink"}`}>❄️ {LOGIN_NUDGE}</p>
              {onRequestLogin && (
                <button type="button" onClick={onRequestLogin} className={`mt-1.5 text-[11px] font-bold underline underline-offset-2 ${luxe ? "text-[#e6c887]" : "text-hanok-brown"}`}>
                  로그인하러 가기
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            data-testid="close-result"
            className={`mt-3 w-full py-2 text-xs font-bold transition-colors ${luxe ? "text-[#e6c887]/70 hover:text-[#e6c887]" : "text-hanok-muted hover:text-hanok-text"}`}
          >
            닫기
          </button>
        </div>
      )}

      {phase === "form" && whoOpen && (
        <WhoPicker
          face={{ fortune: target.fortune, premium: target.premium }}
          me={savedProfile ? { name: nickname?.trim() ?? "", summary: profileSummary(savedProfile) } : null}
          people={people}
          onMe={chooseMe}
          onPerson={choosePerson}
          onNew={chooseNew}
        />
      )}

      {phase === "form" && !whoOpen && (
        <form onSubmit={next} noValidate>
          {loggedIn && !compat && people.length > 0 && whoDone && (stepIndex === 0 || stepIndex === firstAfterMe) && (
            <button type="button" data-testid="who-again" onClick={() => setWhoDone(false)} className="mb-2 text-[11px] font-bold text-hanok-brown underline underline-offset-2">
              ← 다른 사람 고르기
            </button>
          )}
          <div
            role="progressbar"
            aria-label="입력 진행"
            aria-valuemin={1}
            aria-valuemax={steps.length}
            aria-valuenow={stepIndex + 1}
            className="h-1.5 rounded-full bg-hanok-line/50 overflow-hidden mb-1"
          >
            <div
              className="h-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber transition-all"
              style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }}
            />
          </div>
          <div className="text-[11px] text-hanok-muted text-right mb-3" data-testid="intake-step">
            {stepIndex + 1} / {steps.length}
          </div>

          <div className="flex items-start gap-2.5 mb-4">
            <DoriSpeaker fortune={target.fortune} premium={target.premium} />
            <p className="flex-1 rounded-2xl rounded-tl-sm bg-hanok-sand border border-hanok-line/70 px-3.5 py-2.5 text-sm text-hanok-ink">
              {step === "pdate" && partnerList ? "이번엔 궁합을 볼 상대방이야! 누구랑 볼까? 💞" : step === "concern" && monthly ? "이번 달에 제일 신경 쓰이는 게 뭐야? 골라주면 그 일에 좋은 날을 같이 봐줄게 ❄️" : BUBBLE[step]}
            </p>
          </div>

          {newPerson && !compat && stepIndex === 0 && (
            <div data-testid="other-who" className="mb-4 rounded-xl border border-hanok-line/70 bg-hanok-cream px-3 py-3 space-y-2">
              <p className="text-xs font-bold text-hanok-ink">이 사람은 누구야? <span className="font-normal text-hanok-muted">(선택)</span></p>
              <PersonNameFields relation={otherRel} nickname={otherNick} onRelation={setOtherRel} onNickname={setOtherNick} quick={["엄마", "아빠", "배우자", "연인", "자녀", "친구", "직장 동료"]} />
              <p className="text-[11px] text-hanok-muted">이름·별명을 적으면 풀이와 상담에서 그 이름으로 불러 줄게. 관계만 적으면 "엄마는 …"처럼 말해 줄게.</p>
            </div>
          )}

          {savedProfile && stepIndex >= firstAfterMe && step !== "pdate" && step !== "ptime" && step !== "pgender" && (
            <div data-testid="saved-profile" className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-hanok-sand border border-hanok-line/70 px-3 py-2">
              <span className="text-[11px] text-hanok-text leading-snug">
                <b className="text-hanok-brown">기억해 둔 정보</b>
                <br />
                {profileSummary(savedProfile)}
              </span>
              <button type="button" data-testid="edit-profile" onClick={() => setStepIndex(0)} className="shrink-0 text-[11px] font-bold text-hanok-brown underline underline-offset-2">
                수정하기
              </button>
            </div>
          )}

          {(step === "date" || step === "birth") && !loggedIn && (
            <div data-testid="login-nudge" className="mb-3 rounded-xl bg-hanok-sand border border-hanok-line px-3 py-2.5 text-center">
              <p className="text-[12px] font-bold text-hanok-ink leading-snug">❄️ {LOGIN_NUDGE}</p>
              {onRequestLogin && (
                <button type="button" data-testid="nudge-login" onClick={onRequestLogin} className="mt-1.5 text-[11px] font-bold text-hanok-brown underline underline-offset-2">
                  로그인하러 가기
                </button>
              )}
            </div>
          )}

          {step === "birth" && <CombinedBirthFields key={meKey} f={form} patch={update} />}
          {step === "mbti" && <MbtiPicker value={form.mbti} onChange={(v) => update({ mbti: v })} />}
          {(step === "date" || step === "time" || step === "gender") && <BirthStepFields kind={step} f={form} patch={update} />}
          {step === "pdate" && partnerList && <PartnerList people={people} onPick={pickPerson} onNew={() => setPartnerNew(true)} />}
          {step === "pdate" && !partnerList && loggedIn && people.length > 0 && (
            <button type="button" data-testid="partner-back-list" onClick={() => setPartnerNew(false)} className="mb-2 text-[11px] font-bold text-hanok-brown underline underline-offset-2">
              ‹ 기억해 둔 사람 목록으로
            </button>
          )}
          {step === "pdate" && <InvitePanel loggedIn={loggedIn} onRequestLogin={onRequestLogin} onTaken={takeInvited} />}
          {step === "pdate" && !loggedIn && (
            <p data-testid="people-nudge" className="mb-3 rounded-xl bg-hanok-sand border border-hanok-line px-3 py-2 text-center text-[11px] font-bold text-hanok-ink">
              ❄️ 로그인하면 상대방 정보를 기억해 두고, 다음에 눌러서 바로 고를 수 있어
            </p>
          )}
          {(step === "pdate" || step === "ptime" || step === "pgender") && !(step === "pdate" && partnerList) && (
            <BirthStepFields kind={step === "pdate" ? "date" : step === "ptime" ? "time" : "gender"} f={partner} patch={updatePartner} />
          )}

          {step === "concern" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[11px] text-hanok-muted">
                <span>{monthly ? "하나만 골라 줘 (건너뛰어도 돼)" : `최대 ${MAX_CONCERN_TAGS}개까지 고를 수 있어 (건너뛰어도 돼)`}</span>
                {!monthly && (
                  <span data-testid="concern-count" className="font-bold text-hanok-brown">
                    {form.concernTags.length}/{MAX_CONCERN_TAGS}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="요즘 고민 추천">
                {chipsForFortune(target.fortune).map((c) => {
                  const on = form.concernTags.includes(c.id);
                  const full = !monthly && !on && form.concernTags.length >= MAX_CONCERN_TAGS;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      data-testid={`concern-chip-${c.id}`}
                      aria-pressed={on}
                      aria-disabled={full}
                      onClick={() => toggleConcern(c.id)}
                      className={`px-3 py-2 rounded-full border text-xs font-bold transition-colors ${on ? CHOICE_ON : CHOICE_OFF} ${full ? "opacity-40" : ""}`}
                    >
                      <span aria-hidden="true">{c.emoji}</span> {c.label}
                    </button>
                  );
                })}
              </div>
              {!monthly && (
                <>
                  <div>
                    <label htmlFor="concern-text" className="block text-xs font-bold text-hanok-text mb-1">
                      직접 적고 싶다면 (선택)
                    </label>
                    <textarea
                      id="concern-text"
                      name="concernText"
                      rows={3}
                      maxLength={MAX_CONCERN_TEXT}
                      value={form.concernText}
                      onChange={(e) => update({ concernText: e.target.value })}
                      placeholder="예) 3년 다닌 회사를 옮길지 고민이야"
                      className={`${INPUT} resize-none`}
                    />
                    <div className="mt-1 text-right text-[10px] text-hanok-muted" data-testid="concern-text-count">
                      {form.concernText.length}/{MAX_CONCERN_TEXT}
                    </div>
                  </div>
                  <p className="text-[11px] text-hanok-muted leading-relaxed">
                    병원·약·투자 종목 같은 건 풀이에 쓰지 않아. 개인정보(이름·연락처 등)는 적지 말아 줘.
                  </p>
                </>
              )}
            </div>
          )}

          {step === "consent" && (
            <div className="space-y-3">
              <label className="flex items-center justify-between gap-3 text-xs text-hanok-text leading-relaxed">
                <span>
                  사주를 풀려면 생년월일이랑 성별{compat ? "(상대방 것도)" : ""}이 꼭 필요해! 태어난 시간·고민 내용을 적었다면 그것도 풀이에 쓰려고 해. 이 개인정보를 풀이에만 쓰려고 하는데 동의해 줄래?{" "}
                  (<a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-hanok-brown underline">개인정보처리방침 보기</a>)
                  {compat && (
                    <span className="mt-1 block text-[11px] text-hanok-muted">
                      상대방 정보는 궁합 계산에만 쓰고, 아래 선택에 동의하지 않으면 서버에 저장하지 않아.
                    </span>
                  )}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-hanok-line bg-hanok-sand px-3 py-1.5 text-[13px] font-bold text-hanok-brown">
                  <input
                    type="checkbox"
                    name="consent"
                    className="h-5 w-5"
                    checked={form.consent}
                    onChange={(e) => update({ consent: e.target.checked })}
                  />
                  동의함
                </span>
              </label>
              {!(loggedIn || buildConcern(form)) && <p className="text-[11px] text-hanok-muted">입력한 정보는 서버에 저장하지 않아.</p>}

              {loggedIn && !newPerson && !(savedProfile && sameBirth(savedProfile, buildBirthInput({ ...form, consent: true }))) && (
                <OptRow name="saveProfile" checked={saveProfile} onChange={(v) => { setSaveProfile(v); if (v) setSaveOther(false); }} pill="응">
                  도리가 내 생년월일시·성별을 기억해 둘까? 기억해 두면 다음부터 다시 안 적어도 돼서 편해. 로그인 창에서 언제든 지울 수 있고, 탈퇴하면 함께 삭제돼.
                </OptRow>
              )}

              {loggedIn && (
                <OptRow name="saveVault" checked={saveVault} onChange={setSaveVault} pill="응">
                  풀이를 내 보관함에 담아 둘까? 담아 두면 너가 언제든 (추가 비용 없이) 다시 볼 수 있어서 편리할 거야. 직접 지우거나 탈퇴하면 함께 삭제돼.
                </OptRow>
              )}

              {newPerson && !compat && loggedIn && people.length >= MAX_PEOPLE && (
                <p className="text-[11px] text-hanok-muted" data-testid="people-full">기억해 둔 사람이 가득 찼어(최대 {MAX_PEOPLE}명). 로그인 창에서 한 명을 지우면 이 사람도 기억해 둘 수 있어.</p>
              )}
              {newPerson && !compat && loggedIn && people.length < MAX_PEOPLE && (
                <div className="space-y-1.5">
                  <OptRow name="saveOther" checked={saveOther} onChange={setSaveOther} pill="응">
                    이 사람을 기억해 둘까? 생년월일시·성별과 위에 적은 이름·관계를 저장해서, 다음에 &ldquo;누구의 운세를 볼까?&rdquo;에서 눌러 바로 고를 수 있어. 체크하면 이 정보를 저장해도 되는 사람이라는 뜻이야. 로그인 창에서 언제든 지울 수 있고, 탈퇴하면 함께 삭제돼.
                  </OptRow>
                </div>
              )}

              {compat && loggedIn && !pickedPerson && !fromInvite && people.length < MAX_PEOPLE && (
                <div className="space-y-1.5">
                  <OptRow name="savePerson" checked={savePerson} onChange={setSavePerson} pill="응">
                    이 상대방의 생년월일시·성별도 기억해 둘까? 다음 궁합이나 운세를 볼 때 눌러서 바로 고를 수 있어서 편해. 로그인 창에서 언제든 지울 수 있고, 탈퇴하면 함께 삭제돼.
                  </OptRow>
                  {savePerson && (
                    <PersonNameFields relation={personRel} nickname={personNick} onRelation={setPersonRel} onNickname={setPersonNick} quick={["엄마", "아빠", "배우자", "연인", "자녀", "친구", "직장 동료"]} />
                  )}
                  {savePerson && <PersonOkCheck checked={personOk} onChange={setPersonOk} />}
                </div>
              )}

              {buildConcern(form) && (
                <OptRow name="shareConcern" checked={shareConcern} onChange={setShareConcern} pill="좋아">
                  적어 준 고민을 도유사주 품질 개선 통계에 써도 될까? 된다고 해 주면 도유사주가 더 좋아져서 더 나은 서비스로 돌려줄게. 생년월일은 빼고 나이대·성별만 저장할 거고, 탈퇴하면 삭제돼.
                </OptRow>
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="mt-3 text-xs font-bold text-hanok-err">
              {error}
            </p>
          )}
          {freeUsed && error && (
            <button type="button" onClick={() => setPayOpen(true)} className="mt-2 w-full rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-2.5 text-sm font-bold text-hanok-ink">
              {target.premium === true ? "조약돌 충전하고 보기" : "조약돌로 한 번 더 뽑기"}
            </button>
          )}
          {confirmOpen && wallet && (
            <SpendConfirm
              plan={spendPlan(wallet, readingCoinCost(target.premium === true, compat), target.premium === true)}
              onCancel={() => setConfirmOpen(false)}
              onConfirm={() => {
                setConfirmOpen(false);
                void submit();
              }}
              onCharge={() => {
                setConfirmOpen(false);
                setPayForReading(true);
                setPayOpen(true);
              }}
            />
          )}
          {payOpen && (
            <PurchaseModal
              preselect={target.premium === true && !compat ? "pack22" : "pack2"}
              resume={payForReading ? { fortune: target.fortune, price: target.price, premium: target.premium === true } : undefined}
              resumeTag={userTag}
              onClose={() => {
                setPayOpen(false);
                setPayForReading(false);
              }}
              onContinue={
                payForReading && wallet
                  ? () => {
                      // 조약돌 수가 새로 불러와질 때까지 잠깐 기다렸다가 소모 확인창을 열어요
                      setResume({ coins: wallet.coins });
                      setPayOpen(false);
                      setPayForReading(false);
                    }
                  : undefined
              }
            />
          )}

          {isLast && step === "consent" && (
            <div className="mt-4">
              <button
                type="button"
                data-testid="consent-all-go"
                onClick={agreeAllAndGo}
                className="w-full rounded-full border-[1.5px] border-hanok-amber bg-hanok-cream py-2.5 text-sm font-bold text-hanok-brown hover:bg-hanok-sand active:scale-[0.99]"
              >
                모두 동의하고 풀이 보기 ✧
              </button>
              <p className="mt-1.5 text-center text-[10.5px] text-hanok-muted">위의 선택 항목까지 모두 켜고 바로 시작해. 필수만 동의하려면 아래 &lsquo;풀이 보기&rsquo;를 눌러.</p>
            </div>
          )}
          <div className="mt-3 flex gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={back}
                className="px-4 py-2.5 rounded-full border border-hanok-line text-sm font-bold text-hanok-text hover:bg-hanok-sand"
              >
                이전
              </button>
            )}
            {!(step === "pdate" && partnerList) && <button
              type="submit"
              className="flex-1 py-2.5 rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber text-hanok-ink font-cute font-normal text-sm shadow-md hover:brightness-95 transition-colors"
            >
              {isLast ? "풀이 보기 ✧" : step === "concern" && form.concernTags.length === 0 && !form.concernText.trim() ? "건너뛰기" : step === "mbti" && !form.mbti ? "건너뛰기" : "다음"}
            </button>}
          </div>
        </form>
      )}
      {/* 창이 길어서 아래에 더 볼 내용이 있을 때만 보이는 안내(프리미엄 책에서는 보이지 않아요) */}
      {phase !== "loading" && !luxe && <ScrollHint luxe={luxe} label={phase === "result" ? "아래로 스크롤하면 사주 리포트가 더 있어" : "아래로 스크롤해 줘"} />}
    </ModalShell>
  );
}
