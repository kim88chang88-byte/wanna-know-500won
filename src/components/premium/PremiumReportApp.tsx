"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { PremiumErrorBody, PremiumReportView } from "@/lib/premium/types";
import type { BirthInput } from "@/lib/saju/types";
import BirthTimeSelect from "@/components/BirthTimeSelect";
import { dateTextToFields, EMPTY_FORM, formatDateInput, validateStep } from "@/lib/intake";
import { track } from "@/lib/track";
import ManseReport from "./ManseReport";
import AiNotice from "./AiNotice";
import { profileToForm, type SavedProfile } from "@/lib/profile";
import { conclusionOf, fetchPartnerImage, fetchRestChapters, mergeChapters } from "@/lib/premium/mergeChapters";

const field = "w-full rounded-2xl border border-[#e6c887]/30 bg-white/[0.05] px-4 py-3 text-base text-[#fbf3de] [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-[#e6c887]/50";
const seg = (active: boolean) =>
  `flex-1 rounded-full py-2.5 text-sm font-bold border transition-colors ${active ? "bg-[#e6c887] text-[#2a1a0e] border-[#e6c887]" : "bg-transparent text-[#e6c887] border-[#e6c887]/40"}`;

const STAGES = [
  { at: 0, text: "내 사주 여덟 글자를 세우는 중" },
  { at: 35, text: "오행의 균형을 살펴보는 중" },
  { at: 75, text: "거의 다 됐어" },
];

/** 미리보기를 만드는 동안(3초 안팎)의 진행 막대. 그림·챕터 목록 없이 막대와 문구 한 줄만 보여요. */
function PremiumProgress() {
  const [pct, setPct] = useState(3);
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => {
      const t = (Date.now() - start) / 1000;
      setSec(t);
      setPct(Math.max(3, Math.min(94, 94 * (1 - Math.exp(-t / 1.4)))));
    }, 100);
    return () => clearInterval(id);
  }, []);
  const stage = [...STAGES].reverse().find((x) => pct >= x.at) ?? STAGES[0];
  return (
    <div data-testid="premium-progress" className="mt-4">
      <div role="progressbar" aria-label="미리보기 진행" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} className="h-2.5 rounded-full bg-hanok-cream/10 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-[#f0d9a0] to-[#d3ac62] transition-[width] duration-100 ease-out" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-center text-xs text-[#e8dfca]/80">
        {stage.text} · {Math.round(pct)}%
      </p>
      <span className="sr-only">{Math.floor(sec)}초 경과</span>
    </div>
  );
}

export default function PremiumReportApp() {
  const [aiNotice, setAiNotice] = useState(false);
  const [aiGated, setAiGated] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [timeUnknown, setTimeUnknown] = useState(false);
  const [isFemale, setIsFemale] = useState<boolean | null>(null);
  const [isLunar, setIsLunar] = useState(false);
  const [isLeap, setIsLeap] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sample, setSample] = useState<PremiumReportView | null>(null);
  const [sampleBusy, setSampleBusy] = useState(false);
  const [sampleErr, setSampleErr] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState<"date" | "gender" | "time" | null>(null);
  const [report, setReport] = useState<PremiumReportView | null>(null);
  const [remembered, setRemembered] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);

  // 로그인했고 "기억해 주세요"로 저장한 내 정보가 있으면 미리 채워 둬요. (바꾸고 싶으면 그대로 고치면 돼요)
  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { loggedIn?: boolean; profile?: SavedProfile | null } | null) => {
        if (!alive || !d?.loggedIn || !d.profile) return;
        const f = profileToForm(d.profile);
        const lunar = f.calendar === "lunar";
        const pad = (n: number) => String(n).padStart(2, "0");
        setDate(lunar ? `${String(d.profile.year).padStart(4, "0")}-${pad(d.profile.month)}-${pad(d.profile.day)}` : f.solarDate);
        setIsLunar(lunar);
        setIsLeap(f.isLeapMonth);
        setIsFemale(f.gender === "female");
        setTimeUnknown(!f.timeKnown);
        setTime(f.time);
        setRemembered(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // 풀이를 만드는 동안 진행 막대가 화면 안에 보이게 해요.
  useEffect(() => {
    if (busy) progressRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [busy]);

  // 리포트가 뜨면 맨 위부터 읽게 해요. (풀이를 만드는 동안 아래쪽 진행 막대로 내려가 있어서, 그대로 두면 리포트가 맨 아래 위치에서 시작해요)
  const wrapRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const shown = useRef(false);
  const hasReport = report !== null;
  useEffect(() => {
    if (shown.current === hasReport) return;
    shown.current = hasReport;
    const el = hasReport ? wrapRef.current : formRef.current;
    // 화면이 바뀐 직후 한 번, 이미지가 늦게 자리 잡은 뒤 한 번 더
    const go = () => el?.scrollIntoView?.({ block: "start", behavior: "auto" });
    go();
    const t = setTimeout(go, 250);
    return () => clearTimeout(t);
  }, [hasReport]);

  /** 가상 인물 샘플 사주서(두 장 통째로)를 서버에서 받아 와요. 실제 이용자 결과가 아니에요. */
  async function openSample() {
    if (sample) return setSample(null);
    setSampleBusy(true);
    setSampleErr(false);
    try {
      const res = await fetch("/api/premium", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sample: true }) });
      const json = (await res.json()) as { report?: PremiumReportView };
      if (!res.ok || !json.report) setSampleErr(true);
      else setSample(json.report);
    } catch {
      setSampleErr(true);
    } finally {
      setSampleBusy(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInvalid(null);
    // 빠진 칸으로 바로 데려가고, 그 칸 아래에 무엇이 문제인지 보여 줘요.
    const fail = (field: "date" | "gender" | "time", message: string) => {
      setInvalid(field);
      setError(message);
      const el = formRef.current?.querySelector<HTMLElement>(`[data-field="${field}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.querySelector<HTMLElement>("input, select, button")?.focus({ preventScroll: true });
    };
    const dateProblem = validateStep("date", { ...EMPTY_FORM, ...dateTextToFields(date, isLunar ? "lunar" : "solar") });
    if (dateProblem) return fail("date", date.length === 10 ? dateProblem : "생년월일 8자리를 입력해 줘. (예: 2000-01-01)");
    if (isFemale === null) return fail("gender", "성별을 골라 줘.");
    if (!timeUnknown && !time) return fail("time", "태어난 시간을 고르거나 '태어난 시간 모름'을 체크해 줘.");
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)!;
    const [hh, mm] = time.split(":").map(Number);
    const body: BirthInput = {
      year: Number(m[1]),
      month: Number(m[2]),
      day: Number(m[3]),
      hour: timeUnknown || Number.isNaN(hh) ? null : hh,
      minute: timeUnknown || Number.isNaN(mm) ? null : mm,
      calendar: isLunar ? "lunar" : "solar",
      isLeapMonth: isLunar && isLeap,
      gender: isFemale ? "female" : "male",
    };
    setBusy(true);
    try {
      // 미리보기는 서버가 AI 없이 바로 만들어요. 로딩 화면이 깜빡이듯 지나가지 않게 최소 3초는 보여 줘요.
      const minWait = new Promise<void>((r) => setTimeout(r, 3000));
      const res = await fetch("/api/premium", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, level: "full", preview: true, topic: "프리미엄 사주 원국 리포트" }) });
      await minWait;
      const json = (await res.json()) as { report?: PremiumReportView } & Partial<PremiumErrorBody>;
      if (!res.ok || !json.report) {
        setError(json.error ?? "리포트를 만들지 못했어. 잠시 뒤에 다시 시도해 줘.");
        return;
      }
      setReport(json.report);
      track("premium_preview");
      setAiNotice((json as { aiNotice?: boolean }).aiNotice === true);
      setAiGated((json as { aiGated?: boolean }).aiGated === true);
      // 나머지 장은 이어서 받아 와서 끼워 넣어요.
      if ((json as { pendingChapters?: string[] }).pendingChapters?.length) {
        const rest = { ...body, level: "full", topic: "프리미엄 사주 원국 리포트" };
        void fetchPartnerImage(rest).then((img) => { if (img) setReport((prev) => (prev ? { ...prev, partnerImage: img } : prev)); });
        void fetchRestChapters({ ...rest, conclusion: conclusionOf(json.report) }, undefined, (part) => setReport((prev) => (prev ? mergeChapters(prev, part) : prev))).then((rep) => {
          if (rep.aiNotice) setAiNotice(true);
        });
      }
    } catch {
      setError("네트워크 연결을 확인하고 다시 시도해 줘.");
    } finally {
      setBusy(false);
    }
  }

  const fieldError = (name: "date" | "gender" | "time") =>
    invalid === name && error ? (
      <p role="alert" data-testid="form-error" className="mt-2 rounded-2xl bg-rose-500/10 border border-rose-300/40 px-4 py-3 text-sm text-rose-200">
        {error}
      </p>
    ) : null;

  const sampleBlock = (
    <>
      <section data-testid="sample-book" className="rounded-2xl border border-dashed border-[#e6c887]/60 bg-[#e6c887]/[0.06] p-4">
          <p className="text-[15px] font-bold text-[#f0d9a0]">📖 샘플 사주서 보기 <span className="ml-1 rounded-full border border-[#e6c887]/70 px-2 py-0.5 text-[11px] font-bold">가상 인물 · 실제 이용자 아님</span></p>
          <p className="mt-1 text-[13.5px] leading-relaxed text-[#e8dfca]/80">프리미엄이 어느 정도 깊이인지 한눈에 볼 수 있게, 가상 인물 ‘달빛’의 재물운·연애운 두 장을 통째로 열어 뒀어. 내 결과가 아니라 예시야.</p>
          <button type="button" onClick={openSample} disabled={sampleBusy} className="mt-3 w-full rounded-full border border-[#e6c887]/60 py-2.5 text-[14px] font-bold text-[#f0d9a0] disabled:opacity-60 active:scale-95 transition-transform">
            {sampleBusy ? "샘플을 불러오는 중…" : sample ? "샘플 닫기" : "샘플 사주서 읽어 보기"}
          </button>
          {sampleErr && <p role="alert" className="mt-2 text-center text-[13px] text-rose-200">샘플을 불러오지 못했어. 잠시 뒤에 다시 눌러 줘.</p>}
        </section>

        {sample && (
          <div data-testid="sample-book-body" className="space-y-3">
            <p className="rounded-xl bg-[#e6c887]/10 px-3 py-2 text-center text-[13px] font-bold text-[#f0d9a0]">샘플 사주서 · 가상 인물 ‘달빛’ · 전체 20챕터 중 2개 장 공개</p>
            <ManseReport report={sample} />
          </div>
        )}
    </>
  );

  if (report) {
    return (
      <div ref={wrapRef} data-no-click-fx="" className="space-y-6 scroll-mt-4">
        {aiGated && <AiNotice dark gated={aiGated} />}
        <ManseReport report={report} previewBlur />
        {sampleBlock}
        <button type="button" onClick={() => setReport(null)} className="w-full rounded-full border border-[#e6c887]/40 py-3 text-sm font-bold text-[#e6c887]">
          다시 입력하기
        </button>
      </div>
    );
  }

  return (
    <>
    <form ref={formRef} onSubmit={onSubmit} onFocusCapture={() => track("premium_start")} onPointerDownCapture={() => track("premium_start")} noValidate className="scroll-mt-4 space-y-5 rounded-3xl bg-white/[0.04] border border-[#e6c887]/30 p-5 sm:p-7 shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
      {remembered && <p data-testid="remembered-note" className="rounded-2xl bg-[#e6c887]/10 border border-[#e6c887]/30 px-4 py-2.5 text-xs text-[#e8dfca]">기억해 둔 내 정보를 불러왔어. 바꾸고 싶으면 아래에서 고쳐 줘.</p>}
      <div data-field="date">
        <label htmlFor="birth-date" className="block text-sm font-bold text-[#e6c887] mb-1.5">
          생년월일
        </label>
        <input
          id="birth-date"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          name="birthDate"
          placeholder="예: 2000-01-01"
          maxLength={10}
          value={date}
          onChange={(e) => {
            setDate(formatDateInput(e.target.value));
            if (invalid === "date") setInvalid(null);
          }}
          aria-invalid={invalid === "date"}
          className={`${field} placeholder:text-[#fbf3de]/55 ${invalid === "date" ? "!border-rose-300" : ""}`}
        />
        <p className="mt-1.5 text-[13px] text-[#e8dfca]/80">숫자만 적어도 돼. (예: 20000101)</p>
        <div className="mt-2 flex gap-2" role="group" aria-label="음양력">
          <button type="button" aria-pressed={!isLunar} onClick={() => setIsLunar(false)} className={seg(!isLunar)}>
            양력
          </button>
          <button type="button" aria-pressed={isLunar} onClick={() => setIsLunar(true)} className={seg(isLunar)}>
            음력
          </button>
        </div>
        {isLunar && (
          <label className="mt-2 flex items-center gap-2 text-sm text-[#e8dfca]/80">
            <input type="checkbox" checked={isLeap} onChange={(e) => setIsLeap(e.target.checked)} className="h-4 w-4 accent-[#e6c887]" />
            윤달이야
          </label>
        )}
        {fieldError("date")}
      </div>

      <div data-field="gender">
        <span className="block text-sm font-bold text-[#e6c887] mb-1.5">성별</span>
        <div className="flex gap-2" role="group" aria-label="성별">
          <button type="button" aria-pressed={isFemale === true} onClick={() => setIsFemale(true)} className={seg(isFemale === true)}>
            여자
          </button>
          <button type="button" aria-pressed={isFemale === false} onClick={() => setIsFemale(false)} className={seg(isFemale === false)}>
            남자
          </button>
        </div>
        {isFemale === null && fieldError("gender")}
      </div>

      <div data-field="time">
        <BirthTimeSelect
          time={time}
          known={!timeUnknown}
          onChange={(n) => {
            setTime(n.time);
            setTimeUnknown(!n.known);
          }}
          selectClassName={field}
          labelClassName="text-sm font-bold text-[#e6c887]"
          noteClassName="text-[13px] leading-relaxed text-[#e8dfca]/80"
          checkClassName="text-sm text-[#e8dfca]/80"
        />
        {!timeUnknown && !time && fieldError("time")}
      </div>

      {error && !invalid && (
        <p role="alert" data-testid="form-error" className="rounded-2xl bg-rose-500/10 border border-rose-300/40 px-4 py-3 text-sm text-rose-200">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="w-full rounded-full bg-gradient-to-r from-[#f0d9a0] to-[#d3ac62] py-3.5 font-serifKr font-bold text-[#2a1a0e] shadow-md disabled:opacity-60 active:scale-95 transition-transform">
        {busy ? "미리보기를 만드는 중…" : "내 사주 리포트 무료로 보기"}
      </button>
      {busy && <div ref={progressRef}><PremiumProgress /></div>}
    </form>
    <div className="space-y-6">{sampleBlock}</div>
    </>
  );
}
