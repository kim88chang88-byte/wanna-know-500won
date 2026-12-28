import { describe, expect, it } from "vitest";
import { roomCharacter } from "@/lib/chatRooms";
import { chipsForFortune } from "@/lib/concerns";
import { monthChatSummary } from "@/lib/daily/chatSummary";
import { monthFortune, monthReport } from "@/lib/daily/monthly";
import { isMonthPick, MONTH_PICKS, pickResult, type MonthPickId } from "@/lib/daily/monthPick";
import { calculateSaju } from "@/lib/saju/calculate";

const ids = Object.keys(MONTH_PICKS) as MonthPickId[];
const charts = [1975, 1988, 1996, 2004].map((year, i) => calculateSaju({ year, month: 3 * i + 2, day: 5 + i * 7, calendar: "solar", gender: "female" }));

describe("이번 달 운세에서 고른 고민", () => {
  it("월 운세에는 이번 달용 항목만 보여요", () => {
    expect(chipsForFortune(monthFortune("2027-01")).map((c) => c.id)).toEqual(ids);
  });

  it("어느 달이든 좋은 날과 조심할 날이 나오고, 위 달력과 어긋나지 않아요", () => {
    for (const chart of charts)
      for (let m = 1; m <= 12; m++) {
        const key = `2027-${String(m).padStart(2, "0")}`;
        const month = monthReport(chart, key);
        for (const id of ids) {
          const r = pickResult(chart, key, id);
          expect(r.good.day).not.toBe(r.care.day);
          expect(r.good.day).not.toBe(month.care.day);
          expect(month.good.map((g) => g.day)).not.toContain(r.care.day);
        }
      }
  });

  it("상담실은 카드에 적은 상담가로 이어져요", () => {
    for (const id of ids) expect(roomCharacter({ kind: "reading", summary: monthChatSummary(charts[0], "2027-01", id) }).name).toBe(MONTH_PICKS[id].who);
  });

  it("모르는 값은 버려요", () => {
    for (const v of ["money", "toString", "", null, 3]) expect(isMonthPick(v)).toBe(false);
  });
});
