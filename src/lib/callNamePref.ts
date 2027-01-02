/*
 * 도란톡에서 도리가 불러 줄 이름(호칭). 이용자가 직접 정한 값만 써요.
 * 로그인 아이디·닉네임에서 이름을 짐작해 부르지 않아요. 정하지 않으면 이름 없이 자연스럽게 말해요.
 * 이 기기의 저장소에만 두고, 대화를 보낼 때 방의 name 으로 실어 보내요. (무료 횟수와 상관없어요)
 */
export const CALL_NAME_KEY = "doyu-call-name";
/** 이름을 물어본 적이 있는지(건너뛰어도 다시 묻지 않아요. 바꾸고 싶으면 언제든 직접 열어요) */
export const CALL_NAME_ASKED_KEY = "doyu-call-name-asked";
export const CALL_NAME_MAX = 10;

type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem?(k: string): void };

export type CallNameCheck = { ok: true; name: string } | { ok: false; error: string };

/** 한글·영문·숫자·띄어쓰기만, 1~10자. 링크나 기호는 받지 않아요. */
export function checkCallName(raw: unknown): CallNameCheck {
  const name = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim() : "";
  if (!name) return { ok: false, error: "불러 줄 이름을 적어 줘." };
  if ([...name].length > CALL_NAME_MAX) return { ok: false, error: `${CALL_NAME_MAX}글자까지 쓸 수 있어.` };
  if (!/^[가-힣A-Za-z0-9 ]+$/.test(name)) return { ok: false, error: "한글, 영문, 숫자로만 적어 줘." };
  return { ok: true, name };
}

export function readCallName(st: Store | null): string | null {
  try {
    const c = checkCallName(st?.getItem(CALL_NAME_KEY));
    return c.ok ? c.name : null;
  } catch {
    return null;
  }
}

/** name 이 null 이면 이름을 지워요(이름 없이 부르기). 물어봤다는 표시도 함께 남겨요. */
export function writeCallName(st: Store | null, name: string | null): void {
  try {
    if (name) st?.setItem(CALL_NAME_KEY, name);
    else st?.removeItem?.(CALL_NAME_KEY);
    st?.setItem(CALL_NAME_ASKED_KEY, "1");
  } catch {
    /* 저장하지 못해도 이번 대화에서는 쓰여요 */
  }
}

export function wasAskedCallName(st: Store | null): boolean {
  try {
    return st?.getItem(CALL_NAME_ASKED_KEY) === "1";
  } catch {
    return false;
  }
}

/** 방 정보에 호칭을 입혀요. 다른 사람 방(other)은 그 사람 이름이라 그대로 두고, 정한 이름이 없으면 원래 값을 써요. */
export function withCallName<T extends { other?: boolean; name?: string | null }>(ctx: T, callName: string | null): T {
  if (ctx.other || !callName) return ctx;
  return { ...ctx, name: callName };
}
