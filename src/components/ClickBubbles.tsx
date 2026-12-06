"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * 화면을 톡 누르면 겨울 장난감 그림(트리, 사탕지팡이, 루돌프 …) 3개가 위쪽으로 부채꼴로 살짝 퍼져요. 모든 화면에 한 번만 붙어 있어요.
 *  - 사주 풀이를 읽는 영역(data-no-click-fx 표시가 있는 곳), 도유 상담실(/chat)과 관리자 화면에서는 터지지 않아요.
 *  - 스크롤하려고 손을 대는 것은 세지 않도록 pointerdown 이 아니라 click(탭)에만 반응해요.
 *  - 움직임 줄이기 설정이면 만들지 않아요.
 * 새 풀이 화면을 만들 때는 그 화면의 맨 바깥 요소에 data-no-click-fx="" 를 달아 주세요.
 */
const ICONS = ["tree", "candy", "reindeer", "santa", "bell", "snowman", "sock", "gift", "wreath", "ginger"];

export default function ClickBubbles() {
  const path = usePathname() ?? "";
  const off = path.startsWith("/admin") || path === "/chat" || path.startsWith("/chat/");

  useEffect(() => {
    if (off || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    // 첫 탭에서 바로 보이도록 그림을 미리 받아 둬요 (작은 파일 10장)
    const warm = window.setTimeout(() => ICONS.forEach((n) => { new Image().src = `/images/fx/${n}.webp`; }), 1500);
    const onClick = (e: MouseEvent) => {
      const t = e.target;
      if (t instanceof Element && t.closest("[data-no-click-fx]")) return;
      // 키보드로 누른 클릭(좌표 0,0)은 건너뛰어요
      if (e.clientX === 0 && e.clientY === 0) return;
      const picks = [...ICONS].sort(() => Math.random() - 0.5).slice(0, 3);
      picks.forEach((name, i) => {
        const el = document.createElement("img");
        el.src = `/images/fx/${name}.webp`;
        el.alt = "";
        el.setAttribute("aria-hidden", "true");
        el.draggable = false;
        const size = 26 + Math.random() * 6;
        el.className = "click-fx-icon";
        el.style.width = `${size}px`;
        el.style.left = `${e.clientX - size / 2}px`;
        el.style.top = `${e.clientY - size / 2}px`;
        document.body.appendChild(el);
        const spin = (Math.random() - 0.5) * 90;
        // 위쪽으로 부채꼴(-135°~-45°)로 살짝 퍼지며 사라져요
        const ang = (-90 + (i - (picks.length - 1) / 2) * 45 + Math.random() * 10 - 5) * (Math.PI / 180);
        const dist = 40 + Math.random() * 8;
        const frames: Keyframe[] = [
          { transform: "translate(0,0) scale(.2) rotate(0deg)", opacity: 0 },
          { transform: `translate(${Math.cos(ang) * dist * 0.6}px,${Math.sin(ang) * dist * 0.6}px) scale(1.1) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.3 },
          { transform: `translate(${Math.cos(ang) * dist * 0.85}px,${Math.sin(ang) * dist * 0.85}px) scale(.95) rotate(${spin * 0.8}deg)`, opacity: 1, offset: 0.65 },
          { transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist}px) scale(.7) rotate(${spin}deg)`, opacity: 0 },
        ];
        const dur = 800;
        const anim = el.animate(frames, { duration: dur, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" });
        anim.onfinish = () => el.remove();
        window.setTimeout(() => el.remove(), dur + 200);
      });
    };
    document.addEventListener("click", onClick);
    return () => {
      window.clearTimeout(warm);
      document.removeEventListener("click", onClick);
    };
  }, [off]);

  return null;
}
