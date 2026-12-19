/*
 * 띠별 검색 페이지(/zodiac/rat 등) 12개의 문구.
 * 주소는 해가 바뀌어도 그대로 쓰도록 연도를 넣지 않고, 연도(2027)는 제목과 본문에만 써요.
 * 재미와 참고용 한 줄이라 겁주는 말·단정하는 말은 쓰지 않아요.
 */
export const ZODIAC_YEAR = 2027;

export interface ZodiacInfo {
  slug: string;
  name: string; // 쥐
  hanja: string; // 子
  summary: string; // 한 줄 요약
  caution: string; // 조심할 것 하나
  /** 이 띠 이야기를 이어 주는 메뉴 (data.ts MACHINES 의 key) */
  machine: "machine-study" | "machine-success" | "machine-money" | "machine-love" | "machine-health";
}

export const ZODIACS: readonly ZodiacInfo[] = [
  { slug: "rat", name: "쥐", hanja: "子", summary: "눈치가 빠른 쥐띠, 올해는 작게 모아 두는 쪽이 든든해요.", caution: "솔깃한 제안은 하루만 두고 답해도 늦지 않아요.", machine: "machine-money" },
  { slug: "ox", name: "소", hanja: "丑", summary: "꾸준한 소띠, 해 오던 일을 이어 가면 결과가 쌓여요.", caution: "혼자 다 짊어지기보다 한 가지는 나눠 보세요.", machine: "machine-success" },
  { slug: "tiger", name: "호랑이", hanja: "寅", summary: "용감한 호랑이띠, 먼저 움직일수록 기회가 보여요.", caution: "마음이 앞서 말이 빨라지면 한 박자만 쉬어 가요.", machine: "machine-success" },
  { slug: "rabbit", name: "토끼", hanja: "卯", summary: "섬세한 토끼띠, 사람 사이의 온기가 힘이 되는 해예요.", caution: "상대 눈치를 보느라 내 마음을 미루지 않았는지 살펴봐요.", machine: "machine-love" },
  { slug: "dragon", name: "용", hanja: "辰", summary: "기운 넘치는 용띠, 큰 그림을 한 걸음씩 옮기기 좋아요.", caution: "욕심을 한꺼번에 키우기보다 순서를 정해 두면 좋아요.", machine: "machine-success" },
  { slug: "snake", name: "뱀", hanja: "巳", summary: "차분한 뱀띠, 생각을 정리하며 속을 단단히 채우는 해예요.", caution: "혼자 오래 고민하다 지치지 않게 산책으로 환기해요.", machine: "machine-health" },
  { slug: "horse", name: "말", hanja: "午", summary: "활동적인 말띠, 가볍게 움직이면 마음도 따라 가벼워져요.", caution: "일정을 너무 빽빽하게 채우면 저녁에 지칠 수 있어요.", machine: "machine-study" },
  { slug: "goat", name: "양", hanja: "未", summary: "따뜻한 양띠, 2027년은 붉은 양의 해라 내 이야기가 주목받기 좋아요.", caution: "관심이 모일수록 쉬는 시간도 일정에 넣어 두세요.", machine: "machine-study" },
  { slug: "monkey", name: "원숭이", hanja: "申", summary: "재치 있는 원숭이띠, 아이디어를 메모해 두면 쓸모가 커져요.", caution: "여러 가지를 벌이기 전에 이번 달 하나만 정해 봐요.", machine: "machine-money" },
  { slug: "rooster", name: "닭", hanja: "酉", summary: "야무진 닭띠, 단정하게 챙기는 만큼 믿음이 쌓여요.", caution: "완벽하게 하려다 시작이 늦어지지 않게 80%에서 시작해요.", machine: "machine-love" },
  { slug: "dog", name: "개", hanja: "戌", summary: "의리 있는 개띠, 오래된 인연에서 힘을 얻는 해예요.", caution: "남의 일을 챙기다 내 몸을 놓치지 않게 잠은 지켜요.", machine: "machine-health" },
  { slug: "pig", name: "돼지", hanja: "亥", summary: "복스러운 돼지띠, 여유 있게 즐기면 복이 따라와요.", caution: "기분 좋다고 한꺼번에 쓰기보다 한 번 더 숨 고르고 정해요.", machine: "machine-money" },
];

export function zodiacBySlug(slug: string): ZodiacInfo | undefined {
  return ZODIACS.find((z) => z.slug === slug);
}

export function zodiacTitle(z: ZodiacInfo): string {
  return `${ZODIAC_YEAR}년 ${z.name}띠 운세`;
}
