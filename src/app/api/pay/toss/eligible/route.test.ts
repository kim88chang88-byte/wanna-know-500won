import { afterEach, describe, expect, it, vi } from "vitest";
import { createSessionToken, SESSION_COOKIE } from "@/lib/auth/session";
import { GET } from "./route";

const SECRET = "x".repeat(40);

function req(sub?: string) {
  const headers: Record<string, string> = {};
  if (sub) headers.cookie = `${SESSION_COOKIE}=${createSessionToken({ sub, nick: "n", exp: Math.floor(Date.now() / 1000) + 600 }, SECRET)}`;
  return new Request("http://localhost/api/pay/toss/eligible", { headers });
}

function enableToss() {
  vi.stubEnv("AUTH_SECRET", SECRET);
  vi.stubEnv("TOSS_PAYMENTS_ENABLED", "true");
  vi.stubEnv("NEXT_PUBLIC_TOSS_CLIENT_KEY", "test_ck_x");
  vi.stubEnv("TOSS_PAYMENTS_SECRET_KEY", "test_sk_x");
}

afterEach(() => vi.unstubAllEnvs());

describe("GET /api/pay/toss/eligible", () => {
  it("심사용 계정이고 토스가 켜져 있으면 true", async () => {
    enableToss();
    expect(await (await GET(req("r_abc"))).json()).toEqual({ eligible: true });
  });
  it("일반 회원이면 false", async () => {
    enableToss();
    expect(await (await GET(req("e_abc"))).json()).toEqual({ eligible: false });
  });
  it("로그인하지 않았으면 false", async () => {
    enableToss();
    expect(await (await GET(req())).json()).toEqual({ eligible: false });
  });
  it("정식 결제 스위치가 켜지면 일반 회원도 true", async () => {
    enableToss();
    vi.stubEnv("NEXT_PUBLIC_TOSS_PUBLIC", "true");
    expect(await (await GET(req("e_abc"))).json()).toEqual({ eligible: true });
    expect(await (await GET(req())).json()).toEqual({ eligible: true });
  });
  it("정식 결제 스위치가 켜져도 토스가 꺼져 있으면 false", async () => {
    vi.stubEnv("AUTH_SECRET", SECRET);
    vi.stubEnv("TOSS_PAYMENTS_ENABLED", "");
    vi.stubEnv("NEXT_PUBLIC_TOSS_PUBLIC", "true");
    expect(await (await GET(req("e_abc"))).json()).toEqual({ eligible: false });
  });
  it("토스가 꺼져 있으면 심사용 계정도 false", async () => {
    vi.stubEnv("AUTH_SECRET", SECRET);
    vi.stubEnv("TOSS_PAYMENTS_ENABLED", "");
    expect(await (await GET(req("r_abc"))).json()).toEqual({ eligible: false });
  });
});
