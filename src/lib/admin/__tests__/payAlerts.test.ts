import { describe, expect, it, vi } from "vitest";
import { ungrantedAlert, ungrantedOrders } from "../payAlerts";
import { notifyOps } from "../../payAlert";

const now = new Date("2027-01-01T01:00:00Z");
const row = (id: string, minAgo: number, canceled: string | null = null) => ({ order_id: id, paid_at: new Date(now.getTime() - minAgo * 60000).toISOString(), canceled_at: canceled });

describe("ungrantedOrders", () => {
  it("지급 기록이 없는 오래된 주문만 찾아요", () => {
    const rows = [row("a", 60), row("b", 60), row("c", 2), row("d", 60, "2027-01-01T00:30:00Z")];
    expect(ungrantedOrders(rows, new Set(["a"]), now)).toEqual(["b"]);
  });
  it("없으면 경고도 없어요", () => {
    expect(ungrantedAlert([])).toBeNull();
    expect(ungrantedAlert(["x"])?.title).toContain("1건");
  });
});

describe("ungrantedOrders: 탈퇴 회원 제외", () => {
  const withRef = (id: string, ref: string | null, minAgo = 60) => ({ ...row(id, minAgo), user_ref: ref });
  it("(a) 탈퇴한 회원의 결제 기록(지급 기록 없음)은 경고하지 않아요", () => {
    const rows = [withRef("gone", "c_gone")];
    expect(ungrantedOrders(rows, new Set(), now, new Set(["c_alive"]))).toEqual([]);
  });
  it("(b) 남아 있는 회원이 결제했는데 지급이 없으면 그대로 경고해요", () => {
    const rows = [withRef("live", "c_alive"), withRef("gone", "c_gone")];
    expect(ungrantedOrders(rows, new Set(), now, new Set(["c_alive"]))).toEqual(["live"]);
  });
  it("(c) 정상 지급된 주문은 경고하지 않아요", () => {
    expect(ungrantedOrders([withRef("ok", "c_alive")], new Set(["ok"]), now, new Set(["c_alive"]))).toEqual([]);
  });
  it("회원 목록을 못 읽었거나 회원 값이 없으면 제외하지 않고 경고해요", () => {
    expect(ungrantedOrders([withRef("x", "c_gone")], new Set(), now, null)).toEqual(["x"]);
    expect(ungrantedOrders([withRef("y", null)], new Set(), now, new Set(["c_alive"]))).toEqual(["y"]);
  });
  it("취소·최근 결제는 전처럼 제외해요", () => {
    const rows = [{ ...withRef("c", "c_alive"), canceled_at: "2027-01-01T00:30:00Z" }, withRef("new", "c_alive", 2)];
    expect(ungrantedOrders(rows, new Set(), now, new Set(["c_alive"]))).toEqual([]);
  });
});

describe("notifyOps", () => {
  it("주소가 없으면 호출하지 않아요", async () => {
    const f = vi.fn();
    await notifyOps("hi", {}, f as unknown as typeof fetch);
    expect(f).not.toHaveBeenCalled();
  });
  it("https 주소로 보내고 실패해도 던지지 않아요", async () => {
    const f = vi.fn().mockRejectedValue(new Error("x"));
    await expect(notifyOps("hi", { PAY_ALERT_WEBHOOK_URL: "https://example.com/h" }, f as unknown as typeof fetch)).resolves.toBeUndefined();
    expect(f).toHaveBeenCalledOnce();
    await notifyOps("hi", { PAY_ALERT_WEBHOOK_URL: "http://example.com/h" }, f as unknown as typeof fetch);
    expect(f).toHaveBeenCalledOnce();
  });
});
