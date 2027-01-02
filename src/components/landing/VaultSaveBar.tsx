"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { READ_FIRST_VAULT_BODY, READ_FIRST_VAULT_GO } from "@/lib/readFirst";
import ReadFirstConfirm from "./ReadFirstConfirm";
import { getBrowserStorage } from "@/lib/drawCounter";
import { markVaultNew, pingNav } from "@/lib/navDots";
import { useEffect, useRef, useState } from "react";
import type { PremiumReportView } from "@/lib/premium/types";

export interface VaultSnapshotInput {
  topic: string;
  premium: boolean;
  report: PremiumReportView;
  /** 도리의 풀이 카드(AI 풀이 전체). 없으면 null */
  reading?: unknown;
  kkotgeoji: string | null;
  reason: string | null;
  story?: string | null;
  folds?: object | null;
  heads?: object | null;
  note: string | null;
  /** 월 운세에서 고른 고민 */
  pick?: string | null;
}

type Status = "idle" | "saving" | "saved" | "full" | "error";
export type VaultSaveStatus = Status;

/** 결과 화면의 "내 보관함에 저장" 줄. autoSave 면 결과가 뜰 때 한 번 저장하고, 아니면 버튼을 눌러 저장해요. */
/** 운명의 짝 그림(PNG 수백 KB)은 보관함에 그대로 넣기엔 커서, 작은 JPEG 로 줄여서 저장해요. 실패하면 그림 없이 저장해요. */
async function shrinkImage(src: string, maxW = 480): Promise<string | null> {
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const w = Math.min(maxW, img.naturalWidth);
    const h = Math.round((img.naturalHeight * w) / img.naturalWidth);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d")?.drawImage(img, 0, 0, w, h);
    const out = c.toDataURL("image/jpeg", 0.8);
    return out.startsWith("data:image/jpeg") ? out : null;
  } catch {
    return null;
  }
}

export function VaultSaveBar({ snapshot, autoSave, luxe = false, ready = true, onStatus }: { snapshot: VaultSnapshotInput; autoSave: boolean; luxe?: boolean; /** false 면 아직 풀이를 받는 중이라 자동 저장을 미뤄 */ ready?: boolean; /** 저장 상태가 바뀔 때 알려 줘요 (풀이 위쪽 상담 입구가 "보관함에 저장돼 있어"를 말해도 되는지 알아야 해요) */ onStatus?: (s: VaultSaveStatus) => void }) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const tried = useRef(false);
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    onStatus?.(status);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  async function save() {
    setStatus("saving");
    setMessage(null);
    try {
      let body = snapshot;
      const pi = snapshot.report.partnerImage;
      if (pi?.src) {
        // 서버에 저장된 그림은 주소만 보관함에 넣어요(이미 작아요). 직접 그린 그림(data:)만 줄여서 넣어요.
        const small = pi.src.startsWith("data:") ? await shrinkImage(pi.src) : pi.src;
        body = { ...snapshot, report: { ...snapshot.report, partnerImage: { ...pi, src: small } } };
      }
      const res = await fetch("/api/vault", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json().catch(() => null)) as { error?: string; code?: string } | null;
      if (res.ok) {
        markVaultNew(getBrowserStorage());
        pingNav();
        setStatus("saved");
      }
      else if (res.status === 409 && data?.code === "full") {
        setStatus("full");
        setMessage(data.error ?? null);
      } else {
        setStatus("error");
        setMessage(data?.error ?? "보관함에 저장하지 못했어.");
      }
    } catch {
      setStatus("error");
      setMessage("보관함에 저장하지 못했어. 인터넷 연결을 확인해 줘.");
    }
  }

  useEffect(() => {
    if (autoSave && ready && !tried.current) {
      tried.current = true;
      void save();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoSave, ready]);

  return (
    <div data-testid="vault-save-bar" className={`mt-4 flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs ${luxe ? "border-[#e6c887]/25 bg-white/[0.03]" : "border-hanok-line/70 bg-hanok-cream"}`}>
      <span className={`leading-snug ${luxe ? "text-[#efe7d3]" : "text-hanok-text"}`}>
        {status === "saved" && <>📚 내 보관함에 저장했어. 언제든 다시 볼 수 있어.</>}
        {status === "saving" && <>📚 보관함에 저장하는 중…</>}
        {status === "idle" && (autoSave && !ready ? <>📚 풀이를 끝까지 받으면 보관함에 자동으로 저장할게.</> : <>📚 이 풀이를 내 보관함에 넣어 둘까?</>)}
        {(status === "error" || status === "full") && <span className={luxe ? "text-[#f6dfa8]" : "text-hanok-brown"}>{message}</span>}
      </span>
      {status === "saved" ? (
        <Link
          href="/vault"
          data-testid="vault-go"
          // 바로 이동하지 않고, 풀이를 끝까지 읽었는지 먼저 물어요. (이동은 확인 창의 "보관함으로 이동하기"에서만)
          onClick={(e) => {
            e.preventDefault();
            setConfirm(true);
          }}
          className={`shrink-0 whitespace-nowrap rounded-full border-[1.5px] px-3 py-[7px] font-bold active:scale-95 ${luxe ? "border-[#e6c887] text-[#e6c887]" : "border-hanok-amber text-hanok-brown"}`}
        >
          보관함으로 이동 ›
        </Link>
      ) : (
        status !== "saving" &&
        status !== "full" && (
          <button type="button" onClick={() => void save()} className={`shrink-0 font-bold underline underline-offset-2 ${luxe ? "text-[#e6c887]" : "text-hanok-brown"}`}>
            {status === "error" ? "다시 저장" : "저장하기"}
          </button>
        )
      )}
      {confirm && <ReadFirstConfirm vault="saved" body={READ_FIRST_VAULT_BODY} goLabel={READ_FIRST_VAULT_GO} onStay={() => setConfirm(false)} onGo={() => router.push("/vault")} />}
    </div>
  );
}
