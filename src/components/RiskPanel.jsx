import React, { useState } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  Info,
  Copy,
  Check,
  BookOpen,
  FilePlus2,
  Crosshair,
  MessageSquarePlus,
} from 'lucide-react';

const SEVERITY_META = {
  HIGH: {
    label: 'Rủi ro CAO',
    badge: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    border: 'border-l-[#DC2626]',
    Icon: AlertTriangle,
  },
  MEDIUM: {
    label: 'Trung bình',
    badge: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    border: 'border-l-[#D97706]',
    Icon: AlertCircle,
  },
  LOW: {
    label: 'Lưu ý thấp',
    badge: 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]',
    border: 'border-l-[#0369A1]',
    Icon: Info,
  },
};

function ScoreRing({ score }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference;
  const strokeColor = score >= 75 ? '#059669' : score >= 50 ? '#D97706' : '#DC2626';

  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="6" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="6"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-base font-bold text-[#0F172A] tabular-nums">{score}</span>
        <span className="text-[9px] font-semibold uppercase text-[#64748B]">/100</span>
      </div>
    </div>
  );
}

export function RiskPanel({
  analysis,
  activeItemId,
  onSelectRisk,
  onAskAboutQuote,
}) {
  const [filter, setFilter] = useState('ALL');
  const [copiedId, setCopiedId] = useState(null);

  const risks = analysis.risks || [];
  const missingClauses = analysis.missing_clauses || [];
  const filteredRisks =
    filter === 'ALL' ? risks : risks.filter((r) => r.severity === filter);

  const handleCopy = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Bỏ qua âm thầm nếu không thể sao chép vào khay nhớ tạm
    }
  };

  return (
    <div className="space-y-5">
      {/* Thẻ điểm đánh giá tổng quan */}
      <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4">
        <div className="flex items-start gap-4">
          <ScoreRing score={analysis.overall_score} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-[#0F172A]">Đánh giá An toàn Pháp lý</h3>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                  analysis.user_role === 'BUYER'
                    ? 'bg-[#E0F2FE] text-[#0369A1]'
                    : 'bg-[#FEF3C7] text-[#92400E]'
                }`}
              >
                Bảo vệ: {analysis.user_role === 'BUYER' ? 'BÊN MUA' : 'BÊN BÁN'}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#334155]">{analysis.summary}</p>
          </div>
        </div>
      </div>

      {/* Thanh lọc mức độ rủi ro */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#334155]">
          Rủi ro pháp lý phát hiện ({filteredRisks.length})
        </h3>
        <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-0.5 text-[11px]">
          {['ALL', 'HIGH', 'MEDIUM', 'LOW'].map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setFilter(sev)}
              className={`rounded-md px-2 py-1 font-semibold transition-colors ${
                filter === sev
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {sev === 'ALL' ? 'Tất cả' : sev}
            </button>
          ))}
        </div>
      </div>

      {/* Danh sách thẻ rủi ro */}
      {filteredRisks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-xs text-[#475569]">
          Không phát hiện rủi ro pháp lý nào trong bộ lọc hiện tại.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRisks.map((risk) => {
            const meta = SEVERITY_META[risk.severity] || SEVERITY_META.MEDIUM;
            const SevIcon = meta.Icon;
            const isActive = activeItemId === risk.id;
            return (
              <article
                key={risk.id}
                id={`finding-card-${risk.id}`}
                className={`rounded-xl border border-[#E2E8F0] border-l-4 bg-white p-4 transition-shadow ${
                  meta.border
                } ${isActive ? 'ring-2 ring-[#0369A1] shadow-sm' : 'hover:shadow-xs'}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}
                    >
                      <SevIcon className="h-3 w-3" aria-hidden="true" />
                      {meta.label}
                    </span>
                    <span className="rounded bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold text-[#334155]">
                      {risk.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSelectRisk(risk.id)}
                      title="Cuộn đến điều khoản gốc"
                      className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] px-2 py-1 text-[11px] font-medium text-[#334155] hover:border-[#0369A1] hover:text-[#0369A1]"
                    >
                      <Crosshair className="h-3 w-3" aria-hidden="true" />
                      <span>Vị trí</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAskAboutQuote(risk.exact_quote)}
                      title="Hỏi AI chuyên sâu về điều khoản này"
                      className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] px-2 py-1 text-[11px] font-medium text-[#334155] hover:border-[#0369A1] hover:text-[#0369A1]"
                    >
                      <MessageSquarePlus className="h-3 w-3" aria-hidden="true" />
                      <span>Hỏi AI</span>
                    </button>
                  </div>
                </div>

                <h4 className="mt-2 text-sm font-bold text-[#0F172A]">{risk.title}</h4>

                {risk.exact_quote ? (
                  <blockquote className="mt-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-serif text-xs italic text-[#334155]">
                    “{risk.exact_quote}”
                  </blockquote>
                ) : null}

                <p className="mt-2 text-xs leading-relaxed text-[#334155]">{risk.explanation}</p>

                {/* Căn cứ pháp lý từ RAG */}
                <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-[#BAE6FD] bg-[#F0F9FF] px-2.5 py-1 text-[11px] font-semibold text-[#0369A1]">
                  <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Căn cứ: {risk.legal_reference}</span>
                </div>

                {/* Đề xuất chỉnh sửa kèm nút sao chép 1 chạm */}
                {risk.suggested_fix ? (
                  <div className="mt-3 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5]/60 p-3">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#065F46]">
                        Đề xuất chỉnh sửa câu chữ
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(risk.id, risk.suggested_fix)}
                        className="inline-flex items-center gap-1 rounded border border-[#6EE7B7] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#047857] hover:bg-[#ECFDF5]"
                      >
                        {copiedId === risk.id ? (
                          <>
                            <Check className="h-3 w-3" aria-hidden="true" />
                            <span>Đã chép</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            <span>Sao chép</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-[#064E3B]">{risk.suggested_fix}</p>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {/* Mục các điều khoản quan trọng bị thiếu */}
      {missingClauses.length > 0 ? (
        <div className="pt-2 border-t border-[#E2E8F0]">
          <div className="mb-3 flex items-center gap-2">
            <FilePlus2 className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#334155]">
              Điều khoản quan trọng bị thiếu ({missingClauses.length})
            </h3>
          </div>
          <div className="space-y-3">
            {missingClauses.map((mc, idx) => {
              const copyKey = `missing-${idx}`;
              return (
                <article
                  key={copyKey}
                  className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/60 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-[#78350F]">{mc.clause_name}</h4>
                    <span className="rounded bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#92400E]">
                      Mức ưu tiên: {mc.importance}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#78350F]/90">{mc.reason}</p>
                  <p className="mt-1 font-mono text-[11px] text-[#92400E]">{mc.legal_reference}</p>
                  {mc.sample_clause ? (
                    <div className="mt-2.5 rounded-lg border border-[#FCD34D] bg-white p-2.5">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-[#64748B]">
                          Điều khoản mẫu gợi ý bổ sung
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(copyKey, mc.sample_clause)}
                          className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] px-2 py-0.5 text-[10px] font-semibold text-[#334155] hover:bg-[#F8FAFC]"
                        >
                          {copiedId === copyKey ? (
                            <>
                              <Check className="h-3 w-3 text-[#059669]" aria-hidden="true" />
                              <span>Đã chép</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              <span>Sao chép mẫu</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-xs leading-relaxed text-[#1E293B]">{mc.sample_clause}</p>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
