/*
 * 카카오톡 공유(JavaScript SDK). 키(NEXT_PUBLIC_KAKAO_JS_KEY)가 없으면 버튼 자체를 보여 주지 않아요.
 * 이미지는 카드를 즉석에 그린 것이 아니라 고정 대표 이미지(og-share.jpg)를 보내요. (카카오는 공개 주소의 이미지만 받아요)
 */

const SDK_URL = "https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js";

interface KakaoSdk {
  isInitialized(): boolean;
  init(key: string): void;
  Share: { sendDefault(settings: Record<string, unknown>): void };
}

declare global {
  interface Window {
    Kakao?: KakaoSdk;
  }
}

export function kakaoKey(): string {
  return process.env.NEXT_PUBLIC_KAKAO_JS_KEY ?? "";
}

export function kakaoShareEnabled(): boolean {
  return kakaoKey().length > 0;
}

/** 카카오톡에 보낼 피드 카드 내용을 만들어요. */
export function buildFeed(line: string, url: string, imageUrl: string) {
  const text = line.length > 120 ? `${line.slice(0, 117)}…` : line;
  const link = { mobileWebUrl: url, webUrl: url };
  return {
    objectType: "feed",
    content: {
      title: "오늘 내 운세 한마디",
      description: text,
      imageUrl,
      imageWidth: 1200,
      imageHeight: 630,
      link,
    },
    buttons: [{ title: "나도 오늘 운세 보기", link }],
  };
}

let loading: Promise<KakaoSdk> | null = null;

function loadSdk(): Promise<KakaoSdk> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.Kakao) return Promise.resolve(window.Kakao);
  if (loading) return loading;
  loading = new Promise<KakaoSdk>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SDK_URL;
    s.async = true;
    s.onload = () => (window.Kakao ? resolve(window.Kakao) : reject(new Error("no Kakao")));
    s.onerror = () => {
      loading = null;
      reject(new Error("sdk load failed"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/** 카카오톡 공유창을 열어요. 실패하면 예외가 나서 호출한 쪽이 다른 방법(링크 복사)으로 돌려요. */
export async function sendToKakao(line: string, url: string, origin: string): Promise<void> {
  const key = kakaoKey();
  if (!key) throw new Error("no key");
  const kakao = await loadSdk();
  if (!kakao.isInitialized()) kakao.init(key);
  kakao.Share.sendDefault(buildFeed(line, url, `${origin}/images/og-share.jpg`));
}
