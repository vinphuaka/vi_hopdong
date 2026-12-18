import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Plus,
  Trash2,
  X,
  Activity,
  Database,
  Cpu,
  ScanText,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { lawsApi, systemApi, extractApiError } from '../services/api';

export function AdminLawsModal({ isOpen, onClose, user, onHealthUpdated }) {
  const [laws, setLaws] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');

  // Biểu mẫu thêm điều luật của Admin
  const [lawName, setLawName] = useState('Luật Thương mại 2005');
  const [articleCode, setArticleCode] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const isAdmin = user?.role === 'ADMIN';

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [lawRes, healthRes] = await Promise.all([lawsApi.list(), systemApi.health()]);
      setLaws(lawRes.items || []);
      setHealth(healthRes);
      onHealthUpdated?.(healthRes);
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải danh mục văn bản luật.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    loadData();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAddLaw = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await lawsApi.create({
        law_name: lawName.trim(),
        article_code: articleCode.trim(),
        title: title.trim(),
        content: content.trim(),
      });
      setArticleCode('');
      setTitle('');
      setContent('');
      setNotice('Đã thêm điều luật mới và đồng bộ lại chỉ mục RAG (ChromaDB) thành công.');
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Không thể thêm điều luật mới.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLaw = async (id) => {
    setError('');
    setNotice('');
    try {
      await lawsApi.remove(id);
      setNotice('Đã xóa điều luật và cập nhật lại kho RAG.');
      await loadData();
    } catch (err) {
      setError(extractApiError(err, 'Không thể xóa điều luật.'));
    }
  };

  const filtered = laws.filter((item) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.law_name.toLowerCase().includes(q) ||
      item.article_code.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.content.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="laws-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-xl border border-[#CBD5E1] bg-white shadow-xl">
        {/* Phần đầu Modal */}
        <div className="flex items-start justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F172A] text-[#38BDF8]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="laws-modal-title" className="font-serif text-lg font-bold text-[#0F172A]">
                Kho Tri thức Pháp luật Việt Nam (RAG Knowledge Base)
              </h2>
              <p className="text-xs text-[#475569]">
                Luật Thương mại 2005 &amp; Bộ luật Dân sự 2015 đồng bộ trực tiếp vào ChromaDB
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ kho luật"
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Dải trạng thái sức khỏe hệ thống (UC6) */}
        {health ? (
          <div className="grid grid-cols-2 gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#64748B]">
                <Database className="h-3 w-3 text-[#0369A1]" aria-hidden="true" /> Cơ sở dữ liệu
              </div>
              <div className="mt-0.5 font-mono text-xs font-bold uppercase text-[#0F172A]">{health.db_type}</div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#64748B]">
                <Cpu className="h-3 w-3 text-[#059669]" aria-hidden="true" /> LLM Provider
              </div>
              <div className="mt-0.5 font-mono text-xs font-bold text-[#0F172A]">{health.llm_provider}</div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#64748B]">
                <ScanText className="h-3 w-3 text-[#B45309]" aria-hidden="true" /> Smart OCR
              </div>
              <div className="mt-0.5 font-mono text-xs font-bold text-[#0F172A]">
                {health.ocr_ready ? health.ocr_engine : 'Chưa cài OCR'}
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#64748B]">
                <Activity className="h-3 w-3 text-[#0369A1]" aria-hidden="true" /> Chỉ mục RAG
              </div>
              <div className="mt-0.5 font-mono text-xs font-bold text-[#0F172A] tabular-nums">
                {health.rag_docs_count} điều ({health.rag_backend})
              </div>
            </div>
          </div>
        ) : null}

        <div className="legal-scroll flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {error ? (
            <div role="alert" className="flex items-center gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          {notice ? (
            <div role="status" className="flex items-center gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs text-[#047857]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{notice}</span>
            </div>
          ) : null}

          {/* Biểu mẫu thêm điều luật cho Admin */}
          {isAdmin ? (
            <form onSubmit={handleAddLaw} className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF]/60 p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0369A1]">
                Quản trị viên · Thêm điều luật mới vào DB &amp; ChromaDB
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="law-name" className="mb-1 block text-[11px] font-semibold text-[#334155]">
                    Tên văn bản luật
                  </label>
                  <input
                    id="law-name"
                    type="text"
                    required
                    value={lawName}
                    onChange={(e) => setLawName(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="law-article" className="mb-1 block text-[11px] font-semibold text-[#334155]">
                    Mã Điều / Khoản
                  </label>
                  <input
                    id="law-article"
                    type="text"
                    required
                    value={articleCode}
                    onChange={(e) => setArticleCode(e.target.value)}
                    placeholder="VD: Điều 305…"
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="law-title" className="mb-1 block text-[11px] font-semibold text-[#334155]">
                    Tiêu đề điều luật
                  </label>
                  <input
                    id="law-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="VD: Nghĩa vụ hạn chế tổn thất…"
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="law-content" className="mb-1 block text-[11px] font-semibold text-[#334155]">
                  Nội dung trích yếu điều luật
                </label>
                <textarea
                  id="law-content"
                  rows={2}
                  required
                  minLength={10}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Nhập nội dung chính xác của điều luật để RAG trích dẫn…"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0369A1] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#075985] disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                <span>Lưu &amp; Tái nạp RAG</span>
              </button>
            </form>
          ) : (
            <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#475569]">
              Chế độ xem chỉ đọc. Đăng nhập bằng tài khoản <strong>Admin</strong> (<code className="font-mono">admin@contractguard.vn</code>) để thêm/xóa văn bản luật vào kho RAG.
            </p>
          )}

          {/* Bộ lọc và danh sách điều luật */}
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#334155]">
                Danh sách điều luật hiện có ({filtered.length})
              </h3>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Lọc theo Điều 301, phạt, khiếu nại…"
                aria-label="Lọc điều luật"
                className="w-60 rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs"
              />
            </div>

            {loading ? (
              <div className="space-y-2" role="status" aria-busy="true">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-lg bg-[#F1F5F9]" />
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filtered.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[#0F172A] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                            {item.article_code}
                          </span>
                          <span className="text-xs font-bold text-[#0369A1]">{item.law_name}</span>
                          <span className="text-xs font-semibold text-[#0F172A]">— {item.title}</span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#334155]">{item.content}</p>
                      </div>
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteLaw(item.id)}
                          aria-label={`Xóa ${item.article_code}`}
                          className="shrink-0 rounded p-1.5 text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
