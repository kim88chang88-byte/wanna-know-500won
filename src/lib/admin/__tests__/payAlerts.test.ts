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
