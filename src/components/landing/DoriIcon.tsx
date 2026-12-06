import SafeImage from "./SafeImage";

/** 안내 카드 제목 앞에 붙는 작은 도리(수달 도사) 그림 */
export default function DoriIcon({ className = "", small = false }: { className?: string; small?: boolean }) {
  return (
    <SafeImage
      src="/images/dori-face.webp"
      alt=""
      className={`${small ? "mr-1 h-5 w-5" : "mr-1.5 h-7 w-7 -translate-y-0.5"} inline-block object-contain align-middle ${className}`}
      fallback="🦦"
      fallbackClass="text-base"
    />
  );
}
