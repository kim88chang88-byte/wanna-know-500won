/**
 * 대문: 한복을 입고 새해 인사를 하는 도리와 친구들(호야·보름이·도리·룡이·몽실이) 그림이에요.
 * 첨부로 받은 파일 이름은 .gif 였지만 실제로는 움직이지 않는 JPEG(720×309)라서, 올바른 확장자(.jpg)로 두고 정지 그림으로 보여 줘요.
 * 움직이는 파일이 오면 HERO_SRC 만 바꾸면 돼요(움직임 줄이기용 정지 그림은 그때 <picture> 로 붙여요).
 */
export const HERO_SRC = "/images/hero-hanbok-newyear.jpg";
export const HERO_W = 720;
export const HERO_H = 309;
export const HERO_ALT = "한복을 입은 호야, 보름이, 도리, 룡이, 몽실이가 벚꽃과 등불 아래에서 복주머니를 들고 손을 흔들며 새해 인사를 해";

/** 그림의 원래 비율(720:309)로 보여 줘서 얼굴이 잘리거나 늘어나지 않아요. 크기를 미리 알려 줘서 화면이 흔들리지 않아요. */
export default function HeroMotion() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={HERO_SRC}
      alt={HERO_ALT}
      width={HERO_W}
      height={HERO_H}
      loading="eager"
      decoding="async"
      fetchPriority="high"
      data-testid="hero-image"
      className="block h-auto w-full"
    />
  );
}
