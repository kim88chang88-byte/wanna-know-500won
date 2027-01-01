import { kstDay } from "@/lib/db/kst";

/** 가입자 한 명 분의 원자료. 서버 안에서만 쓰고, 화면에는 아래 집계(숫자)만 내보내요. */
export interface SignupRow {
  id?: string;
  created_at: string;
  /** 프로필(생일·성별)을 저장한 회원만 있어요. 없으면 null */
  profile: { gender: string | null; year: number | null } | null;
}

export const AGE_BANDS = ["10대", "20대", "30대", "40대", "50대+", "미상"] as const;
export type AgeBand = (typeof AGE_BANDS)[number];

export interface SignupStats {
  days: number;
  total: number;
  daily: Array<{ day: string; n: number }>;
  /** 프로필을 저장한(성별·생년월일을 남긴) 가입자 수 */
  withProfile: number;
  gender: { female: number; male: number; none: number };
  age: Record<AgeBand, number>;
}

/** 만 나이가 아니라 "올해 − 태어난 해"예요. (통계용, 관리자 나이대와 같은 기준) */
export function ageBandOf(birthYear: number | null | undefined, now: Date): AgeBand {
  if (typeof birthYear !== "number" || !Number.isInteger(birthYear)) return "미상";
  const age = Number(kstDay(now).slice(0, 4)) - birthYear;
  if (age < 10 || age > 120) return "미상";
  if (age >= 50) return "50대+";
  return `${Math.floor(age / 10) * 10}대` as AgeBand;
}

/** 기간 안의 날짜 목록(오래된 날 → 오늘). 가입이 없던 날도 0으로 채워요. */
function dayList(days: number, now: Date): string[] {
  const out: string[] = [];
  const end = new Date(`${kstDay(now)}T00:00:00Z`);
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setUTCDate(d.getUTCDate() - i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

/** 가입자 원자료를 날짜별·성별·나이대 숫자로 묶어요. 개인을 알 수 있는 값은 결과에 넣지 않아요. */
export function buildSignupStats(rows: SignupRow[], days: number, now: Date = new Date()): SignupStats {
  const list = dayList(days, now);
  const perDay = new Map<string, number>(list.map((d) => [d, 0]));
  const stats: SignupStats = {
    days,
    total: 0,
    daily: [],
    withProfile: 0,
    gender: { female: 0, male: 0, none: 0 },
    age: { "10대": 0, "20대": 0, "30대": 0, "40대": 0, "50대+": 0, 미상: 0 },
  };
  for (const r of rows) {
    const day = kstDay(new Date(r.created_at));
    if (!perDay.has(day)) continue; // 기간 밖
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
    stats.total += 1;
    const g = r.profile?.gender;
    if (g === "female" || g === "male") {
      stats.gender[g] += 1;
      stats.withProfile += 1;
    } else stats.gender.none += 1;
    stats.age[ageBandOf(r.profile?.year, now)] += 1;
  }
  stats.daily = list.map((day) => ({ day, n: perDay.get(day) ?? 0 }));
  return stats;
}
