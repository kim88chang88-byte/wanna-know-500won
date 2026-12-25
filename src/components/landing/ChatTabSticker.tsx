import { useId } from "react";

/**
 * 하단 메뉴의 도유상담실 칸과 상담실로 가는 버튼을 눈에 띄게 하는 장식이에요. (모두 장식이라 화면 읽기 프로그램은 건너뛰어요)
 *  - HotSticker: 불꽃 HOT 스티커
 *  - DoriCardBack / DoriCardFront: 칸이 카드처럼 솟고, 도리가 카드를 안고 말풍선을 가리켜요.
 *    아이콘·글자 뒤에 놓일 것(꼬리·얼굴·카드)과 앞에 놓일 것(앞발)을 나눠 그려요.
 *  - DoriOnButton: 도리가 버튼 위로 얼굴을 내밀고 버튼을 가리켜요. (버튼을 감싼 relative 상자 안에 넣어요)
 */

export function HotSticker({ className = "" }: { className?: string }) {
  // 한 화면에 여러 개가 놓여도 색이 섞이지 않게 저마다 다른 이름을 써요
  const flame = `hotFlame${useId().replace(/[^\w-]/g, "")}`;
  return (
    <span data-testid="hot-sticker" aria-hidden="true" className={`pointer-events-none absolute w-7 -rotate-[8deg] drop-shadow-[0_1.5px_2px_rgba(120,20,10,0.35)] ${className}`}>
      <svg viewBox="0 0 24 28" className="block w-full">
        <defs>
          <linearGradient id={flame} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff9a3d" />
            <stop offset="1" stopColor="#e23b2e" />
          </linearGradient>
        </defs>
        <path d="M12.6 1c.8 4.6 7.9 7.7 7.9 15.4A8.6 8.6 0 0 1 12 26a8.6 8.6 0 0 1-8.5-9.2c0-3.6 2-5.6 3.3-8 .6 1.8 1.3 2.7 2.4 3.2C9 7.8 10 4 12.6 1z" fill={`url(#${flame})`} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M12.3 13.5c.4 2.5 3.5 3.7 3.5 7a3.8 3.8 0 0 1-7.6 0c0-2.9 3-3.9 4.1-7z" fill="#ffe08a" />
      </svg>
      <svg viewBox="0 0 34 14" className="absolute -left-[3px] bottom-0 w-[34px] max-w-none overflow-visible">
        <text x="17" y="11" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#fff" stroke="#b9241d" strokeWidth="3.4" strokeLinejoin="round" paintOrder="stroke">HOT</text>
      </svg>
    </span>
  );
}

// 카드는 칸 가운데에 78px 너비로 놓고, 도리 그림 두 장은 같은 자리에 겹쳐요.
const box = "pointer-events-none absolute -bottom-[3px] -top-[13px] left-1/2 w-[78px] -translate-x-1/2";
const layer = "absolute left-[23px] -top-[38px] w-[67px] max-w-none";

export function DoriCardBack() {
  return (
    <span data-testid="chat-dori" aria-hidden="true" className={`${box} -z-10`}>
      {/* 도리 얼굴을 눌러도 상담실로 가요 */}
      <span className="pointer-events-auto absolute -top-[34px] left-[38px] h-[36px] w-[48px]" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/chat-tab-dori-back.webp" alt="" draggable={false} className={`chat-peek ${layer}`} />
      <span className="absolute inset-0 rounded-[15px] border border-hanok-line bg-gradient-to-b from-[#fffdf6] to-[#fdf3dc] shadow-[0_4px_12px_rgba(58,36,18,0.25)]" />
      <i className="chat-tap" />
      <i className="chat-tap" style={{ animationDelay: "0.8s" }} />
    </span>
  );
}

export function DoriCardFront() {
  return (
    <span aria-hidden="true" className={box}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/chat-tab-dori-front.webp" alt="" draggable={false} className={`${layer} drop-shadow-[0_1px_1.5px_rgba(60,40,20,0.3)]`} />
      <HotSticker className="-left-[13px] -top-[17px]" />
      <i className="chat-star -top-[27px] left-[23px]" />
      <i className="chat-star left-[82px] top-[4px]" style={{ animationDelay: "0.7s" }} />
    </span>
  );
}

/** 버튼(또는 카드) 위쪽 끝에 47px 높이로 올라앉아요. 부르는 쪽에서 그만큼 위 여백을 비워 두고, 오른쪽 자리는 className(right-…)으로 정해요. */
export function DoriOnButton({ className = "right-6", onCard = false, onClick }: { className?: string; /** 밝은 카드 위에 놓일 때: 동그라미를 금색으로, 손은 버튼 글자를 덜 가리게 조금 위로 */ onCard?: boolean; /** 도리 얼굴을 눌러도 버튼과 같은 일을 해요 */ onClick: () => void }) {
  const ripple = { left: 34, top: onCard ? -4 : 1, ...(onCard ? {} : { borderColor: "#fff" }) };
  const img = "absolute left-0 w-[82px] max-w-none";
  return (
    <span data-testid="button-dori" aria-hidden="true" className={`pointer-events-none absolute top-0 z-[1] w-[82px] ${className}`}>
      <span onClick={onClick} className="pointer-events-auto absolute -top-[47px] left-[18px] h-[47px] w-[64px] cursor-pointer overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/chat-tab-dori-back.webp" alt="" draggable={false} className={`chat-peek ${img} -ml-[18px]`} />
      </span>
      <i className="chat-tap" style={ripple} />
      <i className="chat-tap" style={{ ...ripple, animationDelay: "0.8s" }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/chat-tab-dori-front.webp" alt="" draggable={false} className={`${img} ${onCard ? "-top-[54px]" : "-top-[49px]"} drop-shadow-[0_1px_1.5px_rgba(60,40,20,0.35)]`} />
    </span>
  );
}
