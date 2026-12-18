/*
 * 구글 아이콘 폰트(Material Symbols) 글리프. 아이콘 이름("verified" 같은 글자)이 화면 글자로 남지 않게,
 * 이름을 data-icon 속성에만 두고 CSS(::before)로 그려요. 그래서 스크린리더·검색 크롤러·텍스트 추출에는 이름이 읽히지 않아요.
 * 쓰는 이름은 src/app/layout.tsx 의 icon_names 목록에 있어야 보여요.
 */
import { createElement } from "react";

export default function Icon({ name, className = "" }: { name: string; className?: string }) {
  return createElement("span", { "aria-hidden": "true", "data-icon": name, className: `material-symbols-outlined icon-glyph ${className}` });
}
