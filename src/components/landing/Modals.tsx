"use client";

import Icon from "@/components/Icon";
import LoginButtons from "./LoginButtons";
import SafeImage from "./SafeImage";
import { LOGO_IMAGE } from "./images";
import ReferralBox from "./ReferralBox";
import { getBrowserStorage } from "@/lib/drawCounter";
import { cleanRefCode, clearRef, readRef, saveRef } from "@/lib/referral";
import AddPersonForm from "./AddPersonForm";
import { profileSummary, type SavedProfile } from "@/lib/profile";
import { MAX_PEOPLE, type SavedPerson } from "@/lib/people";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LOGIN_RESULT_MESSAGE, type AuthUser, type LoginResult } from "./useAuth";

interface ShellProps {
  labelId: string;
  panelClass: string;
  onClose: () => void;
  /** false 로 두면 바깥을 눌러도 닫히지 않아요. (입력 중인 내용을 실수로 잃지 않게) */
  closeOnOverlay?: boolean;
  /** 프리미엄 결과처럼 미드나잇+골드 톤으로 보여줄 때 */
  luxe?: boolean;
  children: ReactNode;
}

/** 공통 모달 틀: 배경 클릭 / Esc 로 닫히고, 열릴 때 포커스를 옮겼다가 닫히면 되돌려줍니다. */
export function ModalShell({ labelId, panelClass, onClose, closeOnOverlay = true, luxe = false, children }: ShellProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  // 모달이 떠 있는 동안 뒤쪽 화면이 같이 스크롤되지 않게 잠가요.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overscroll-contain"
      onClick={closeOnOverlay ? onClose : undefined}
      data-testid="modal-overlay"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        tabIndex={-1}
        className={`relative w-full rounded-3xl shadow-2xl outline-none ${luxe ? "bg-gradient-to-b from-[#1d1a28] via-[#171520] to-[#12101a] text-[#f5efe0]" : "bg-hanok-cream"} ${panelClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export function CloseButton({ onClose, luxe = false }: { onClose: () => void; luxe?: boolean }) {
  // 안쪽이 스크롤돼도 닫기 버튼은 모달 오른쪽 위에 붙어 있도록, 높이 0 짜리 sticky 칸 안에 둬요.
  return (
    <div className="sticky top-0 z-30 h-0">
      <button
        onClick={onClose}
        type="button"
        aria-label="닫기"
        className={`absolute -top-1 -right-1 sm:-top-2 sm:-right-2 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm ${luxe ? "bg-[#12101a]/70 text-[#e6c887]/80 hover:text-[#e6c887]" : "bg-hanok-cream/80 text-hanok-muted hover:text-hanok-text"}`}
      >
        <Icon name="close" className="text-[20px]" />
      </button>
    </div>
  );
}

interface LoginModalProps {
  onClose: () => void;
  /** 비회원이 뽑기를 눌러서 열렸을 때 보여 주는 안내 한 줄 */
  reason?: string | null;
  user?: AuthUser | null;
  result?: LoginResult | null;
  onLogout?: () => void | Promise<void>;
  /** 회원 탈퇴. 성공하면 true */
  onWithdraw?: () => Promise<boolean>;
  /** 기억해 둔 생년월일시 (있을 때만 보여줘요) */
  profile?: SavedProfile | null;
  /** 기억해 둔 생년월일시 삭제. 성공하면 true */
  onDeleteProfile?: () => Promise<boolean>;
  /** 내 기억 정보를 고쳤을 때 화면 상태를 새 값으로 바꿔요 */
  onProfileChange?: (p: SavedProfile) => void;
}

/** "내 정보" 창의 한 줄짜리 항목 모양 */
const ROW_BOX = "rounded-2xl bg-hanok-sand border border-hanok-line/70 px-3 py-2.5 text-left";
const ROW_ACTION = "min-h-9 shrink-0 text-[12px] font-bold text-hanok-brown";

function RowIcon({ children }: { children: string }) {
  return (
    <span aria-hidden="true" className="w-6 shrink-0 text-center text-lg">
      {children}
    </span>
  );
}

/** 기억해 둔 다른 사람 목록과 지우기 (로그인 창 안에서). 하나도 없거나 기능이 꺼져 있으면 아무것도 안 보여요. */
function SavedPeopleBox() {
  const [people, setPeople] = useState<SavedPerson[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/people", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { people?: SavedPerson[]; enabled?: boolean } | null) => {
        if (alive && j && Array.isArray(j.people)) {
          setPeople(j.people);
          setEnabled(j.enabled !== false);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // 기능이 꺼져 있거나(표가 아직 없음) 불러오지 못했으면 아무것도 안 보여요.
  if (!enabled) return null;
  return (
    <div data-testid="saved-people-box" className={ROW_BOX}>
      <div className="flex items-center gap-2.5">
        <RowIcon>👨‍👩‍👧</RowIcon>
        <span className="min-w-0 flex-1">
          <b className="block text-[13px] text-hanok-ink">기억한 다른 사람</b>
          <span className="block truncate text-[11.5px] text-hanok-muted">{people.length === 0 ? "아직 없어" : `${people.length}명 · ${people.map((p) => p.label).join(", ")}`}</span>
        </span>
        {people.length === 0 ? (
          !adding && (
            <button type="button" data-testid="add-person" onClick={() => setAdding(true)} className={ROW_ACTION}>
              + 추가
            </button>
          )
        ) : (
          <button type="button" data-testid="toggle-people" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={ROW_ACTION}>
            {open ? "접기 ▴" : "보기 ▾"}
          </button>
        )}
      </div>
      {open && people.length > 0 && <ul className="mt-2 space-y-1.5">
        {people.map((p) => (
          <li key={p.id} className="text-xs text-hanok-text">
           {editingId === p.id ? (
            <AddPersonForm
              edit={p}
              onCancel={() => setEditingId(null)}
              onAdded={(np) => {
                setPeople((list) => list.map((x) => (x.id === np.id ? np : x)));
                setEditingId(null);
              }}
            />
           ) : (
           <div className="flex items-center justify-between gap-2">
            <span className="min-w-0">
              <b className="block truncate">{p.label}</b>
              <span className="block text-[11px] text-hanok-muted">{profileSummary(p.birth)}</span>
            </span>
            <span className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              data-testid="edit-person"
              onClick={() => {
                setAdding(false);
                setEditingId(p.id);
              }}
              className="shrink-0 text-[11px] font-bold text-hanok-brown underline underline-offset-2"
            >
              수정하기
            </button>
            <button
              type="button"
              data-testid="delete-person"
              disabled={busyId === p.id}
              onClick={async () => {
                setBusyId(p.id);
                setFailed(false);
                try {
                  const res = await fetch(`/api/people/${p.id}`, { method: "DELETE" });
                  if (res.ok) setPeople((list) => list.filter((x) => x.id !== p.id));
                  else setFailed(true);
                } catch {
                  setFailed(true);
                }
                setBusyId(null);
              }}
              className="shrink-0 text-[11px] text-hanok-muted underline underline-offset-2 hover:text-hanok-text disabled:opacity-50"
            >
              {busyId === p.id ? "지우는 중…" : "지우기"}
            </button>
            </span>
           </div>
           )}
          </li>
        ))}
      </ul>}
      {failed && (
        <p role="alert" className="text-[11px] font-bold text-hanok-brown mt-1 text-center">
          지우지 못했어. 잠시 뒤에 다시 시도해 줘.
        </p>
      )}
      {adding ? (
        <AddPersonForm
          onCancel={() => setAdding(false)}
          onAdded={(p) => {
            setPeople((list) => (list.some((x) => x.id === p.id) ? list : [p, ...list]));
            setAdding(false);
            setOpen(true);
          }}
        />
      ) : !open || people.length === 0 ? null : people.length < MAX_PEOPLE ? (
        <button
          type="button"
          data-testid="add-person"
          onClick={() => setAdding(true)}
          className="mt-2 w-full rounded-full border border-hanok-line bg-hanok-cream py-1.5 text-[11px] font-bold text-hanok-brown active:scale-95 transition-transform"
        >
          + 다른 사람 추가하기
        </button>
      ) : (
        <p className="mt-2 text-center text-[11px] text-hanok-muted">가득 찼어. (최대 {MAX_PEOPLE}명) 안 쓰는 사람을 지우면 새로 추가할 수 있어.</p>
      )}
    </div>
  );
}

/** 로그인(가입) 전에 친구에게 받은 초대 코드를 미리 적어 두는 칸. 로그인하면 자동으로 적용돼요. */
function RefCodeEntry() {
  const [saved, setSaved] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    setSaved(readRef(getBrowserStorage()));
  }, []);
  function save() {
    const code = cleanRefCode(input);
    if (!code) {
      setMsg("코드는 영문 대문자와 숫자 8자리야. 다시 확인해 줘.");
      return;
    }
    saveRef(getBrowserStorage(), code);
    setSaved(code);
    setInput("");
    setMsg(null);
  }
  return (
    <details data-testid="ref-entry" open={saved !== null} className="mb-3 rounded-[22px] border border-dashed border-hanok-amber/70 bg-hanok-cream px-4 py-2.5 text-left">
      <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-bold text-hanok-brown">
        <span>🎁 친구에게 받은 초대 코드가 있나요? (선택)</span>
        <span aria-hidden="true">›</span>
      </summary>
      {saved ? (
        <div className="mt-2">
          <p data-testid="ref-entry-saved" className="text-[11.5px] leading-relaxed text-hanok-ink">
            초대 코드 <b className="font-mono tracking-widest">{saved}</b>를 저장해 뒀어. 아래에서 가입하고 첫 풀이를 마치면 두 분 모두 조약돌 2개를 받아 🎁
          </p>
          <button
            type="button"
            onClick={() => {
              clearRef(getBrowserStorage());
              setSaved(null);
            }}
            className="mt-1 text-[11px] text-hanok-brown underline"
          >
            코드 지우기
          </button>
        </div>
      ) : (
        <div className="mt-2">
          <div className="flex items-center gap-2">
            <input
              value={input}
              onChange={(e) => {
                setInput(e.target.value.toUpperCase());
                setMsg(null);
              }}
              maxLength={12}
              placeholder="예: C8C4F7C9"
              aria-label="친구에게 받은 초대 코드"
              className="min-w-0 flex-1 rounded-lg border border-hanok-line bg-hanok-cream px-3 py-1.5 font-mono text-sm uppercase tracking-widest"
            />
            <button type="button" onClick={save} disabled={input.trim().length === 0} className="rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber px-3 py-1.5 text-xs font-bold text-hanok-ink disabled:opacity-50">
              저장
            </button>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-hanok-brown">코드를 적어 두고 아래에서 가입하면 자동으로 적용돼.</p>
          {msg && <p role="status" className="mt-1 text-[11px] text-rose-600">{msg}</p>}
        </div>
      )}
    </details>
  );
}

export function LoginModal({ onClose, reason = null, user = null, result = null, onLogout, onWithdraw, profile = null, onDeleteProfile, onProfileChange }: LoginModalProps) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileError, setProfileError] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState(false);

  return (
    <ModalShell labelId="login-title" panelClass="max-w-sm p-6 sm:p-7 border border-hanok-line max-h-[90dvh] overflow-y-auto overscroll-contain" onClose={onClose}>
      <CloseButton onClose={onClose} />
      {user ? (
        <div className="mb-3 flex items-center gap-2.5 pr-9">
          <div className="h-11 w-11 shrink-0">
            <SafeImage src={LOGO_IMAGE} alt="도유사주 로고" className="h-full w-full object-contain" fallback="🦦" fallbackClass="text-2xl" />
          </div>
          <div className="min-w-0">
            <h4 id="login-title" className="font-cute font-normal text-lg leading-tight text-hanok-ink">
              내 정보
            </h4>
            <p className="truncate text-xs text-hanok-muted">{user.nickname ? `${user.nickname}님, ` : ""}로그인되어 있어.</p>
          </div>
        </div>
      ) : (
        <div className="text-center mb-5">
          <div className="w-[72px] h-[72px] flex items-center justify-center mx-auto mb-3 overflow-hidden rounded-[20px] shadow-sm">
            <SafeImage src={LOGO_IMAGE} alt="도유사주 로고" className="w-full h-full object-contain" fallback="🦦" fallbackClass="text-3xl" />
          </div>
          <h4 id="login-title" className="font-cute font-normal text-xl text-hanok-ink">
            도유사주 로그인
          </h4>
          {reason && <p className="mt-1.5 whitespace-pre-line text-xs text-hanok-muted">{reason}</p>}
          <p className="mt-1.5 text-[13px] text-hanok-text">
            간편 가입하고 매일 첫 1회 <b className="font-bold text-hanok-amber">무료</b> 뽑기 챙겨!
          </p>
        </div>
      )}

      {user ? (
        <div className="flex flex-col gap-2 mb-1">
          {profile && onDeleteProfile && (
            <div data-testid="saved-profile-box" className={ROW_BOX}>
              <div className="flex items-center gap-2.5">
                <RowIcon>🧑</RowIcon>
                <span className="min-w-0 flex-1">
                  <b className="block text-[13px] text-hanok-ink">내 사주 정보</b>
                  <span className="block text-[11.5px] text-hanok-muted">{profileSummary(profile)}</span>
                </span>
                {onProfileChange && !editingProfile && (
                  <button type="button" data-testid="edit-my-profile" onClick={() => setEditingProfile(true)} className={ROW_ACTION}>
                    수정 ›
                  </button>
                )}
              </div>
              {editingProfile && onProfileChange && (
                <AddPersonForm
                  edit={{ id: "me", label: "", birth: profile }}
                  onCancel={() => setEditingProfile(false)}
                  onAdded={(np) => {
                    onProfileChange(np.birth);
                    setEditingProfile(false);
                  }}
                />
              )}
              {/* 지우기는 수정 화면 안에 둬요. (수정할 수 없는 화면에서는 바로 보여요) */}
              {(editingProfile || !onProfileChange) && (
                <>
                {profileError && (
                  <p role="alert" className="text-[11px] font-bold text-hanok-brown mt-1">
                    지우지 못했어. 잠시 뒤에 다시 시도해 줘.
                  </p>
                )}
                <button
                  type="button"
                  data-testid="delete-profile"
                  disabled={profileBusy}
                  onClick={async () => {
                    setProfileBusy(true);
                    setProfileError(false);
                    const done = await onDeleteProfile();
                    setProfileBusy(false);
                    if (!done) setProfileError(true);
                  }}
                  className="mt-1.5 block w-full text-center text-[11px] text-hanok-muted underline underline-offset-2 hover:text-hanok-text disabled:opacity-50"
                >
                  {profileBusy ? "지우는 중…" : "기억한 정보 지우기"}
                </button>
                </>
              )}
            </div>
          )}
          <SavedPeopleBox />
          <a href="/vault" data-testid="open-vault" className={`${ROW_BOX} flex items-center gap-2.5 hover:bg-hanok-line/50`}>
            <RowIcon>📚</RowIcon>
            <span className="min-w-0 flex-1">
              <b className="block text-[13px] text-hanok-ink">내 보관함</b>
              <span className="block text-[11.5px] text-hanok-muted">봤던 풀이 다시 보기</span>
            </span>
            <span aria-hidden="true" className={ROW_ACTION + " flex items-center"}>›</span>
          </a>
          <ReferralBox />
          <div className="flex justify-center gap-6 pt-1">
            <button
              onClick={async () => {
                await onLogout?.();
                onClose();
              }}
              type="button"
              className="min-h-9 text-xs text-hanok-muted underline underline-offset-2 hover:text-hanok-text"
            >
              로그아웃
            </button>
            {onWithdraw && !confirmWithdraw && (
              <button onClick={() => setConfirmWithdraw(true)} type="button" className="min-h-9 text-xs text-hanok-muted underline underline-offset-2 hover:text-hanok-text">
                회원 탈퇴
              </button>
            )}
          </div>
          {onWithdraw && confirmWithdraw && (
            <div role="group" aria-label="회원 탈퇴 확인" className="rounded-2xl bg-hanok-sand border border-hanok-line p-3 text-center">
              <p className="text-xs font-bold text-hanok-ink">정말 탈퇴할까?</p>
              <p className="text-[11px] text-hanok-text mt-1">
                저장된 회원 정보(회원번호·닉네임), 뽑기 기록, 기억해 둔 생년월일시, 동의해서 남긴 고민 통계, 로그인해서 남긴 후기가 모두 삭제되고 되돌릴 수 없어.
              </p>
              {withdrawError && (
                <p role="alert" className="text-[11px] font-bold text-hanok-brown mt-1">
                  탈퇴 처리에 실패했어. 잠시 뒤에 다시 시도해 줘.
                </p>
              )}
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  disabled={withdrawing}
                  onClick={() => {
                    setConfirmWithdraw(false);
                    setWithdrawError(false);
                  }}
                  className="flex-1 py-2 rounded-full bg-hanok-cream border border-hanok-line text-xs font-bold text-hanok-text"
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={withdrawing}
                  onClick={async () => {
                    setWithdrawing(true);
                    setWithdrawError(false);
                    const ok = await onWithdraw();
                    setWithdrawing(false);
                    if (ok) onClose();
                    else setWithdrawError(true);
                  }}
                  className="flex-1 py-2 rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber text-hanok-ink text-xs font-bold disabled:opacity-60"
                >
                  {withdrawing ? "처리 중…" : "탈퇴하기"}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          <LoginButtons className="flex flex-col gap-3 mb-4" />
          <RefCodeEntry />
        </>
      )}

      {result && (
        <p role="status" className="text-center text-xs font-bold text-hanok-brown mb-2">
          {LOGIN_RESULT_MESSAGE[result]}
        </p>
      )}

      {!user && (
        <p className="text-center text-[10.5px] leading-relaxed text-hanok-muted mb-1">
          로그인하면 카카오·네이버 계정의 고유번호와 닉네임(이름)만 받아요.{" "}
          <a href="/privacy" className="underline underline-offset-2">
            개인정보처리방침 ›
          </a>
        </p>
      )}
    </ModalShell>
  );
}
