/**
 * 카드를 돌릴 때 나는 깜찍한 효과음. 소리 파일 없이 브라우저에서 바로 만들어요.
 * 브라우저 정책상 화면을 한 번 만진 뒤부터 소리가 나요.
 */

const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]; // 도 레 미 솔 라 높은도 (5음계 느낌)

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

function blip(ac: AudioContext, freq: number, when: number, dur: number, vol: number, type: OscillatorType, glide: number) {
  const t = ac.currentTime + when;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq * glide, t);
  o.frequency.exponentialRampToValueAtTime(freq, t + 0.05);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.03);
}

/** 카드가 한 칸 바뀔 때: 카드마다 다른 높이의 "띠링" */
export function playBeltTick(cardIndex: number): void {
  const ac = getCtx();
  if (!ac) return;
  const f = NOTES[((cardIndex % NOTES.length) + NOTES.length) % NOTES.length];
  blip(ac, f, 0, 0.14, 0.16, "triangle", 0.8);
  blip(ac, f * 2, 0.012, 0.07, 0.05, "sine", 0.9);
}

/** 카드가 멈출 때: 3음짜리 짧은 차임 */
export function playBeltChime(): void {
  const ac = getCtx();
  if (!ac) return;
  blip(ac, 1318.5, 0, 0.32, 0.1, "sine", 0.97);
  blip(ac, 1760, 0.09, 0.32, 0.09, "sine", 0.97);
  blip(ac, 2093, 0.18, 0.5, 0.08, "sine", 0.97);
}
