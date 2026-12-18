import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Icon from "@/components/Icon";

function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx$/.test(n)) out.push(p);
  }
  return out;
}

describe("아이콘 이름이 글자로 남지 않는다", () => {
  it("Icon 은 이름을 data-icon 에만 두고 본문 글자는 비워 둔다", () => {
    const html = renderToStaticMarkup(createElement(Icon, { name: "verified", className: "text-[18px]" }));
    expect(html).toContain('data-icon="verified"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toMatch(/>\s*verified\s*</);
  });
  it("화면 파일은 아이콘 글자를 직접 쓰지 않고 Icon 을 쓴다", () => {
    const bad = walk("src").filter((f) => !f.endsWith("components/Icon.tsx") && readFileSync(f, "utf8").includes("material-symbols-outlined"));
    expect(bad).toEqual([]);
  });
});
