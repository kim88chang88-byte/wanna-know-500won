/** 대문: 한복을 입은 도리와 친구들(도리·룡이·보름이·몽실이·호야) 단체 그림이에요. 상담실 배너와 같은 승인된 그림으로 만든 움직이는 GIF를 써요. */
export const HERO_IMAGE = "/images/counselors/group.webp";
/** 같은 그림을 살짝 움직이게 한 GIF(960×540, 36장, 2.5초 반복): 등불·별 구슬이 일렁이고 반짝임이 떠올라요. 캐릭터 얼굴은 움직이지 않아요. */
export const HERO_GIF = "/images/counselors/group-hanbok.gif";
export const HERO_ALT = "한복을 입은 수달 도사 도리와 룡이, 보름이, 몽실이, 호야가 책상에 둘러앉아 있어";

/**
 * 16:9 칸(640×360)에 꽉 채워요. 크기를 미리 알려 줘서 화면이 흔들리지 않아요.
 * "움직임 줄이기"(prefers-reduced-motion)를 켠 사람에게는 같은 그림의 정지 버전(webp)을 보여 줘요.
 */
export default function HeroMotion() {
  return (
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={HERO_IMAGE} type="image/webp" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={HERO_GIF}
        alt={HERO_ALT}
        width={640}
        height={360}
        loading="eager"
        decoding="async"
        fetchPriority="high"
        data-testid="hero-image"
        className="block aspect-video h-auto w-full object-cover"
      />
    </picture>
  );
}
