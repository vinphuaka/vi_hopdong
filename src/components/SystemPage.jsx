import React, { useState } from 'react';
import {
  Activity,
  Database,
  Cpu,
  ScanText,
  RefreshCw,
  BookOpen,
} from 'lucide-react';
import { systemApi } from '../services/api';

const B2B_CHECKLIST = [
  {
    group: 'Chủ thể ký kết',
    law: 'Điều 117, 142–143 BLDS 2015',
    check: 'Kiểm tra thẩm quyền người ký (Phó Giám đốc/Trưởng phòng phải có Giấy ủy quyền hợp lệ), MST & địa chỉ.',
  },
  {
    group: 'Phạt vi phạm',
    law: 'Điều 300–301 LTM 2005',
    check: 'Bắt mọi mức phạt vượt trần 8% hoặc tính trên tổng giá trị hợp đồng thay vì phần nghĩa vụ bị vi phạm.',
  },
  {
    group: 'Bồi thường thiệt hại',
    law: 'Điều 302–307 LTM 2005',
    check: 'Tách bạch phạt vi phạm với bồi thường thiệt hại thực tế; cảnh báo điều khoản loại trừ trách nhiệm bất cân xứng.',
  },
  {
    group: 'Giao nhận & Chuyển rủi ro',
    law: 'Điều 57–61 LTM 2005',
    check: 'Xác định rõ địa điểm giao hàng, bên chịu phí vận chuyển và thời điểm chuyển giao rủi ro mất mát/hư hỏng.',
  },
  {
    group: 'Thanh toán & Lãi chậm trả',
    law: 'Điều 50, 55, 306 LTM 2005',
    check: 'Bảo vệ Bên Mua trước yêu cầu trả trước 80–100%; bảo vệ Bên Bán với điều khoản lãi chậm trả nợ quá hạn.',
  },
  {
    group: 'Chất lượng & Khiếu nại',
    law: 'Điều 39, 44, 318 LTM 2005',
    check: 'Cảnh báo thời hạn khiếu nại quá ngắn (VD: 24h) so với mốc luật định 3 tháng số lượng / 6 tháng chất lượng.',
  },
];

export function SystemPage({ health, onHealthUpdated }) {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const h = await systemApi.health();
      onHealthUpdated?.(h);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-2xl font-bold text-[#0F172A]">
          Hệ thống &amp; Bảo mật
        </h1>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Các thẻ thông số hệ thống thời gian thực */}
      <div id="sec-health" className="scroll-mt-40 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Cơ sở dữ liệu</span>
            <Database className="h-4 w-4 text-[#0369A1]" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-lg font-bold uppercase text-[#0F172A]">
            {health?.db_type || 'Đang tải…'}
          </div>
          <p className="mt-1 text-[11px] text-[#475569]">SQLAlchemy 4 bảng chuẩn ERD (SQLite ↔ Supabase)</p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">LLM Provider</span>
            <Cpu className="h-4 w-4 text-[#059669]" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-lg font-bold text-[#0F172A]">
            {health?.llm_provider || 'Đang tải…'}
          </div>
          <p className="mt-1 text-[11px] text-[#475569]">Hỗ trợ chuyển linh hoạt Gemini / Ollama / Local RAG</p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Smart OCR Engine</span>
            <ScanText className="h-4 w-4 text-[#FF751F]" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-lg font-bold text-[#0F172A]">
            {health?.ocr_ready ? health.ocr_engine : 'Chưa kích hoạt'}
          </div>
          <p className="mt-1 text-[11px] text-[#475569]">Tự kích hoạt khi PDF &lt; 100 ký tự/trang hoặc ảnh scan</p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Chỉ mục RAG Luật VN</span>
            <Activity className="h-4 w-4 text-[#0369A1]" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-lg font-bold text-[#0F172A] tabular-nums">
            {health ? `${health.rag_docs_count} điều luật` : 'Đang tải…'}
          </div>
          <p className="mt-1 text-[11px] text-[#475569]">
            Backend: <span className="font-mono">{health?.rag_backend || 'chromadb+bm25'}</span>
          </p>
        </div>
      </div>

      {/* Bảng danh mục kiểm tra pháp lý B2B */}
      <section id="sec-checklist" className="scroll-mt-40 rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#FF751F]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#0F172A]">
            Bộ Checklist Pháp lý B2B Chuẩn hóa (Luật Thương mại 2005 &amp; BLDS 2015)
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {B2B_CHECKLIST.map((row) => (
            <div key={row.group} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div className="text-xs font-bold text-[#0F172A]">{row.group}</div>
              <div className="mt-0.5 font-mono text-[10px] font-semibold text-[#C2410C]">{row.law}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">{row.check}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
