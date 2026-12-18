import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Search,
  FileText,
  ShieldAlert,
  Calculator,
  ScanText,
  Trash2,
  MessageSquareText,
  ExternalLink,
  LogIn,
} from 'lucide-react';

function scoreBadgeStyle(score) {
  if (score >= 75) return 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
  if (score >= 50) return 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
  return 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
}

export function HistoryPage({
  user,
  history,
  loading,
  roleFilter = 'ALL',
  onRoleFilterChange,
  onOpenAuth,
  onNewReview,
  onOpenContract,
  onOpenContractChat,
  onDeleteContract,
}) {
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const setRoleFilter = onRoleFilterChange || (() => {});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter((item) => {
      if (roleFilter !== 'ALL' && item.user_role !== roleFilter) return false;
      if (q && !item.filename.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [history, search, roleFilter]);

  const stats = useMemo(() => {
    if (history.length === 0) {
      return { total: 0, avgScore: 0, totalRisks: 0, totalRules: 0 };
    }
    const sumScore = history.reduce((acc, i) => acc + (i.overall_score || 0), 0);
    const totalRisks = history.reduce((acc, i) => acc + (i.risks_count || 0), 0);
    const totalRules = history.reduce((acc, i) => acc + (i.rule_errors_count || 0), 0);
    return {
      total: history.length,
      avgScore: Math.round(sumScore / history.length),
      totalRisks,
      totalRules,
    };
  }, [history]);

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-[#CBD5E1] bg-white p-10 shadow-xs">
          <Clock className="mx-auto h-11 w-11 text-[#FF751F]" aria-hidden="true" />
          <h1 className="mt-4 font-serif text-2xl font-bold text-[#0F172A]">
            Lịch sử rà soát hợp đồng
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#475569]">
            Đăng nhập tài khoản để lưu trữ, tìm kiếm và mở lại toàn bộ báo cáo phân tích rủi ro cùng lịch sử hỏi đáp AI của doanh nghiệp.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B]"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Đăng nhập ngay</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 space-y-6">
      {/* Hàng tiêu đề */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-serif text-2xl font-bold text-[#0F172A]">
          Lịch sử rà soát
        </h1>
      </div>

      {/* Các thẻ thống kê tổng quan KPI */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            Tổng hợp đồng
          </span>
          <div className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
            {stats.total}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            Điểm an toàn TB
          </span>
          <div className="mt-1 font-mono text-2xl font-bold text-[#0369A1] tabular-nums">
            {stats.avgScore}/100
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            Rủi ro pháp lý
          </span>
          <div className="mt-1 font-mono text-2xl font-bold text-[#DC2626] tabular-nums">
            {stats.totalRisks}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            Lỗi Rule Engine
          </span>
          <div className="mt-1 font-mono text-2xl font-bold text-[#C2410C] tabular-nums">
            {stats.totalRules}
          </div>
        </div>
      </div>

      {/* Thanh tìm kiếm và lọc vai trò */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên tệp hợp đồng…"
            aria-label="Tìm theo tên tệp hợp đồng"
            className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#FF751F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]/25"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1 text-xs">
          {[
            { id: 'ALL', label: 'Tất cả vai trò' },
            { id: 'BUYER', label: 'Bên Mua' },
            { id: 'SELLER', label: 'Bên Bán' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRoleFilter(opt.id)}
              className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                roleFilter === opt.id
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Danh sách lịch sử */}
      {loading ? (
        <div className="space-y-3" role="status" aria-busy="true">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-[#E2E8F0]/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center">
          <FileText className="mx-auto h-10 w-10 text-[#94A3B8]" aria-hidden="true" />
          <h2 className="mt-3 text-sm font-bold text-[#0F172A]">
            {history.length === 0 ? 'Chưa có hợp đồng nào được rà soát' : 'Không tìm thấy kết quả phù hợp'}
          </h2>
          <p className="mt-1 text-xs text-[#64748B]">
            {history.length === 0
              ? 'Tải tệp hợp đồng đầu tiên để bắt đầu.'
              : 'Thử đổi từ khóa tìm kiếm hoặc bỏ lọc vai trò.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isConfirming = confirmDeleteId === item.analysis_id;
            return (
              <article
                key={item.analysis_id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4 transition-colors hover:border-[#CBD5E1] sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border font-mono font-bold tabular-nums ${scoreBadgeStyle(
                      item.overall_score,
                    )}`}
                  >
                    <span className="text-sm leading-none">{item.overall_score}</span>
                    <span className="text-[9px] font-semibold opacity-80">/100</span>
                  </div>

                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-[#0F172A]" title={item.filename}>
                      {item.filename}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                          item.user_role === 'BUYER'
                            ? 'bg-[#E0F2FE] text-[#0369A1]'
                            : 'bg-[#FEF3C7] text-[#92400E]'
                        }`}
                      >
                        {item.user_role === 'BUYER' ? 'Bên Mua (BUYER)' : 'Bên Bán (SELLER)'}
                      </span>
                      {item.ocr_used ? (
                        <span className="inline-flex items-center gap-1 rounded bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#334155]">
                          <ScanText className="h-3 w-3" aria-hidden="true" />
                          Smart OCR
                        </span>
                      ) : null}
                      <span className="inline-flex items-center gap-1 text-[#475569] tabular-nums">
                        <ShieldAlert className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                        {item.risks_count} rủi ro
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#475569] tabular-nums">
                        <Calculator className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                        {item.rule_errors_count} lỗi số học
                      </span>
                      <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                        {new Date(item.created_at).toLocaleString('vi-VN')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenContract(item.analysis_id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mở Split-View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenContractChat(item.analysis_id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#334155] transition-colors hover:border-[#FF751F] hover:text-[#C2410C]"
                  >
                    <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hỏi AI</span>
                  </button>
                  {isConfirming ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteContract(item.analysis_id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-lg bg-[#DC2626] px-2.5 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
                      >
                        Xác nhận xóa
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs text-[#475569]"
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.analysis_id)}
                      aria-label={`Xóa ${item.filename}`}
                      className="rounded-lg border border-[#E2E8F0] p-2 text-[#64748B] transition-colors hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
