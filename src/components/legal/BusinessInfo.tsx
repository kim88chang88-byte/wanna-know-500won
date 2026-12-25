import { businessInfoLines } from "@/lib/siteInfo";

/** 사업자 정보(상호·대표자·사업자등록번호·통신판매업 신고번호·주소·연락처). 푸터와 약관·환불 안내 아래에 같이 써요. */
export default function BusinessInfo({ className = "" }: { className?: string }) {
  const lines = businessInfoLines();
  return (
    <div data-testid="business-info" className={`text-[11px] leading-relaxed text-hanok-muted ${className}`}>
      <p>
        {lines.map(([label, value], i) => (
          <span key={label}>
            {i > 0 && <span aria-hidden="true"> | </span>}
            <span className="whitespace-nowrap"><b className="font-semibold">{label}</b> {value}</span>
          </span>
        ))}
      </p>
    </div>
  );
}
