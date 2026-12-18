import React, { useRef, useState } from 'react';
import {
  UploadCloud,
  FileText,
  AlertCircle,
  Loader2,
  X,
  FileCheck2,
  Settings,
} from 'lucide-react';
import { RoleSelector } from './RoleSelector';

const MAX_BYTES = 15 * 1024 * 1024;
const ALLOWED_EXTS = ['.docx', '.pdf', '.jpg', '.jpeg', '.png'];

export function UploadZone({
  user,
  defaultRole = 'BUYER',
  defaultPiiMask = true,
  onAnalyze,
  onPreviewMask,
  onRequireAuth,
  onOpenSettings,
  analyzing,
  previewing = false,
  error,
}) {
  const [userRole, setUserRole] = useState(defaultRole);
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState('');
  const fileInputRef = useRef(null);

  const validateAndSetFile = (candidate) => {
    setLocalError('');
    if (!candidate) return;
    const lowerName = candidate.name.toLowerCase();
    if (!ALLOWED_EXTS.some((ext) => lowerName.endsWith(ext))) {
      setLocalError('Chỉ hỗ trợ .docx, .pdf, .jpg, .png.');
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setLocalError('Tệp vượt quá giới hạn 15 MB.');
      return;
    }
    setFile(candidate);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) validateAndSetFile(dropped);
  };

  const handleStart = async () => {
    setLocalError('');
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!file) {
      setLocalError('Vui lòng chọn tệp hợp đồng.');
      return;
    }
    if (defaultPiiMask && onPreviewMask) {
      await onPreviewMask({ file, userRole, enablePiiMask: true });
      return;
    }
    await onAnalyze({ file, userRole, enablePiiMask: defaultPiiMask });
  };

  const busy = analyzing || previewing;
  const displayError = localError || error;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      {/* Logo thương hiệu tối giản */}
      <div className="mb-6 flex justify-center">
        <img
          src="/logo-full.png"
          alt="VI HOPDONG — PHÂN TÍCH - HỖ TRỢ"
          width="160"
          height="104"
          className="h-[104px] w-[160px] rounded-2xl object-cover shadow-xs ring-1 ring-[#FF751F]/25"
        />
        <h1 className="sr-only">VI HOPDONG — Tải lên hợp đồng</h1>
      </div>

      {/* Thẻ tải hợp đồng trọng tâm (ẩn danh PII và ngưỡng B2B được cấu hình trong Cài đặt) */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-5">
        <RoleSelector value={userRole} onChange={setUserRole} />

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label htmlFor="contract-file-input" className="text-xs font-semibold text-[#475569]">
              Tệp hợp đồng
            </label>
          </div>

          <input
            ref={fileInputRef}
            id="contract-file-input"
            type="file"
            accept=".docx,.pdf,.jpg,.jpeg,.png"
            onChange={(e) => validateAndSetFile(e.target.files?.[0])}
            className="sr-only"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
              dragOver
                ? 'border-[#FF751F] bg-[#FFF7ED]/50'
                : file
                  ? 'border-[#059669] bg-[#ECFDF5]/40'
                  : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#94A3B8]'
            }`}
          >
            {file ? (
              <div className="flex items-center justify-between gap-3 text-left">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#059669] text-white">
                    <FileCheck2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F172A]">{file.name}</p>
                    <p className="font-mono text-xs text-[#64748B] tabular-nums">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9]"
                  >
                    Đổi tệp
                  </button>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    aria-label="Gỡ tệp"
                    className="rounded-lg border border-[#E2E8F0] bg-white p-1.5 text-[#64748B] hover:text-[#DC2626]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-3">
                <UploadCloud className="mx-auto h-10 w-10 text-[#FF751F]" aria-hidden="true" />
                <p className="mt-2.5 text-sm font-semibold text-[#0F172A]">
                  Kéo thả hoặc{' '}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[#C2410C] underline underline-offset-2 hover:text-[#9A3412]"
                  >
                    chọn tệp
                  </button>
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  DOCX, PDF, JPG, PNG · tối đa 15&nbsp;MB · Hỗ trợ OCR
                </p>
              </div>
            )}
          </div>
        </div>

        {displayError ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs font-medium text-[#B91C1C]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{displayError}</span>
          </div>
        ) : null}

        <button
          type="button"
          onClick={handleStart}
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] py-3 text-sm font-bold text-white transition-colors hover:bg-[#1E293B] disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]"
        >
          {previewing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Đang ẩn danh tệp…</span>
            </>
          ) : analyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Đang phân tích…</span>
            </>
          ) : (
            <>
              <FileText className="h-4 w-4 text-[#FF751F]" aria-hidden="true" />
              <span>Phân tích hợp đồng</span>
            </>
          )}
        </button>

        {/* Gợi ý gọn về trạng thái cài đặt ẩn danh PII hiện tại */}
        {onOpenSettings ? (
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#64748B]">
            <span>
              <strong className="text-[#334155]">{defaultPiiMask ? 'Ẩn danh PII đang bật' : 'Ẩn danh PII đang tắt'}</strong>
            </span>
            <span>·</span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1 font-semibold text-[#C2410C] hover:underline"
            >
              <Settings className="h-3 w-3" aria-hidden="true" />
              <span>Cài đặt</span>
            </button>
          </div>
        ) : null}
      </section>

      <p className="mt-5 text-center text-[11px] text-[#94A3B8]">
        Kết quả mang tính tham khảo kỹ thuật &amp; pháp lý (LTM 2005 · BLDS 2015), không thay thế luật sư hành nghề.
      </p>
    </div>
  );
}
