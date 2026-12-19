"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { getBrowserStorage } from "@/lib/drawCounter";
import { REF_REWARD, readMyCode, withRef } from "@/lib/referral";
import { siteHost, siteOrigin } from "@/lib/siteOrigin";
import { track } from "@/lib/track";

/*
 * 비로그인 미리보기(오늘의 한마디) 결과 아래의 공유 영역.
 * 카드에는 한마디 한 줄과 사이트 주소만 넣고, 생년월일·이름·일진은 넣지 않아요.
 * 공유 주소에는 utm_source=share 를 붙여서, 공유로 들어온 방문을 관리자 퍼널에서 따로 볼 수 있어요.
 */

const W = 540;
const H = 960;
const SERIF = `"Noto Serif KR", "Apple SD Gothic Neo", "Malgun Gothic", serif`;
const SANS = `"Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
const FACE = "/images/dori-face.webp";

/** 한 줄 한마디에서 따옴표·이모지 같은 꾸밈을 빼고 카드에 넣을 글만 남겨요. */
export function cardLine(line: string): string {
  return line.replace(/[\p{Extended_Pictographic}\uFE0F“”"]/gu, "").replace(/\s+/g, " ").trim();
}

/** 가로 폭에 맞춰 글자 단위로 줄을 나눠요(한글은 띄어쓰기 없이도 읽혀서 단어 경계를 우선해요). */
export function wrapLines(measure: (s: string) => number, text: string, maxW: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const word of text.split(" ")) {
    const next = cur ? `${cur} ${word}` : word;
    if (measure(next) <= maxW) {
      cur = next;
      continue;
    }
    if (cur) out.push(cur);
    if (measure(word) <= maxW) {
      cur = word;
      continue;
    }
    cur = "";
    for (const ch of word) {
      if (measure(cur + ch) > maxW && cur) {
        out.push(cur);
        cur = ch;
      } else cur += ch;
    }
  }
  if (cur) out.push(cur);
  return out;
}

export function shareUrl(origin: string, code: string | null): string {
  const base = withRef(origin, code);
  try {
    const u = new URL(base);
    u.searchParams.set("utm_source", "share");
    return u.toString();
  } catch {
    return base;
  }
}

export const SHARE_TEXT = "오늘 내 운세 한마디는 이거래요. 너도 생일만 넣으면 바로 나와요.";

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function draw(canvas: HTMLCanvasElement, line: string, host: string) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#FFF3D6");
  g.addColorStop(1, "#FFD9A0");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#E0A43C";
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  const face = await loadImage(FACE);
  if (face) {
    const s = 190;
    ctx.drawImage(face, (W - s) / 2, 120, s, s);
  }
  ctx.textAlign = "center";
  ctx.fillStyle = "#A8641A";
  ctx.font = `700 30px ${SANS}`;
  ctx.fillText("오늘 내 운세 한마디", W / 2, 400);

  ctx.fillStyle = "#3A2412";
  ctx.font = `700 40px ${SERIF}`;
  const lines = wrapLines((s) => ctx.measureText(s).width, cardLine(line), W - 140).slice(0, 6);
  const top = 480;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, top + i * 62));

  ctx.fillStyle = "#7A4A14";
  ctx.font = `600 26px ${SANS}`;
  ctx.fillText("생일만 넣으면 바로 나와요", W / 2, H - 150);
  ctx.font = `800 34px ${SANS}`;
  ctx.fillText(host, W / 2, H - 100);
}

type State = "idle" | "busy" | "done" | "copied" | "error";

export default function TeaserShare({ line }: { line: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<State>("idle");
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    setCode(readMyCode(getBrowserStorage()));
  }, []);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    let alive = true;
    setReady(false);
    draw(c, line, siteHost() || "doyusaju.com")
      .then(() => alive && setReady(true))
      .catch(() => alive && setReady(false));
    return () => {
      alive = false;
    };
  }, [line]);

  const url = () => shareUrl(siteOrigin() || "https://doyusaju.com", code);
  const caption = () => `${SHARE_TEXT} ${url()}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(caption());
      track("share_text");
      setState("copied");
    } catch {
      setState("error");
    }
  }

  async function sendText() {
    setState("busy");
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ text: SHARE_TEXT, url: url() });
        track("share_text");
        setState("done");
        return;
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        setState("idle");
        return;
      }
    }
    await copyLink();
  }

  async function saveImage() {
    const c = canvasRef.current;
    if (!c || !ready) return;
    setState("busy");
    void navigator.clipboard?.writeText(caption()).catch(() => undefined);
    try {
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (!blob) throw new Error("blob");
      const file = new File([blob], "doyusaju-today.png", { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        try {
          await nav.share({ files: [file], text: caption() });
          track("share_card");
          setState("done");
          return;
        } catch (e) {
          if (e instanceof DOMException && e.name === "AbortError") {
            setState("idle");
            return;
          }
        }
      }
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = "doyusaju-today.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 4000);
      track("share_card");
      setState("done");
    } catch {
      setState("error");
    }
  }

  const btn = "flex h-11 flex-1 items-center justify-center gap-1 rounded-2xl border border-[#f3d9a4]/80 bg-[#fff8ea] px-1 text-[12.5px] font-semibold text-[#7a4a14] transition active:scale-[0.98] disabled:opacity-60";
  const msg =
    state === "copied" ? "문구와 링크를 복사했어요. 붙여넣어 보내 보세요." :
    state === "done" ? "공유 창을 열었어요." :
    state === "error" ? "공유하지 못했어요. 링크 복사를 눌러 주세요." : "";

  return (
    <div data-testid="teaser-share" className="dori-pop mt-1 rounded-[22px] border border-[#f3d9a4]/80 bg-[#fff8ea] px-4 py-4 text-center">
      <p className="text-[13px] font-semibold text-[#6b5233]">친구에게도 오늘 한마디를 보내 줘 봐</p>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="오늘 내 운세 한마디 공유 카드"
        className={`mx-auto mt-3 w-40 rounded-2xl shadow-[0_8px_24px_rgba(58,36,18,0.22)] transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}
        style={{ aspectRatio: `${W} / ${H}`, height: "auto" }}
      />
      <p className="mt-2 text-[11.5px] text-[#8a6a3a]">생년월일·이름은 카드에 들어가지 않아요</p>
      <div className="mt-3 flex gap-2">
        <button type="button" data-testid="teaser-share-send" onClick={sendText} disabled={state === "busy"} className={btn}>
          <Icon name="chat_bubble" className="text-[16px]" />보내기
        </button>
        <button type="button" data-testid="teaser-share-save" onClick={saveImage} disabled={!ready || state === "busy"} className={btn}>
          <Icon name="download" className="text-[16px]" />이미지 저장
        </button>
        <button type="button" data-testid="teaser-share-copy" onClick={copyLink} className={btn}>
          <Icon name="link" className="text-[16px]" />링크 복사
        </button>
      </div>
      {msg && <p role="status" className="mt-2 text-[12px] font-semibold text-[#7a4a14]">{msg}</p>}
      <p data-testid="teaser-share-invite" className="mt-2 text-[11.5px] leading-relaxed text-[#8a6a3a] [word-break:keep-all]">
        {code
          ? `친구가 내 링크로 가입하고 첫 풀이를 마치면 두 사람 모두 조약돌 ${REF_REWARD}개를 받아요.`
          : `로그인하면 내 초대 링크로 친구와 함께 조약돌 ${REF_REWARD}개씩 받을 수 있어요.`}
      </p>
    </div>
  );
}
