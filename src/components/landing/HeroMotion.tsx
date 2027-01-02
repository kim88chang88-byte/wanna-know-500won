/** 대문: 한복을 입은 도리와 친구들(도리·룡이·보름이·몽실이·호야) 단체 그림이에요. 상담실 배너와 같은 승인된 그림을 써요. */
export const HERO_IMAGE = "/images/counselors/group.webp";
export const HERO_ALT = "한복을 입은 수달 도사 도리와 룡이, 보름이, 몽실이, 호야가 책상에 둘러앉아 있어";

/** 16:9 칸(640×360)에 꽉 채워요. 그림이 1000×554라 위아래가 조금(약 1.5%) 잘리지만 얼굴은 그대로예요. 크기를 미리 알려 줘서 화면이 흔들리지 않아요. */
export default function HeroMotion() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={HERO_IMAGE}
      alt={HERO_ALT}
      width={640}
      height={360}
      loading="eager"
      decoding="async"
      fetchPriority="high"
      data-testid="hero-image"
      className="block aspect-video h-auto w-full object-cover"
    />
  );
}
