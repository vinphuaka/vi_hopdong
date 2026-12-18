import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Lock,
  X,
  EyeOff,
  Plus,
  Download,
  Send,
  Loader2,
  AlertCircle,
  FileText,
  ListChecks,
  ScanText,
} from 'lucide-react';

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

// Tô nổi bật các token ẩn danh dạng [CONG_TY_1], [MST_1], [CUSTOM_1]...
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

export function MaskPreviewModal({
  isOpen,
  preview,
  userRole,
  extraKeywords = [],
  remasking = false,
  analyzing = false,
  error = '',
  onUpdateExtraKeywords,
  onConfirmAnalyze,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState('preview'); // 'preview' | 'mapping'
  const [keywordInput, setKeywordInput] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('preview');
    setKeywordInput('');
    const onKey = (e) => {
      if (e.key === 'Escape' && !analyzing) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, analyzing, onClose]);

  if (!isOpen || !preview) return null;

  const pii = preview.pii_summary || {
    enabled: true,
    total_masked: 0,
    counts_by_type: {},
    mapping_encrypted: true,
  };
  const entries = Object.entries(pii.counts_by_type || {});
  const maskedItems = preview.masked_items || [];
  const roleLabel = userRole === 'SELLER' ? 'Bên Bán (SELLER)' : 'Bên Mua (BUYER)';

  // Thêm từ khóa nhạy cảm cần che bổ sung rồi yêu cầu ẩn danh lại cục bộ
  const handleAddKeyword = async (e) => {
    e.preventDefault();
    const raw = keywordInput.trim();
    if (!raw || raw.length < 2) return;
    const candidates = raw
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
    if (candidates.length === 0) return;

    const existingLower = new Set(extraKeywords.map((k) => k.toLowerCase()));
    const nextList = [...extraKeywords];
    for (const item of candidates) {
      if (!existingLower.has(item.toLowerCase())) {
        existingLower.add(item.toLowerCase());
        nextList.push(item);
      }
    }
    setKeywordInput('');
    if (nextList.length !== extraKeywords.length) {
      await onUpdateExtraKeywords(nextList);
    }
  };

  // Gỡ một từ khóa bổ sung và cập nhật lại bản xem trước
  const handleRemoveKeyword = async (kwToRemove) => {
    const nextList = extraKeywords.filter((k) => k !== kwToRemove);
    await onUpdateExtraKeywords(nextList);
  };

  // Tải xuống tệp văn bản đã ẩn danh (.txt) để người dùng lưu hoặc kiểm tra ngoài trình duyệt
  const handleDownloadMaskedTxt = () => {
    const baseName = (preview.filename || 'hop_dong').replace(/\.[^.]+$/, '');
    const blob = new Blob([preview.masked_text_preview || ''], {
      type: 'text/plain;charset=utf-8',
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${baseName}_da_an_danh_pii.txt`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const busy = remasking || analyzing;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mask-preview-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-xl border border-[#CBD5E1] bg-white shadow-2xl">
        {/* Phần đầu cửa sổ xem trước */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#059669] text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="mask-preview-modal-title"
                  className="font-serif text-lg font-bold text-[#0F172A]"
                >
                  Xem trước tệp đã ẩn danh PII
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#047857]">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Chưa gửi tới AI bên thứ 3
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-[#475569]">
                Tệp: <strong className="text-[#0F172A]">{preview.filename}</strong> · Vai trò:{' '}
                <strong className="text-[#0F172A]">{roleLabel}</strong>
                {preview.ocr_used ? (
                  <span className="ml-2 inline-flex items-center gap-1 rounded bg-[#EFF6FF] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#1D4ED8]">
                    <ScanText className="h-3 w-3" aria-hidden="true" />
                    OCR
                  </span>
                ) : null}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={analyzing}
            aria-label="Đóng cửa sổ xem trước ẩn danh"
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Thống kê PII đã che & ô thêm từ khóa nhạy cảm cần ẩn thêm */}
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <EyeOff className="h-4 w-4 text-[#059669]" aria-hidden="true" />
              <span className="text-xs font-bold text-[#0F172A] tabular-nums">
                Đã phát hiện và ẩn danh {pii.total_masked} thực thể nhạy cảm cục bộ
              </span>
            </div>
            <button
              type="button"
              onClick={handleDownloadMaskedTxt}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#334155] transition-colors hover:bg-[#F1F5F9] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tải bản đã ẩn (.txt)</span>
            </button>
          </div>

          {entries.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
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
          ) : (
            <p className="text-xs text-[#64748B]">
              Không phát hiện thực thể PII tự động nào trong văn bản. Nếu có tên viết tắt, mã dự án hoặc thông tin riêng muốn che, hãy thêm ở ô bên dưới.
            </p>
          )}

          {/* Ô thêm nhanh từ khóa nhạy cảm cần che thêm trước khi gửi AI */}
          <form onSubmit={handleAddKeyword} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              disabled={busy}
              placeholder="Còn sót thông tin cần che? Nhập từ khóa (vd: tên viết tắt, tên người liên hệ, mã dự án)..."
              className="min-w-[240px] flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={busy || keywordInput.trim().length < 2}
              className="inline-flex items-center gap-1 rounded-lg border border-[#059669] bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#D1FAE5] disabled:opacity-50"
            >
              {remasking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Ẩn thêm</span>
            </button>
          </form>

          {extraKeywords.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#64748B]">Đang ẩn bổ sung:</span>
              {extraKeywords.map((kw) => (
                <span
                  key={kw}
                  className="inline-flex items-center gap-1 rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-2.5 py-0.5 text-[11px] font-semibold text-[#C2410C]"
                >
                  <span>{kw}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveKeyword(kw)}
                    disabled={busy}
                    aria-label={`Bỏ từ khóa ${kw}`}
                    className="rounded-full p-0.5 hover:bg-[#FFEDD5] disabled:opacity-50"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {/* Thanh chuyển chế độ xem: Văn bản đã ẩn / Bảng đối chiếu */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 pt-2.5">
          <div className="flex gap-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'preview'}
              onClick={() => setActiveTab('preview')}
              className={`inline-flex items-center gap-1.5 border-b-2 px-3 pb-2.5 text-xs font-semibold transition-colors ${
                activeTab === 'preview'
                  ? 'border-[#059669] text-[#0F172A]'
                  : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Nội dung tệp đã ẩn (sẽ gửi cho AI)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'mapping'}
              onClick={() => setActiveTab('mapping')}
              className={`inline-flex items-center gap-1.5 border-b-2 px-3 pb-2.5 text-xs font-semibold transition-colors ${
                activeTab === 'mapping'
                  ? 'border-[#059669] text-[#0F172A]'
                  : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bảng đối chiếu đã ẩn ({maskedItems.length})</span>
            </button>
          </div>
          <span className="pb-2 text-[11px] text-[#64748B] tabular-nums">
            {(preview.masked_text_preview || '').length.toLocaleString('vi-VN')} ký tự
          </span>
        </div>

        {/* Nội dung chính có thể cuộn */}
        <div className="legal-scroll flex-1 overflow-y-auto px-6 py-4">
          {error ? (
            <div
              role="alert"
              className="mb-3 flex items-center gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs font-medium text-[#B91C1C]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          {activeTab === 'preview' ? (
            <div className="whitespace-pre-wrap rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 font-mono text-xs leading-relaxed text-[#1E293B]">
              {renderHighlightedMaskedText(preview.masked_text_preview)}
            </div>
          ) : maskedItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-8 text-center text-xs text-[#64748B]">
              Chưa có mục thông tin nào được ẩn danh.
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-[#E2E8F0]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                  <tr>
                    <th className="px-3.5 py-2.5">Token gửi cho AI</th>
                    <th className="px-3.5 py-2.5">Loại thông tin</th>
                    <th className="px-3.5 py-2.5">Giá trị gốc đã được che</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] bg-white">
                  {maskedItems.map((item) => (
                    <tr key={item.token} className="hover:bg-[#F8FAFC]">
                      <td className="px-3.5 py-2 font-mono font-bold text-[#065F46]">
                        <span className="rounded border border-[#6EE7B7] bg-[#D1FAE5] px-1.5 py-0.5 text-[11px]">
                          {item.token}
                        </span>
                      </td>
                      <td className="px-3.5 py-2 text-[#475569]">
                        {PII_LABELS[item.entity_type] || item.entity_type}
                      </td>
                      <td className="px-3.5 py-2 font-mono text-[#0F172A] break-words">
                        {item.original}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Thanh hành động cuối cửa sổ */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3.5 rounded-b-xl">
          <p className="text-[11px] text-[#64748B]">
            Chỉ nội dung ở tab <strong>Nội dung tệp đã ẩn</strong> mới được gửi lên model AI để phân tích rủi ro.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={analyzing}
              className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#334155] transition-colors hover:bg-[#F1F5F9] disabled:opacity-50"
            >
              Hủy / Chọn lại tệp
            </button>
            <button
              type="button"
              onClick={onConfirmAnalyze}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1E293B] disabled:opacity-65"
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Đang phân tích AI…</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5 text-[#FF751F]" aria-hidden="true" />
                  <span>Xác nhận &amp; Gửi AI phân tích</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
