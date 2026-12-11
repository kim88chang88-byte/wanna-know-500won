/** 약관/방침 페이지에서 함께 쓰는 서비스 정보입니다. 운영자 정보가 정해지면 여기만 고치면 돼요. */
export const SERVICE_NAME = "도유사주";
export const CONTACT_EMAILS = ["ireureum@gmail.com"] as const;
export const LEGAL_EFFECTIVE_DATE = "2026년 12월 12일";
/** 방침 개정 이력 (최신이 위). 내용이 바뀔 때마다 한 줄 추가하고 시행일을 함께 고쳐요. */
export const LEGAL_REVISIONS = [
  { date: "2026년 12월 12일", note: "조약돌을 카드·간편결제로 살 수 있게 되는 것에 맞춰 문구를 정리했어. 개인정보처리방침에 조약돌 내역·친구 초대 기록·결제 시 받는 정보(결제 수단 정보는 받지 않아)와 결제 처리를 맡기는 토스페이먼츠를 추가하고, 로그인 방법 안내를 바로잡았어. 이용약관에는 이메일 인증번호 로그인을 회원 정의에 넣었고, 환불은 결제하신 수단으로만 진행된다는 점을 환불 안내와 약관에 적었어." },
  { date: "2026년 11월 22일", note: "동의 문구를 질문 뒤에 이유를 덧붙이는 형태로 쉽게 고치고, 생년월일시 기억하기·보관함 저장·상대방 기억·고민 통계 항목은 모두 이용자가 직접 켰을 때만 저장하도록(기본은 꺼짐) 바꿨어. 개인정보 처리 동의는 필수 항목으로 동의해야 풀이를 볼 수 있어." },
  { date: "2026년 11월 8일", note: "이용약관을 보강했어. 용어의 정의, 조약돌(무료·구매) 사용·소멸·관리 규정, 결제와 환불, 이용계약의 승낙과 제한, 후기 등 글의 운영 기준, 금지 행위, 책임의 제한, 통지와 관할 조항을 추가했어. 또한 이메일 인증번호 로그인을 추가하면서, 이메일 주소의 처리(원문은 저장하지 않고 암호화 값만 사용), 인증번호 메일 발송을 맡기는 곳(Resend, Inc., 미국)과 국외 이전 항목을 안내했어. 아울러 서비스 안의 화폐 이름을 '동전'에서 '조약돌'로 바꾸고, 조약돌 6개를 묶어 부르는 '진주'를 추가했어(가치와 사용 방법은 그대로야)." },
  { date: "2026년 11월 7일", note: "로그인한 회원의 도유 상담실 대화방을 서버에도 저장하고(마지막 대화 후 30일 보관, 탈퇴 시 삭제) 다시 로그인하거나 다른 기기에서 이어 볼 수 있게 한다는 안내를 추가하고, 개인정보 보호책임자·권리 행사 방법·법정대리인·권리침해 구제 기관, 파기 절차와 방법, 법령에 따라 보관하는 정보(결제 시작 후 적용), 접속 IP 속도 제한 기록, 호스팅 위탁(Vercel), 안전성 확보 조치와 쿠키 삭제 방법을 보완했어. 또 기억해 둔 사람에 붙이는 이름으로 실명도 쓸 수 있게 하고, 이 이름이 풀이 호칭을 위해 AI 서비스에 전달될 수 있다는 안내를 추가하고, AI 풀이를 위한 국외 이전(미국 Anthropic)의 이전받는 자·국가·시점·방법·목적·보유기간·거부 방법을 안내했어." },
  { date: "2026년 10월 25일", note: "문의 이메일을 하나(ireureum@gmail.com)로 정리하고, 운영자 표기를 단순하게 바꿨어." },
  { date: "2026년 10월 19일", note: "카카오 계정에서 서비스 연결을 끊으면 저장된 회원 정보가 자동으로 삭제된다는 안내를 추가했어." },
  { date: "2026년 10월 18일", note: "생년월일시 기억하기(선택), 고민 통계(선택), 사용후기 수집 항목과 보관 기간을 추가하고, 동의 기록(시각·동의서 버전) 저장을 안내했어." },
  { date: "2026년 10월 16일", note: "최초 시행" },
] as const;
/** 동의 문구가 바뀌면 올려요. profiles / concern_logs 에 동의 당시 버전이 함께 남아요. */
export const CONSENT_VERSION = "2026-11-22";

/**
 * 전자상거래법에 따라 사이트에 항상 보여줘야 하는 사업자 정보예요. (사업자등록증 기준)
 * 바뀌면 여기만 고치면 푸터와 약관·환불 안내에 모두 반영돼요.
 * - mailOrderNo: 통신판매업 신고를 마치면 신고번호로 바꿔요. 비어 있으면 "신고 준비 중"으로 보여요.
 * - phone: 고객센터 전화번호가 정해지면 넣어요. 비어 있으면 표시하지 않아요.
 * - 사업장 주소가 바뀌면(이사 등) 사업자등록 정정과 함께 여기도 고쳐요.
 */
export const BUSINESS_INFO = {
  tradeName: "이르름",
  representative: "신주영",
  registrationNo: "328-33-01808",
  mailOrderNo: "",
  address: "서울특별시 강남구 일원로14길 25, 101동 609호",
  phone: "010-9444-0516",
  hosting: "Vercel Inc.",
} as const;

/** 사업자 정보를 "이름: 값" 목록으로 만들어요. (푸터·약관·환불 안내에서 같이 써요) */
export function businessInfoLines(info: { tradeName: string; representative: string; registrationNo: string; mailOrderNo: string; address: string; phone: string; hosting: string } = BUSINESS_INFO, email: string = CONTACT_EMAILS[0]): Array<[string, string]> {
  const lines: Array<[string, string]> = [
    ["상호", info.tradeName],
    ["대표자", info.representative],
    ["사업자등록번호", info.registrationNo],
    ["통신판매업 신고번호", info.mailOrderNo || "신고 준비 중"],
    ["사업장 주소", info.address],
  ];
  if (info.phone) lines.push(["전화", info.phone]);
  lines.push(["이메일", email], ["호스팅 서비스 제공", info.hosting]);
  return lines;
}
