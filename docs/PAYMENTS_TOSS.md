# 토스페이먼츠 결제 연동 (테스트 단계)

기본은 **꺼짐**이에요. 켜기 전에는 화면과 동작이 지금과 완전히 같아요. (`/pay/toss` 와 `/api/pay/toss/*` 는 404)

## 켜는 방법 (테스트)
Vercel 환경변수에 아래 세 개를 넣고 다시 배포해요. 테스트 키로는 실제로 돈이 빠져나가지 않아요.

| 이름 | 설명 |
|---|---|
| `TOSS_PAYMENTS_ENABLED` | `true` 로 켜요 |
| `NEXT_PUBLIC_TOSS_CLIENT_KEY` | 개발자센터 > API 키 > 클라이언트 키 (`test_ck_...`) |
| `TOSS_PAYMENTS_SECRET_KEY` | 같은 곳의 시크릿 키 (`test_sk_...`). **서버 전용, 절대 공개하지 마세요** |

켠 뒤 로그인한 상태로 `/pay/toss` 에서 상품을 눌러 결제창이 열리고 조약돌이 들어오는지 확인해요.

## 흐름
1. `POST /api/pay/toss/order` — 서버가 주문 번호·금액·상품 이름을 정해서 줘요. (금액은 서버 가격표 `PAY_PRICES` 에서만 나와요)
2. 브라우저가 토스 결제창(v2, 카드)을 열고, 끝나면 `/pay/toss/success?paymentKey&orderId&amount` 로 돌아와요.
3. `POST /api/pay/toss/confirm` — 금액을 서버 가격표와 맞추고 토스에 승인 요청 → 응답이 "이 주문 · 이 금액 · DONE" 인지 다시 확인 → 조약돌 지급.
   - 지급은 주문 번호당 한 번만 돼요(`coin_log` 의 `(user, kind, ref)` 중복 방지). 새로고침·재시도해도 두 번 지급되지 않아요.
   - 승인 후 지급 중 오류가 나도 같은 요청을 다시 보내면 이미 승인된 결제를 조회해서 이어 가요.

## 결제 취소(환불) 시 조약돌 회수 — 웹훅
- 토스 개발자센터 > 웹훅 에서 `PAYMENT_STATUS_CHANGED` 이벤트를 켜고 주소를 `https://doyusaju.com/api/pay/toss/webhook` 로 등록해요. (결제 연동이 꺼져 있으면 404)
- 웹훅에는 서명이 없어서, 알림이 오면 시크릿 키로 토스에 결제를 **다시 조회**해 "이 주문이 전체 취소(CANCELED)"일 때만 처리해요.
- 그 주문으로 지급한 조약돌(`coin_log` 의 `toss_pay`)을 DB 함수 `coin_revoke_order` 로 **한 번만** 빼요. 잔액이 모자라면 남은 만큼만 빼고(0 아래로 안 내려가요) 서버 로그에 `toss-webhook shortfall` 로 남겨요.
- 일부 취소(PARTIAL_CANCELED)는 자동 회수하지 않아요. 상점관리자에서 사람이 확인해요.
- 처음 한 번 `supabase/schema.sql` 을 Supabase SQL Editor 에서 다시 Run 해야 해요. (`coin_revoke_order` 추가)

## 정식으로 열기 전에 할 일 (이 PR 에는 포함되지 않아요)
- 사업자등록·통신판매업 신고·토스페이먼츠 계약(카드사 심사 통과), 라이브 키 발급
- `PurchaseModal` 의 "베타 체험" 흐름을 이 결제창으로 바꾸고, 약관·환불 문구와 사이트 하단 사업자 정보를 정리
- `/pay/toss` 화면의 CSP 는 `next.config.ts` 에서 이 경로에만 `*.tosspayments.com` 을 허용해요. 실제 결제창에서 막히는 주소가 있으면 거기에 더해요.
