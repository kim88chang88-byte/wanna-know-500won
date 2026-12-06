/**
 * 카드를 돌릴 때 나는 물방울 효과음. 소리 파일 없이 브라우저에서 바로 만들어요.
 * 브라우저 정책상 화면을 한 번 만진 뒤부터 소리가 나요.
 */

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

/** 첫 터치 때 불러 주면 이후 소리가 바로 나요 */
export function unlockBeltSound(): void {
  getCtx();
}

/** 물방울: 짧게 쭉 올라가는 사인파가 부드럽게 사라져요 */
function drop(ac: AudioContext, f0: number, f1: number, when: number, rise: number, dur: number, vol: number) {
  const t = ac.currentTime + when;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + rise);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.03);
}

/** 카드가 한 칸 바뀔 때: 통통 튀는 "퐁" (카드마다 살짝 다른 높이) */
export function playBeltTick(cardIndex: number): void {
  const ac = getCtx();
  if (!ac) return;
  const j = 1 + ((((cardIndex * 7) % 6) + 6) % 6) * 0.045;
  drop(ac, 330 * j, 1000 * j, 0, 0.09, 0.28, 0.24);
  drop(ac, 660 * j, 1500 * j, 0.1, 0.06, 0.16, 0.06);
}

/** 카드가 멈출 때: 낮고 부드러운 물결 */
export function playBeltChime(): void {
  const ac = getCtx();
  if (!ac) return;
  drop(ac, 260, 620, 0, 0.12, 0.45, 0.12);
  drop(ac, 390, 800, 0.12, 0.1, 0.4, 0.07);
}
