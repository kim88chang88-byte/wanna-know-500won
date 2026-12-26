/*
 * 도유 상담실 무료 질문 규칙: 숫자와 문구의 단일 출처.
 * 화면·FAQ·약관은 여기 값을 가져다 써서 서로 어긋나지 않게 해요. (서버 전용 코드가 없어서 클라이언트에서도 써도 돼요.)
 */
export const FREE_DAILY = 3;
export const FREE_RESULT = 5;
export const FREE_COMPAT = 10;
export const BUY_AMOUNT = 5;

/** 짧은 안내: 입구 버튼 밑에 */
export const FREE_DAILY_LINE = `하루 ${FREE_DAILY}번 무료`;
/** 풀이 방/궁합 방에 맞는 한 줄 */
export const freeRoomLine = (compat: boolean): string => `이 ${compat ? "궁합" : "풀이"} 방에서 ${compat ? "한 달 " : ""}${compat ? FREE_COMPAT : FREE_RESULT}번 무료야.`;
/** 전체 요약 */
export const FREE_ALL_LINE = `무료: 풀이 방 한 달 ${FREE_RESULT}번 · 궁합 방 ${FREE_COMPAT}번 · 오늘의 한마디와 고민 상담은 합쳐서 하루 ${FREE_DAILY}번`;
