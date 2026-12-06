/**
 * 질문지에서 말하는 도리의 얼굴. 자판기 카드·상담실 대화방과 같은 동물이야.
 * 성공=용, 재물=토끼, 연애·결혼=핑크 판다, 궁합=도리+토끼, 건강=여우, 신년=도리, 그 밖=수달
 */
export function doriFace(fortune: string, _premium?: boolean): string {
  const img = (n: string) => `/images/${n}.webp`;
  if (/궁합/.test(fortune)) return img("friend-pair-rabbit");
  if (/연애|결혼/.test(fortune)) return img("friend-panda");
  if (/재물/.test(fortune)) return img("friend-rabbit");
  if (/건강/.test(fortune)) return img("friend-fox");
  if (/성공/.test(fortune)) return img("friend-dragon");
  if (/신년/.test(fortune)) return img("friend-dori");
  if (/프리미엄/.test(fortune)) return img("friend-dori-awakened");
  return img("friend-dori");
}
