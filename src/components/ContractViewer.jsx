import React, { useEffect, useMemo, useRef, useState } from 'react';
import Fuse from 'fuse.js';
import {
  FileText,
  ShieldCheck,
  MessageSquarePlus,
  ScanText,
  Search,
  AlertTriangle,
  Calculator,
} from 'lucide-react';

const SEVERITY_LINE_STYLE = {
  HIGH: 'border-l-4 border-l-[#DC2626] bg-[#FEF2F2]/85 hover:bg-[#FEE2E2]/80',
  MEDIUM: 'border-l-4 border-l-[#D97706] bg-[#FFFBEB]/90 hover:bg-[#FEF3C7]/80',
  LOW: 'border-l-4 border-l-[#0369A1] bg-[#F0F9FF]/90 hover:bg-[#E0F2FE]/80',
};

const SEVERITY_PILL = {
  HIGH: 'bg-[#DC2626] text-white',
  MEDIUM: 'bg-[#D97706] text-white',
  LOW: 'bg-[#0369A1] text-white',
};

function severityRank(sev) {
  if (sev === 'HIGH') return 3;
  if (sev === 'MEDIUM') return 2;
  return 1;
}

export function ContractViewer({
  analysis,
  activeItemId,
  citationJumpQuery,
  citationJumpNonce,
  onSelectFinding,
  onAskAboutSelection,
  onOpenPiiModal,
}) {
  const containerRef = useRef(null);
  const lineRefs = useRef({});
  const [searchQuery, setSearchQuery] = useState('');
  const [pulsingLineIdx, setPulsingLineIdx] = useState(null);
  const [selectionPopup, setSelectionPopup] = useState(null); // { quote, x, y } — thông tin đoạn bôi đen

  const lines = useMemo(() => {
    const raw = analysis?.raw_text || '';
    return raw.split('\n').map((text, index) => ({
      index,
      text,
      normalized: text.replace(/\s+/g, ' ').trim().toLowerCase(),
    }));
  }, [analysis?.raw_text]);

  // Khởi tạo chỉ mục Fuse.js một lần cho mỗi tài liệu để khớp mờ trích dẫn và điều khoản (FR-06)
  const fuse = useMemo(() => {
    const searchable = lines.filter((l) => l.normalized.length > 0);
    return new Fuse(searchable, {
      keys: ['text'],
      includeScore: true,
      threshold: 0.42,
      ignoreLocation: true,
      minMatchCharLength: 4,
    });
  }, [lines]);

  // Ánh xạ chỉ số từng dòng -> các phát hiện khớp (rủi ro + lỗi quy tắc) bằng khớp chính xác và tìm mờ Fuse.js
  const { lineAnnotations, findingToLine } = useMemo(() => {
    const map = new Map();
    const f2l = new Map();
    if (!analysis) return { lineAnnotations: map, findingToLine: f2l };

    const allFindings = [
      ...(analysis.risks || []).map((r) => ({
        id: r.id,
        kind: 'risk',
        severity: r.severity,
        title: r.title,
        quote: r.exact_quote || '',
      })),
      ...(analysis.rule_errors || []).map((e) => ({
        id: e.id,
        kind: 'rule',
        severity: e.severity,
        title: e.title,
        quote: e.exact_quote || '',
      })),
    ];

    for (const f of allFindings) {
      const qNorm = f.quote.replace(/\s+/g, ' ').trim().toLowerCase();
      if (!qNorm) continue;

      let matchedIndex = -1;
      // 1. Ưu tiên khớp chuỗi con trực tiếp trước (nhanh và chính xác nhất)
      for (const ln of lines) {
        if (
          ln.normalized &&
          (ln.normalized.includes(qNorm) || (ln.normalized.length >= 16 && qNorm.includes(ln.normalized)))
        ) {
          matchedIndex = ln.index;
          break;
        }
      }

      // 2. Dự phòng khớp mờ bằng Fuse.js khi sai khác khoảng trắng, lỗi OCR hoặc xuống dòng
      if (matchedIndex === -1) {
        const results = fuse.search(f.quote.slice(0, 140));
        if (results.length > 0 && (results[0].score ?? 1) <= 0.45) {
          matchedIndex = results[0].item.index;
        }
      }

      if (matchedIndex !== -1) {
        f2l.set(f.id, matchedIndex);
        const existing = map.get(matchedIndex) || [];
        existing.push(f);
        map.set(matchedIndex, existing);
      }
    }

    return { lineAnnotations: map, findingToLine: f2l };
  }, [analysis, lines, fuse]);

  // Cuộn tới điều khoản được đánh dấu khi người dùng bấm thẻ Rủi ro/Quy tắc ở khung phải
  useEffect(() => {
    if (!activeItemId) return;
    const lineIdx = findingToLine.get(activeItemId);
    if (lineIdx === undefined) return;
    const el = lineRefs.current[lineIdx];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setPulsingLineIdx(lineIdx);
      const t = setTimeout(() => setPulsingLineIdx(null), 2200);
      return () => clearTimeout(t);
    }
  }, [activeItemId, findingToLine]);

  // Cuộn tới điều khoản được trích dẫn khi người dùng bấm thẻ trích dẫn trong ChatBox (TC-07)
  useEffect(() => {
    if (!citationJumpQuery || !citationJumpNonce) return;
    const qClean = citationJumpQuery.replace(/\s+/g, ' ').trim().toLowerCase();
    if (!qClean) return;

    let targetIdx = -1;
    // Thử khớp trực tiếp (VD: "Điều 5. Phạt vi phạm" hoặc trích dẫn nguyên văn)
    for (const ln of lines) {
      if (ln.normalized && (ln.normalized.includes(qClean) || qClean.includes(ln.normalized.slice(0, 35)))) {
        if (ln.normalized.length >= 5) {
          targetIdx = ln.index;
          break;
        }
      }
    }
    // Thử khớp tiền tố số điều (VD: "Điều 5")
    if (targetIdx === -1) {
      const artM = qClean.match(/điều\s+\d+/i);
      if (artM) {
        const needle = artM[0].toLowerCase();
        const found = lines.find((l) => l.normalized.startsWith(needle) || l.normalized.includes(needle));
        if (found) targetIdx = found.index;
      }
    }
    // Dự phòng khớp mờ bằng Fuse.js
    if (targetIdx === -1) {
      const res = fuse.search(citationJumpQuery.slice(0, 120));
      if (res.length > 0) targetIdx = res[0].item.index;
    }

    if (targetIdx !== -1 && lineRefs.current[targetIdx]) {
      lineRefs.current[targetIdx].scrollIntoView({ behavior: 'smooth', block: 'center' });
      setPulsingLineIdx(targetIdx);
      const t = setTimeout(() => setPulsingLineIdx(null), 2400);
      return () => clearTimeout(t);
    }
  }, [citationJumpQuery, citationJumpNonce, lines, fuse]);

  // Lắng nghe thao tác bôi đen văn bản để hiện nút nổi "Hỏi AI về đoạn này" (FR-07 / TC-07)
  const handleMouseUp = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      setSelectionPopup(null);
      return;
    }
    const text = sel.toString().trim();
    if (text.length < 8) {
      setSelectionPopup(null);
      return;
    }
    const container = containerRef.current;
    if (!container || !container.contains(sel.anchorNode)) {
      setSelectionPopup(null);
      return;
    }
    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    setSelectionPopup({
      quote: text.slice(0, 1200),
      top: Math.max(8, rect.top - containerRect.top + container.scrollTop - 44),
      left: Math.min(Math.max(12, rect.left - containerRect.left), Math.max(12, containerRect.width - 210)),
    });
  };

  const handleAskSelection = () => {
    if (!selectionPopup?.quote) return;
    onAskAboutSelection(selectionPopup.quote);
    setSelectionPopup(null);
    window.getSelection()?.removeAllRanges();
  };

  const piiSummary = analysis?.pii_summary;

  return (
    <section
      aria-label="Nội dung hợp đồng gốc và đánh dấu rủi ro"
      className="flex h-full flex-col overflow-hidden rounded-xl border border-[#CBD5E1] bg-white shadow-xs"
    >
      {/* Thanh công cụ */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="h-4 w-4 shrink-0 text-[#0F172A]" aria-hidden="true" />
          <h2 className="truncate text-sm font-bold text-[#0F172A]" title={analysis.filename}>
            {analysis.filename}
          </h2>
          {analysis.ocr_used ? (
            <span className="inline-flex items-center gap-1 rounded border border-[#BAE6FD] bg-[#F0F9FF] px-2 py-0.5 text-[10px] font-semibold text-[#0369A1]">
              <ScanText className="h-3 w-3" aria-hidden="true" />
              OCR ({analysis.ocr_engine || 'vi'})
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {/* Tìm kiếm trong nội dung hợp đồng */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm điều khoản…"
              aria-label="Tìm nhanh trong nội dung hợp đồng"
              className="w-36 rounded-lg border border-[#CBD5E1] bg-white py-1 pl-8 pr-2.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:w-48 focus-visible:border-[#0369A1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1]/25 transition-[width]"
            />
          </div>

          {/* Nút xem minh bạch lớp bảo vệ ẩn danh PII (FR-03) */}
          <button
            type="button"
            onClick={onOpenPiiModal}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${
              piiSummary?.enabled
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] hover:bg-[#D1FAE5]'
                : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F1F5F9]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">
              {piiSummary?.enabled ? `Đã che ${piiSummary.total_masked} PII` : 'PII: Tắt'}
            </span>
          </button>
        </div>
      </div>

      {/* Thanh chú thích mức độ gọn nhẹ */}
      <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] bg-white px-4 py-1.5 text-[11px] text-[#64748B]">
        <span>Bôi đen văn bản để hỏi AI</span>
        <div className="flex items-center gap-3 text-[10px] font-semibold">
          <span className="inline-flex items-center gap-1 text-[#B91C1C]">
            <span className="h-2 w-2 rounded-full bg-[#DC2626]" /> Cao
          </span>
          <span className="inline-flex items-center gap-1 text-[#B45309]">
            <span className="h-2 w-2 rounded-full bg-[#D97706]" /> Trung bình
          </span>
          <span className="inline-flex items-center gap-1 text-[#0369A1]">
            <span className="h-2 w-2 rounded-full bg-[#0369A1]" /> Lưu ý
          </span>
        </div>
      </div>

      {/* Nội dung chính của tài liệu */}
      <div
        ref={containerRef}
        onMouseUp={handleMouseUp}
        className="legal-scroll relative flex-1 overflow-y-auto px-5 py-5 sm:px-7"
      >
        {/* Nút nổi "Hỏi AI về đoạn đã chọn" */}
        {selectionPopup ? (
          <div
            style={{ top: selectionPopup.top, left: selectionPopup.left }}
            className="absolute z-20"
          >
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleAskSelection}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white shadow-lg ring-1 ring-white/15 transition-colors hover:bg-[#0369A1]"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
              <span>Hỏi AI về đoạn này</span>
            </button>
          </div>
        ) : null}

        <article className="mx-auto max-w-3xl space-y-1.5 font-serif text-[15px] leading-relaxed text-[#1E293B]">
          {lines.map((ln) => {
            if (!ln.text.trim()) {
              return <div key={ln.index} className="h-2" />;
            }

            const matched = lineAnnotations.get(ln.index) || [];
            const topFinding =
              matched.length > 0
                ? matched.reduce((best, cur) =>
                    severityRank(cur.severity) > severityRank(best.severity) ? cur : best,
                  )
                : null;
            const isSelected = matched.some((f) => f.id === activeItemId);
            const isPulsing = pulsingLineIdx === ln.index;
            const isArticleHeading = /^điều\s+\d+/i.test(ln.text.trim());
            const isTableLine = ln.text.includes(' | ');
            const matchesSearch =
              searchQuery.trim().length >= 2 &&
              ln.normalized.includes(searchQuery.trim().toLowerCase());

            if (topFinding) {
              return (
                <div
                  key={ln.index}
                  ref={(el) => {
                    lineRefs.current[ln.index] = el;
                  }}
                  className={`rounded-r-lg px-3 py-2 transition-colors ${
                    SEVERITY_LINE_STYLE[topFinding.severity]
                  } ${isSelected ? 'ring-2 ring-[#0369A1]' : ''} ${
                    isPulsing ? 'clause-pulse' : ''
                  }`}
                >
                  <div className="mb-1 flex flex-wrap items-center gap-1.5 font-sans">
                    {matched.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onSelectFinding(f.id, f.kind)}
                        className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A] ${
                          SEVERITY_PILL[f.severity]
                        }`}
                      >
                        {f.kind === 'rule' ? (
                          <Calculator className="h-2.5 w-2.5" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                        )}
                        <span>{f.kind === 'rule' ? 'Rule Engine' : f.severity}</span>
                        <span className="max-w-[200px] truncate font-normal opacity-95">
                          · {f.title}
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className={isTableLine ? 'font-mono text-xs tabular-nums' : ''}>
                    {ln.text}
                  </p>
                </div>
              );
            }

            return (
              <p
                key={ln.index}
                ref={(el) => {
                  lineRefs.current[ln.index] = el;
                }}
                className={`rounded px-2 py-0.5 ${
                  isArticleHeading
                    ? 'mt-4 font-sans text-sm font-bold text-[#0F172A] border-b border-[#E2E8F0] pb-1'
                    : ''
                } ${
                  isTableLine
                    ? 'font-mono text-xs bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-1.5 tabular-nums'
                    : ''
                } ${matchesSearch ? 'bg-[#FEF08A] text-[#0F172A]' : ''} ${
                  isPulsing ? 'bg-[#E0F2FE] ring-2 ring-[#0369A1] clause-pulse' : ''
                }`}
              >
                {ln.text}
              </p>
            );
          })}
        </article>
      </div>
    </section>
  );
}
