import React, { useState } from 'react';
import {
  FileText,
  Clock,
  Trash2,
  Plus,
  ScanText,
  ShieldAlert,
  X,
} from 'lucide-react';

function scoreBadgeStyle(score) {
  if (score >= 75) return 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
  if (score >= 50) return 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
  return 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
}

export function Sidebar({
  isOpen,
  onClose,
  history,
  activeId,
  loading,
  onSelect,
  onDelete,
  onNew,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  if (!isOpen) return null;

  return (
    <>
      {/* Lớp nền mờ trên di động */}
      <div
        className="fixed inset-0 z-30 bg-[#0F172A]/40 lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label="Lịch sử rà soát hợp đồng"
        className="fixed inset-y-0 left-0 z-40 flex w-68 shrink-0 flex-col border-r border-[#E2E8F0] bg-white lg:sticky lg:top-[94px] lg:z-auto lg:h-[calc(100vh-94px)]"
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#0369A1]" aria-hidden="true" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#334155]">
              Lịch sử rà soát ({history.length})
            </h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onNew}
              title="Tạo phiên rà soát mới"
              aria-label="Tạo phiên rà soát mới"
              className="rounded-md p-1.5 text-[#0369A1] transition-colors hover:bg-[#F0F9FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng thanh lịch sử"
              className="rounded-md p-1.5 text-[#64748B] transition-colors hover:bg-[#F1F5F9] lg:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="legal-scroll flex-1 overflow-y-auto p-3 space-y-2">
          {loading ? (
            <div className="space-y-2" role="status" aria-busy="true" aria-label="Đang tải lịch sử…">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-lg bg-[#F1F5F9]" />
              ))}
            </div>
          ) : history.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 text-center">
              <FileText className="mx-auto h-7 w-7 text-[#94A3B8]" aria-hidden="true" />
              <p className="mt-2 text-xs font-semibold text-[#334155]">Chưa có hợp đồng nào</p>
              <p className="mt-1 text-[11px] text-[#64748B]">
                Tải hợp đồng B2B đầu tiên để lưu trữ lịch sử phân tích &amp; hỏi đáp.
              </p>
            </div>
          ) : (
            history.map((item) => {
              const isActive = item.analysis_id === activeId;
              const isConfirming = confirmDeleteId === item.analysis_id;
              return (
                <div
                  key={item.analysis_id}
                  className={`group rounded-lg border p-3 transition-colors ${
                    isActive
                      ? 'border-[#0369A1] bg-[#F0F9FF]'
                      : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(item.analysis_id)}
                    className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1] rounded"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-[#0F172A]" title={item.filename}>
                        {item.filename}
                      </p>
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${scoreBadgeStyle(
                          item.overall_score,
                        )}`}
                      >
                        {item.overall_score}đ
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span
                        className={`rounded px-1.5 py-0.5 font-semibold ${
                          item.user_role === 'BUYER'
                            ? 'bg-[#E0F2FE] text-[#0369A1]'
                            : 'bg-[#FEF3C7] text-[#92400E]'
                        }`}
                      >
                        {item.user_role === 'BUYER' ? 'Bên Mua' : 'Bên Bán'}
                      </span>
                      {item.ocr_used ? (
                        <span className="inline-flex items-center gap-0.5 rounded bg-[#F1F5F9] px-1.5 py-0.5 font-medium text-[#334155]">
                          <ScanText className="h-2.5 w-2.5" aria-hidden="true" />
                          OCR
                        </span>
                      ) : null}
                      <span className="inline-flex items-center gap-0.5 text-[#64748B] tabular-nums">
                        <ShieldAlert className="h-2.5 w-2.5 text-[#DC2626]" aria-hidden="true" />
                        {item.risks_count} rủi ro · {item.rule_errors_count} lỗi số
                      </span>
                    </div>
                  </button>

                  <div className="mt-2 flex items-center justify-between border-t border-[#E2E8F0]/70 pt-1.5">
                    <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
                      {new Date(item.created_at).toLocaleString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {isConfirming ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(item.analysis_id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-[#B91C1C]"
                        >
                          Xóa
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded border border-[#CBD5E1] px-1.5 py-0.5 text-[10px] text-[#475569] hover:bg-white"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.analysis_id)}
                        aria-label={`Xóa bản phân tích ${item.filename}`}
                        className="rounded p-1 text-[#94A3B8] opacity-75 transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626] group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
