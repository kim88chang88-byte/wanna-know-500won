import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cleanPath, cleanUserAgent, feedbackEnabled, parseFeedback } from "../feedback";

describe("도리에게 한마디 입력 검사", () => {
  it("종류를 모르거나 글이 너무 짧으면 거절해요", () => {
    expect(parseFeedback({ category: "x", text: "안녕하세요" })).toBeNull();
    expect(parseFeedback({ category: "other", text: " a " })).toBeNull();
    expect(parseFeedback(null)).toBeNull();
  });
  it("연락처는 선택이고, 글은 1000자로 잘려요", () => {
    const r = parseFeedback({ category: "payment", text: "가".repeat(1500), path: "/vault?token=abc" });
    expect(r?.contact).toBeNull();
    expect(r?.text.length).toBe(1000);
    expect(r?.path).toBe("/vault");
  });
  it("경로의 ?·# 뒤와 긴 토큰 조각을 버려요", () => {
    expect(cleanPath("/invite/abcdefghijklmnopqrstuvwxyz123?x=1#y")).toBe("/invite/:id");
    expect(cleanPath("https://evil.example")).toBeNull();
  });
  it("기기 정보는 200자까지만", () => {
    expect(cleanUserAgent("a".repeat(500))?.length).toBe(200);
    expect(cleanUserAgent("")).toBeNull();
  });
  it("NEXT_PUBLIC_FEEDBACK_ON=1 일 때만 켜져요", () => {
    expect(feedbackEnabled({})).toBe(false);
    expect(feedbackEnabled({ NEXT_PUBLIC_FEEDBACK_ON: "1" })).toBe(true);
  });
});

describe("구조(소스 확인)", () => {
  const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
  it("접수 API는 출처 확인 + 1분 3건 제한을 써요", () => {
    const s = read("../../app/api/feedback/route.ts");
    expect(s).toContain("guardOrigin(request)");
    expect(s).toMatch(/windowMs: 60_000, ip: 3, user: 3/);
  });
  it("관리자 API는 관리자만, 상태 변경은 출처 확인", () => {
    const s = read("../../app/api/admin/feedback/route.ts");
    expect(s).toContain("isAdmin(");
    expect(s).toContain("guardOrigin(request)");
  });
  it("표는 RLS 를 켜고 정책은 만들지 않아요", () => {
    const s = readFileSync(new URL("../../../supabase/schema.sql", import.meta.url), "utf8");
    expect(s).toContain("create table if not exists public.feedback");
    expect(s).toContain("alter table public.feedback enable row level security;");
    expect(s).not.toMatch(/create policy[^;]*feedback/i);
  });
});
