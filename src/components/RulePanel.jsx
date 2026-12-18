import React from 'react';
import {
  Calculator,
  FileWarning,
  Link2Off,
  CalendarClock,
  CheckCircle2,
  Crosshair,
  Percent,
} from 'lucide-react';

const RULE_META = {
  ARITHMETIC: { label: 'Sai phép tính bảng giá', Icon: Calculator },
  VAT_MISMATCH: { label: 'Sai thuế VAT', Icon: Percent },
  NUMBER_TEXT_MISMATCH: { label: 'Lệch tiền Bằng số / Bằng chữ', Icon: FileWarning },
  BROKEN_REFERENCE: { label: 'Dẫn chiếu Điều/Khoản hỏng', Icon: Link2Off },
  TIMELINE_CONFLICT: { label: 'Xung đột mốc thời gian', Icon: CalendarClock },
};

export function RulePanel({ ruleErrors = [], activeItemId, onSelectRule }) {
  if (ruleErrors.length === 0) {
    return (
      <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-6 text-center">
        <CheckCircle2 className="mx-auto h-8 w-8 text-[#059669]" aria-hidden="true" />
        <h3 className="mt-2.5 text-sm font-bold text-[#064E3B]">
          Không có lỗi số học hay dẫn chiếu
        </h3>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {ruleErrors.map((err) => {
          const meta = RULE_META[err.error_type] || RULE_META.ARITHMETIC;
          const TypeIcon = meta.Icon;
          const isActive = activeItemId === err.id;
          return (
            <article
              key={err.id}
              id={`finding-card-${err.id}`}
              className={`rounded-xl border border-[#E2E8F0] border-l-4 border-l-[#DC2626] bg-white p-4 transition-shadow ${
                isActive ? 'ring-2 ring-[#0369A1] shadow-sm' : 'hover:shadow-xs'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-bold text-[#B91C1C]">
                  <TypeIcon className="h-3 w-3" aria-hidden="true" />
                  {meta.label}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectRule(err.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] px-2 py-1 text-[11px] font-medium text-[#334155] hover:border-[#0369A1] hover:text-[#0369A1]"
                >
                  <Crosshair className="h-3 w-3" aria-hidden="true" />
                  <span>Vị trí</span>
                </button>
              </div>

              <h4 className="mt-2 text-sm font-bold text-[#0F172A]">{err.title}</h4>

              {/* Lưới so sánh giá trị đúng và giá trị trong hợp đồng (tabular-nums) */}
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5]/60 p-2.5">
                  <span className="block text-[10px] font-bold uppercase text-[#047857]">
                    Đúng (Expected)
                  </span>
                  <span className="mt-0.5 block font-mono text-xs font-bold text-[#064E3B] tabular-nums">
                    {err.expected_value}
                  </span>
                </div>
                <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2]/75 p-2.5">
                  <span className="block text-[10px] font-bold uppercase text-[#B91C1C]">
                    Hợp đồng ghi (Actual)
                  </span>
                  <span className="mt-0.5 block font-mono text-xs font-bold text-[#991B1B] tabular-nums">
                    {err.actual_value}
                  </span>
                </div>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[#475569]">{err.explanation}</p>
            </article>
          );
        })}
    </div>
  );
}
