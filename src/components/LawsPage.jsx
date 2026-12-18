import React, { useEffect, useMemo, useState } from 'react';
import { Search, AlertCircle } from 'lucide-react';
import { lawsApi, extractApiError } from '../services/api';

export function LawsPage({ lawFilter = 'ALL', onLawFilterChange }) {
  const [laws, setLaws] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const setLawFilter = onLawFilterChange || (() => {});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    lawsApi
      .list()
      .then((res) => {
        if (active) setLaws(res.items || []);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Không thể tải danh mục văn bản luật.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const lawCategories = useMemo(() => {
    const names = Array.from(new Set(laws.map((l) => l.law_name)));
    return ['ALL', ...names];
  }, [laws]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return laws.filter((item) => {
      if (lawFilter !== 'ALL' && item.law_name !== lawFilter) return false;
      if (!q) return true;
      return (
        item.law_name.toLowerCase().includes(q) ||
        item.article_code.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q)
      );
    });
  }, [laws, search, lawFilter]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-2xl font-bold text-[#0F172A]">
          Kho Luật Việt Nam ({laws.length})
        </h1>
      </div>

      {error ? (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-3.5 text-xs text-[#B91C1C]">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Thanh tìm kiếm và bộ lọc bộ luật */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tra cứu nhanh: Điều 301, phạt 8%, bất khả kháng, khiếu nại…"
            aria-label="Tra cứu điều luật"
            className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-9 pr-3 text-xs focus-visible:border-[#FF751F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]/25"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F1F5F9] p-1 text-xs">
          {lawCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setLawFilter(cat)}
              className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                lawFilter === cat ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {cat === 'ALL' ? 'Tất cả bộ luật' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Lưới danh sách điều luật */}
      {loading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2" role="status" aria-busy="true">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-xl bg-[#E2E8F0]/60" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 transition-colors hover:border-[#CBD5E1]"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#0F172A] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                    {item.article_code}
                  </span>
                  <span className="text-xs font-bold text-[#C2410C]">{item.law_name}</span>
                </div>
                <h2 className="mt-2 text-sm font-bold text-[#0F172A]">{item.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#334155]">{item.content}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
