import React, { useEffect } from 'react';
import { ShieldCheck, Lock, X, EyeOff } from 'lucide-react';

const PII_LABELS = {
  CONG_TY: 'Tên Công ty / Tổ chức',
  MST: 'Mã số thuế (MST)',
  STK: 'Số tài khoản ngân hàng',
  CCCD: 'CCCD / CMND',
  SDT: 'Số điện thoại',
  EMAIL: 'Địa chỉ Email',
  DIA_CHI: 'Địa chỉ trụ sở',
  DAI_DIEN: 'Người đại diện',
  CUSTOM: 'Từ khóa nhạy cảm riêng',
};

function renderHighlightedMaskedText(text) {
  if (!text) return null;
  const parts = text.split(/(\[[A-Z_]+_\d+\])/g);
  return parts.map((part, i) =>
    /^\[[A-Z_]+_\d+\]$/.test(part) ? (
      <span
        key={i}
        className="mx-0.5 inline-block rounded border border-[#6EE7B7] bg-[#D1FAE5] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#065F46]"
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );
}

export function PiiModal({ isOpen, onClose, analysis }) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !analysis) return null;

  const pii = analysis.pii_summary || { enabled: false, total_masked: 0, counts_by_type: {}, mapping_encrypted: false };
  const entries = Object.entries(pii.counts_by_type || {});

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pii-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-xl border border-[#CBD5E1] bg-white shadow-xl">
        {/* Phần đầu Modal */}
        <div className="flex items-start justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#059669] text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="pii-modal-title" className="font-serif text-lg font-bold text-[#0F172A]">
                Minh bạch Bảo mật Ẩn danh PII (Privacy-First)
              </h2>
              <p className="text-xs text-[#475569]">
                Bản văn bản đã ẩn danh thực tế gửi lên AI · Bảng ánh xạ được mã hóa Fernet khi lưu CSDL
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ bảo mật PII"
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Thống kê tóm tắt */}
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <EyeOff className="h-4 w-4 text-[#059669]" aria-hidden="true" />
              <span className="text-xs font-bold text-[#0F172A] tabular-nums">
                {pii.enabled
                  ? `Đã ẩn danh ${pii.total_masked} thực thể nhạy cảm trước khi gọi AI`
                  : 'Chế độ ẩn danh PII đã tắt cho phiên này'}
              </span>
            </div>
            {pii.mapping_encrypted ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#047857]">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Fernet Encrypted Mapping (DB Protected)
              </span>
            ) : null}
          </div>

          {entries.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {entries.map(([key, count]) => (
                <div
                  key={key}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs"
                >
                  <span className="font-mono text-[10px] font-bold text-[#0369A1]">[{key}]</span>
                  <span className="text-[#475569]">{PII_LABELS[key] || key}:</span>
                  <span className="font-mono font-bold text-[#0F172A] tabular-nums">{count}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* Xem trước văn bản đã ẩn danh */}
        <div className="legal-scroll flex-1 overflow-y-auto px-6 py-4">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            Nội dung đã ẩn danh gửi tới LLM (không chứa MST, STK, CCCD, Tên công ty gốc)
          </p>
          <div className="whitespace-pre-wrap rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 font-mono text-xs leading-relaxed text-[#1E293B]">
            {renderHighlightedMaskedText(analysis.masked_text_preview)}
          </div>
        </div>

        <div className="flex justify-end border-t border-[#E2E8F0] px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
