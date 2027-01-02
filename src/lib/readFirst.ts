export type ReadFirstVault = "saved" | "saving" | "none";

export const READ_FIRST_TITLE = "풀이를 다 읽었어?";
export const READ_FIRST_STAY = "풀이 계속 읽기";
export const READ_FIRST_GO = "도란톡으로 넘어가기";

/** 보관함에 저장된 정도에 따라, 사실과 다른 말을 하지 않게 본문을 골라요. */
export function readFirstBody(vault: ReadFirstVault): string {
  const lead = "도란톡으로 넘어가기 전에 풀이를 끝까지 읽어 보는 걸 추천해. 바로 넘어가고 싶으면 괜찮아.";
  if (vault === "saved") return `${lead} 이 풀이는 보관함에 저장돼 있어서 언제든 다시 볼 수 있어.`;
  if (vault === "saving") return `${lead} 이 풀이는 지금 보관함에 저장하고 있어서, 조금 뒤에 보관함에서 다시 볼 수 있어.`;
  return `${lead} 다만 이 풀이는 아직 보관함에 없어. 넘어가기 전에 바로 위 ‘저장하기’를 눌러 두면 언제든 다시 볼 수 있어.`;
}

export const READ_FIRST_VAULT_GO = "보관함으로 이동하기";
/** 풀이 위쪽 "보관함으로 이동" 확인 창 본문. 이 버튼은 풀이가 보관함에 저장된 뒤에만 나타나요. */
export const READ_FIRST_VAULT_BODY = "보관함으로 가기 전에 풀이를 끝까지 먼저 읽어 보는 걸 추천해. 이 풀이는 보관함에 저장돼 있어서 언제든 다시 볼 수 있어.";
