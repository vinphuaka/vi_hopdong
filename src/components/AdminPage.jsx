import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  FileSearch,
  BookOpen,
  Cpu,
  RefreshCw,
  Database,
  ScanText,
  Activity,
  ShieldCheck,
  Search,
  Trash2,
  Plus,
  Pencil,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldAlert,
  Calculator,
  X,
  UploadCloud,
  FileCheck2,
} from 'lucide-react';
import { adminApi, lawsApi, systemApi, extractApiError } from '../services/api';

const GEMINI_MODEL_OPTIONS = [
  { value: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite (Mặc định · Nhanh)' },
  { value: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash (Cân bằng)' },
  { value: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash Lite (Tiết kiệm)' },
];

function scoreBadgeStyle(score) {
  if (score >= 75) return 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
  if (score >= 50) return 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
  return 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
}

export function AdminPage({ user, initialTab = 'overview', onHealthUpdated }) {
  const [tab, setTab] = useState(initialTab); // Tab quản trị: 'overview' | 'users' | 'analyses' | 'laws' | 'ai'

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  // 1. Trạng thái tổng quan
  const [overview, setOverview] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // 2. Trạng thái danh sách người dùng
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState(null);
  const [busyUserId, setBusyUserId] = useState('');

  // 3. Trạng thái giám sát các phiên rà soát
  const [analyses, setAnalyses] = useState([]);
  const [loadingAnalyses, setLoadingAnalyses] = useState(false);
  const [analysisSearch, setAnalysisSearch] = useState('');
  const [analysisRoleFilter, setAnalysisRoleFilter] = useState('ALL');
  const [onlyLowScore, setOnlyLowScore] = useState(false);
  const [confirmDeleteAnalysisId, setConfirmDeleteAnalysisId] = useState(null);

  // 4. Trạng thái kho luật và RAG
  const [laws, setLaws] = useState([]);
  const [loadingLaws, setLoadingLaws] = useState(false);
  const [lawSearch, setLawSearch] = useState('');
  const [lawCatFilter, setLawCatFilter] = useState('ALL');
  const [lawInputMode, setLawInputMode] = useState('upload'); // Chế độ nhập luật: 'upload' | 'manual'
  const [lawUploadFile, setLawUploadFile] = useState(null);
  const [lawUploadName, setLawUploadName] = useState('');
  const [uploadingLawFile, setUploadingLawFile] = useState(false);
  const [lawDragOver, setLawDragOver] = useState(false);
  const lawFileInputRef = useRef(null);
  const [editingLawId, setEditingLawId] = useState(null);
  const [lawName, setLawName] = useState('Luật Thương mại 2005');
  const [articleCode, setArticleCode] = useState('');
  const [lawTitle, setLawTitle] = useState('');
  const [lawContent, setLawContent] = useState('');
  const [savingLaw, setSavingLaw] = useState(false);
  const [reindexing, setReindexing] = useState(false);

  // 5. Trạng thái cấu hình AI và OCR
  const [adminAi, setAdminAi] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [savingAi, setSavingAi] = useState(false);

  // Thanh thông báo dùng chung cho từng tab
  const [banner, setBanner] = useState({ type: '', text: '' });

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const data = await adminApi.getOverview();
      setOverview(data);
      if (data?.health) onHealthUpdated?.(data.health);
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Không thể tải tổng quan hệ thống.') });
    } finally {
      setLoadingOverview(false);
    }
  }, [onHealthUpdated]);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const data = await adminApi.listUsers();
      setUsers(data.items || []);
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Không thể tải danh sách người dùng.') });
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  const loadAnalyses = useCallback(async () => {
    setLoadingAnalyses(true);
    try {
      const params = {};
      if (analysisRoleFilter !== 'ALL') params.role = analysisRoleFilter;
      if (onlyLowScore) params.max_score = 49;
      const data = await adminApi.listAnalyses(params);
      setAnalyses(data.items || []);
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Không thể tải danh sách phiên rà soát.') });
    } finally {
      setLoadingAnalyses(false);
    }
  }, [analysisRoleFilter, onlyLowScore]);

  const loadLaws = useCallback(async () => {
    setLoadingLaws(true);
    try {
      const data = await lawsApi.list();
      setLaws(data.items || []);
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Không thể tải danh mục điều luật.') });
    } finally {
      setLoadingLaws(false);
    }
  }, []);

  const loadAi = useCallback(async () => {
    setLoadingAi(true);
    try {
      const data = await adminApi.getAiSettings();
      setAdminAi(data);
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Không thể tải cấu hình AI & OCR.') });
    } finally {
      setLoadingAi(false);
    }
  }, []);

  useEffect(() => {
    setBanner({ type: '', text: '' });
    if (tab === 'overview') loadOverview();
    if (tab === 'users') loadUsers();
    if (tab === 'analyses') loadAnalyses();
    if (tab === 'laws') loadLaws();
    if (tab === 'ai') loadAi();
  }, [tab, loadOverview, loadUsers, loadAnalyses, loadLaws, loadAi]);

  // Lọc danh sách người dùng
  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userRoleFilter !== 'ALL' && u.role !== userRoleFilter) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.job_title || '').toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userRoleFilter]);

  // Lọc danh sách phiên rà soát
  const filteredAnalyses = useMemo(() => {
    const q = analysisSearch.trim().toLowerCase();
    if (!q) return analyses;
    return analyses.filter(
      (a) =>
        a.filename.toLowerCase().includes(q) ||
        a.user_email.toLowerCase().includes(q) ||
        (a.user_full_name || '').toLowerCase().includes(q),
    );
  }, [analyses, analysisSearch]);

  // Lọc danh mục điều luật
  const lawCategories = useMemo(() => {
    const names = Array.from(new Set(laws.map((l) => l.law_name)));
    return ['ALL', ...names];
  }, [laws]);

  const filteredLaws = useMemo(() => {
    const q = lawSearch.trim().toLowerCase();
    return laws.filter((item) => {
      if (lawCatFilter !== 'ALL' && item.law_name !== lawCatFilter) return false;
      if (!q) return true;
      return (
        item.law_name.toLowerCase().includes(q) ||
        item.article_code.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q)
      );
    });
  }, [laws, lawSearch, lawCatFilter]);

  const handleToggleUserRole = async (target) => {
    setBanner({ type: '', text: '' });
    setBusyUserId(target.id);
    const nextRole = target.role === 'ADMIN' ? 'USER' : 'ADMIN';
    try {
      const updated = await adminApi.updateUserRole(target.id, nextRole);
      setUsers((prev) => prev.map((u) => (u.id === target.id ? updated : u)));
      setBanner({
        type: 'ok',
        text: `Đã chuyển quyền tài khoản ${target.email} sang ${nextRole}.`,
      });
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Không thể đổi quyền người dùng.') });
    } finally {
      setBusyUserId('');
    }
  };

  const handleDeleteUser = async (target) => {
    setBanner({ type: '', text: '' });
    setBusyUserId(target.id);
    try {
      await adminApi.deleteUser(target.id);
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      setConfirmDeleteUserId(null);
      setBanner({ type: 'ok', text: `Đã xóa tài khoản ${target.email}.` });
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Không thể xóa tài khoản.') });
    } finally {
      setBusyUserId('');
    }
  };

  const handleDeleteAnalysis = async (analysisId) => {
    setBanner({ type: '', text: '' });
    try {
      await adminApi.deleteAnalysis(analysisId);
      setAnalyses((prev) => prev.filter((a) => a.analysis_id !== analysisId));
      setConfirmDeleteAnalysisId(null);
      setBanner({ type: 'ok', text: 'Đã xóa bản phân tích khỏi hệ thống.' });
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Không thể xóa bản phân tích.') });
    }
  };

  const resetLawForm = () => {
    setEditingLawId(null);
    setLawName('Luật Thương mại 2005');
    setArticleCode('');
    setLawTitle('');
    setLawContent('');
  };

  const handleStartEditLaw = (item) => {
    setLawInputMode('manual');
    setEditingLawId(item.id);
    setLawName(item.law_name);
    setArticleCode(item.article_code);
    setLawTitle(item.title);
    setLawContent(item.content);
    setBanner({ type: '', text: '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectLawFile = (candidate) => {
    setBanner({ type: '', text: '' });
    if (!candidate) return;
    const lower = candidate.name.toLowerCase();
    if (!lower.endsWith('.docx') && !lower.endsWith('.pdf')) {
      setBanner({ type: 'err', text: 'Chỉ hỗ trợ tệp Word (.docx) hoặc PDF (.pdf).' });
      return;
    }
    if (candidate.size > 15 * 1024 * 1024) {
      setBanner({ type: 'err', text: 'Tệp vượt quá giới hạn 15 MB.' });
      return;
    }
    setLawUploadFile(candidate);
  };

  const handleUploadLawFile = async (e) => {
    e.preventDefault();
    if (!lawUploadFile) {
      setBanner({ type: 'err', text: 'Vui lòng chọn tệp Word (.docx) hoặc PDF (.pdf).' });
      return;
    }
    setBanner({ type: '', text: '' });
    setUploadingLawFile(true);
    try {
      const res = await adminApi.uploadLawFile({
        file: lawUploadFile,
        lawName: lawUploadName,
      });
      setLawUploadFile(null);
      setLawUploadName('');
      if (lawFileInputRef.current) lawFileInputRef.current.value = '';
      setBanner({
        type: 'ok',
        text: `Đã xử lý «${res.law_name}»: thêm mới ${res.imported_count} điều, cập nhật ${res.updated_count} điều${res.ocr_used ? ' (có OCR)' : ''} · Tổng RAG: ${res.rag_docs_count} điều luật.`,
      });
      await loadLaws();
      systemApi.health().then((h) => onHealthUpdated?.(h)).catch(() => {});
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Không thể tải tệp văn bản luật lên hệ thống.') });
    } finally {
      setUploadingLawFile(false);
    }
  };

  const handleSaveLaw = async (e) => {
    e.preventDefault();
    setBanner({ type: '', text: '' });
    setSavingLaw(true);
    const payload = {
      law_name: lawName.trim(),
      article_code: articleCode.trim(),
      title: lawTitle.trim(),
      content: lawContent.trim(),
    };
    try {
      if (editingLawId) {
        await lawsApi.update(editingLawId, payload);
        setBanner({ type: 'ok', text: 'Đã cập nhật điều luật và đồng bộ lại chỉ mục RAG.' });
      } else {
        await lawsApi.create(payload);
        setBanner({ type: 'ok', text: 'Đã thêm điều luật mới và đồng bộ lại chỉ mục RAG.' });
      }
      resetLawForm();
      await loadLaws();
      systemApi.health().then((h) => onHealthUpdated?.(h)).catch(() => {});
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Không thể lưu điều luật.') });
    } finally {
      setSavingLaw(false);
    }
  };

  const handleDeleteLaw = async (id) => {
    setBanner({ type: '', text: '' });
    try {
      await lawsApi.remove(id);
      if (editingLawId === id) resetLawForm();
      setLaws((prev) => prev.filter((l) => l.id !== id));
      setBanner({ type: 'ok', text: 'Đã xóa điều luật và cập nhật lại kho RAG.' });
      systemApi.health().then((h) => onHealthUpdated?.(h)).catch(() => {});
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Không thể xóa điều luật.') });
    }
  };

  const handleReindexLaws = async () => {
    setBanner({ type: '', text: '' });
    setReindexing(true);
    try {
      const res = await adminApi.reindexLaws();
      setBanner({
        type: 'ok',
        text: `Đã đồng bộ lại chỉ mục RAG (${res.rag_docs_count} điều luật · ${res.rag_backend}).`,
      });
      systemApi.health().then((h) => onHealthUpdated?.(h)).catch(() => {});
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Không thể đồng bộ lại RAG.') });
    } finally {
      setReindexing(false);
    }
  };

  const handleSaveAi = async (e) => {
    e.preventDefault();
    if (!adminAi) return;
    setBanner({ type: '', text: '' });
    setSavingAi(true);
    try {
      const updated = await adminApi.updateAiSettings({
        llm_provider: adminAi.llm_provider,
        gemini_model: adminAi.gemini_model,
        ollama_model: adminAi.ollama_model,
        ocr_enabled: adminAi.ocr_enabled,
      });
      setAdminAi(updated);
      setBanner({ type: 'ok', text: 'Đã áp dụng cấu hình AI & OCR cho toàn hệ thống.' });
      systemApi.health().then((h) => onHealthUpdated?.(h)).catch(() => {});
    } catch (err) {
      setBanner({ type: 'err', text: extractApiError(err, 'Không thể cập nhật cấu hình AI.') });
    } finally {
      setSavingAi(false);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Tổng quan', Icon: LayoutDashboard },
    { id: 'users', label: 'Người dùng', Icon: Users },
    { id: 'analyses', label: 'Giám sát rà soát', Icon: FileSearch },
    { id: 'laws', label: 'Kho Luật & RAG', Icon: BookOpen },
    { id: 'ai', label: 'Cấu hình AI & OCR', Icon: Cpu },
  ];

  const totalRoleAnalyses = (overview?.buyer_count || 0) + (overview?.seller_count || 0);
  const buyerPct = totalRoleAnalyses ? Math.round(((overview?.buyer_count || 0) / totalRoleAnalyses) * 100) : 0;
  const sellerPct = totalRoleAnalyses ? 100 - buyerPct : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      {/* Phần đầu trang */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h1 className="font-serif text-2xl font-bold text-[#0F172A]">Trung tâm Quản trị</h1>
          <span className="rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold text-[#92400E]">
            ADMIN
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setBanner({ type: '', text: '' });
            if (tab === 'overview') loadOverview();
            if (tab === 'users') loadUsers();
            if (tab === 'analyses') loadAnalyses();
            if (tab === 'laws') loadLaws();
            if (tab === 'ai') loadAi();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#FF751F]" aria-hidden="true" />
          <span>Làm mới</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        {/* Thanh điều hướng Sidebar bên trái */}
        <nav aria-label="Mục quản trị" className="space-y-1 md:col-span-3">
          {tabs.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#FFF7ED] text-[#C2410C] ring-1 ring-[#FDBA74]'
                    : 'text-[#475569] hover:bg-white hover:text-[#0F172A]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? 'text-[#FF751F]' : 'text-[#64748B]'}`}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Không gian làm việc bên phải */}
        <div className="md:col-span-9 space-y-5">
          {banner.text ? (
            <div
              role={banner.type === 'err' ? 'alert' : 'status'}
              className={`flex items-center gap-2 rounded-xl border p-3.5 text-xs ${
                banner.type === 'ok'
                  ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                  : 'border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]'
              }`}
            >
              {banner.type === 'ok' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{banner.text}</span>
            </div>
          ) : null}

          {/* TAB 1: BẢNG ĐIỀU KHIỂN TỔNG QUAN */}
          {tab === 'overview' ? (
            loadingOverview && !overview ? (
              <div className="flex items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-8 text-xs text-[#64748B]">
                <Loader2 className="h-4 w-4 animate-spin text-[#FF751F]" />
                <span>Đang tải dữ liệu tổng quan…</span>
              </div>
            ) : overview ? (
              <div className="space-y-5">
                {/* 4 thẻ chỉ số KPI */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      Người dùng
                    </span>
                    <div className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                      {overview.total_users}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      {overview.admin_count} Admin · {overview.user_count} User
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      Hợp đồng rà soát
                    </span>
                    <div className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                      {overview.total_analyses}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      {overview.ocr_analyses_count} bản OCR · {overview.total_chat_messages} tin chat
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      Điểm an toàn TB
                    </span>
                    <div className="mt-1 font-mono text-2xl font-bold text-[#0369A1] tabular-nums">
                      {overview.avg_score}/100
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      {overview.rule_errors_total} lỗi Rule Engine
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      Kho Luật RAG
                    </span>
                    <div className="mt-1 font-mono text-2xl font-bold text-[#C2410C] tabular-nums">
                      {overview.total_laws}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      {overview.health?.rag_docs_count ?? 0} vector đã nạp
                    </p>
                  </div>
                </div>

                {/* Phân bổ theo vai trò và mức độ rủi ro */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                      Tỷ lệ Vai trò (Bên Mua vs Bên Bán)
                    </h2>
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                      <div
                        style={{ width: `${buyerPct}%` }}
                        className="bg-[#0369A1] transition-all"
                        title={`Bên Mua: ${buyerPct}%`}
                      />
                      <div
                        style={{ width: `${sellerPct}%` }}
                        className="bg-[#FF751F] transition-all"
                        title={`Bên Bán: ${sellerPct}%`}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0369A1] tabular-nums">
                        Bên Mua: {overview.buyer_count} ({buyerPct}%)
                      </span>
                      <span className="font-semibold text-[#C2410C] tabular-nums">
                        Bên Bán: {overview.seller_count} ({sellerPct}%)
                      </span>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                      Phân bố Rủi ro Pháp lý phát hiện
                    </h2>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-2.5">
                        <div className="font-mono text-lg font-bold text-[#B91C1C] tabular-nums">
                          {overview.high_risks_total}
                        </div>
                        <div className="text-[10px] font-bold text-[#991B1B]">CAO (HIGH)</div>
                      </div>
                      <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-2.5">
                        <div className="font-mono text-lg font-bold text-[#B45309] tabular-nums">
                          {overview.medium_risks_total}
                        </div>
                        <div className="text-[10px] font-bold text-[#92400E]">TRUNG BÌNH</div>
                      </div>
                      <div className="rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] p-2.5">
                        <div className="font-mono text-lg font-bold text-[#0369A1] tabular-nums">
                          {overview.low_risks_total}
                        </div>
                        <div className="text-[10px] font-bold text-[#075985]">THẤP (LOW)</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Trạng thái hạ tầng thời gian thực (trước đây là thông số của SystemPage) */}
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                    Trạng thái Hạ tầng Kết nối (Realtime)
                  </h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-[#64748B]">Database</span>
                        <Database className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                      </div>
                      <div className="mt-1.5 font-mono text-sm font-bold uppercase text-[#0F172A]">
                        {overview.health?.db_type}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-[#64748B]">LLM Provider</span>
                        <Cpu className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                      </div>
                      <div className="mt-1.5 font-mono text-sm font-bold text-[#0F172A]">
                        {overview.health?.llm_provider}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-[#64748B]">OCR Engine</span>
                        <ScanText className="h-3.5 w-3.5 text-[#FF751F]" aria-hidden="true" />
                      </div>
                      <div className="mt-1.5 font-mono text-sm font-bold text-[#0F172A]">
                        {overview.health?.ocr_ready ? overview.health.ocr_engine : 'Đã tắt'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-[#64748B]">RAG Backend</span>
                        <Activity className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
                      </div>
                      <div className="mt-1.5 font-mono text-sm font-bold text-[#0F172A]">
                        {overview.health?.rag_backend}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : null
          ) : null}

          {/* TAB 2: NGƯỜI DÙNG & PHÂN QUYỀN RBAC */}
          {tab === 'users' ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" aria-hidden="true" />
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Tìm theo email, họ tên, SĐT, chức danh…"
                    className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-9 pr-3 text-xs focus-visible:border-[#FF751F] focus-visible:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1 text-xs">
                  {['ALL', 'ADMIN', 'USER'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setUserRoleFilter(r)}
                      className={`rounded-md px-2.5 py-1 font-semibold ${
                        userRoleFilter === r ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569]'
                      }`}
                    >
                      {r === 'ALL' ? `Tất cả (${users.length})` : r}
                    </button>
                  ))}
                </div>
              </div>

              {loadingUsers ? (
                <div className="py-8 text-center text-xs text-[#64748B]">Đang tải danh sách tài khoản…</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-[11px] font-bold uppercase text-[#64748B]">
                        <th className="py-2.5 pr-3">Tài khoản</th>
                        <th className="py-2.5 px-3">Liên hệ / Chức danh</th>
                        <th className="py-2.5 px-3 text-center">Hợp đồng</th>
                        <th className="py-2.5 px-3">Quyền</th>
                        <th className="py-2.5 pl-3 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {filteredUsers.map((u) => {
                        const isSelf = u.id === user?.id;
                        const isBusy = busyUserId === u.id;
                        return (
                          <tr key={u.id} className="hover:bg-[#F8FAFC]/70">
                            <td className="py-3 pr-3">
                              <div className="font-bold text-[#0F172A]">
                                {u.full_name || '—'}
                                {isSelf ? (
                                  <span className="ml-1.5 rounded bg-[#E0F2FE] px-1.5 py-0.5 text-[10px] font-semibold text-[#0369A1]">
                                    Bạn
                                  </span>
                                ) : null}
                              </div>
                              <div className="font-mono text-[11px] text-[#64748B]">{u.email}</div>
                            </td>
                            <td className="py-3 px-3 text-[#475569]">
                              <div>{u.job_title || '—'}</div>
                              {u.phone ? <div className="font-mono text-[11px] text-[#64748B]">{u.phone}</div> : null}
                            </td>
                            <td className="py-3 px-3 text-center font-mono font-bold text-[#0F172A] tabular-nums">
                              {u.analyses_count}
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                                  u.role === 'ADMIN'
                                    ? 'bg-[#FEF3C7] text-[#92400E]'
                                    : 'bg-[#F1F5F9] text-[#334155]'
                                }`}
                              >
                                {u.role}
                              </span>
                            </td>
                            <td className="py-3 pl-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isSelf || isBusy}
                                  onClick={() => handleToggleUserRole(u)}
                                  className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#334155] hover:border-[#FF751F] hover:text-[#C2410C] disabled:opacity-40"
                                >
                                  {u.role === 'ADMIN' ? 'Hạ USER' : 'Lên ADMIN'}
                                </button>
                                {confirmDeleteUserId === u.id ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleDeleteUser(u)}
                                      className="rounded-lg bg-[#DC2626] px-2 py-1 text-[11px] font-semibold text-white"
                                    >
                                      Xóa
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteUserId(null)}
                                      className="rounded-lg border border-[#CBD5E1] px-2 py-1 text-[11px]"
                                    >
                                      Hủy
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isSelf || isBusy}
                                    onClick={() => setConfirmDeleteUserId(u.id)}
                                    aria-label={`Xóa tài khoản ${u.email}`}
                                    className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#DC2626] disabled:opacity-35"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {/* TAB 3: GIÁM SÁT PHIÊN RÀ SOÁT */}
          {tab === 'analyses' ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" aria-hidden="true" />
                  <input
                    type="search"
                    value={analysisSearch}
                    onChange={(e) => setAnalysisSearch(e.target.value)}
                    placeholder="Tìm theo tên hợp đồng hoặc email người tải…"
                    className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-9 pr-3 text-xs focus-visible:border-[#FF751F] focus-visible:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1 text-xs">
                    {[
                      { id: 'ALL', label: 'Tất cả' },
                      { id: 'BUYER', label: 'Bên Mua' },
                      { id: 'SELLER', label: 'Bên Bán' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAnalysisRoleFilter(opt.id)}
                        className={`rounded-md px-2.5 py-1 font-semibold ${
                          analysisRoleFilter === opt.id ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setOnlyLowScore((v) => !v)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      onlyLowScore
                        ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]'
                        : 'border-[#CBD5E1] bg-white text-[#475569]'
                    }`}
                  >
                    Rủi ro cao (&lt;50đ)
                  </button>
                </div>
              </div>

              {loadingAnalyses ? (
                <div className="py-8 text-center text-xs text-[#64748B]">Đang tải danh sách phiên rà soát…</div>
              ) : filteredAnalyses.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#CBD5E1] py-8 text-center text-xs text-[#64748B]">
                  Không có bản phân tích nào khớp bộ lọc.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredAnalyses.map((item) => (
                    <div
                      key={item.analysis_id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] p-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border font-mono font-bold tabular-nums ${scoreBadgeStyle(
                            item.overall_score,
                          )}`}
                        >
                          <span className="text-xs leading-none">{item.overall_score}</span>
                          <span className="text-[9px] opacity-80">/100</span>
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#0F172A]" title={item.filename}>
                            {item.filename}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                            <span className="font-mono text-[#334155]">{item.user_email}</span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                item.user_role === 'BUYER'
                                  ? 'bg-[#E0F2FE] text-[#0369A1]'
                                  : 'bg-[#FEF3C7] text-[#92400E]'
                              }`}
                            >
                              {item.user_role === 'BUYER' ? 'Bên Mua' : 'Bên Bán'}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[#DC2626] tabular-nums">
                              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                              {item.risks_count}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[#0369A1] tabular-nums">
                              <Calculator className="h-3 w-3" aria-hidden="true" />
                              {item.rule_errors_count}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[#059669] tabular-nums">
                              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                              {item.pii_masked_count} PII
                            </span>
                            {item.llm_provider_used ? (
                              <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px] text-[#334155]">
                                {item.llm_provider_used}
                              </span>
                            ) : null}
                            {item.ocr_used ? (
                              <span className="rounded bg-[#FFF7ED] px-1.5 py-0.5 text-[10px] font-semibold text-[#C2410C]">
                                OCR
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[10px] text-[#94A3B8] tabular-nums">
                          {new Date(item.created_at).toLocaleString('vi-VN')}
                        </span>
                        {confirmDeleteAnalysisId === item.analysis_id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteAnalysis(item.analysis_id)}
                              className="rounded-lg bg-[#DC2626] px-2 py-1 text-[11px] font-semibold text-white"
                            >
                              Xóa
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAnalysisId(null)}
                              className="rounded-lg border border-[#CBD5E1] px-2 py-1 text-[11px]"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAnalysisId(item.analysis_id)}
                            aria-label={`Xóa bản phân tích ${item.filename}`}
                            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {/* TAB 4: QUẢN LÝ KHO LUẬT & RAG */}
          {tab === 'laws' ? (
            <div className="space-y-4">
              {/* Thẻ tải tệp Word/PDF hoặc nhập điều luật thủ công */}
              <div className="rounded-2xl border border-[#FDBA74] bg-[#FFF7ED]/60 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1 rounded-lg bg-white/90 p-1 ring-1 ring-[#FDBA74]/60 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setLawInputMode('upload');
                        resetLawForm();
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors ${
                        lawInputMode === 'upload'
                          ? 'bg-[#FF751F] text-white shadow-xs'
                          : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tải file Word / PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLawInputMode('manual')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors ${
                        lawInputMode === 'manual'
                          ? 'bg-[#FF751F] text-white shadow-xs'
                          : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{editingLawId ? `Đang sửa #${editingLawId}` : 'Nhập thủ công'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {editingLawId ? (
                      <button
                        type="button"
                        onClick={resetLawForm}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#475569]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hủy sửa</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={reindexing}
                      onClick={handleReindexLaws}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 text-[#FF751F] ${reindexing ? 'animate-spin' : ''}`} aria-hidden="true" />
                      <span>Đồng bộ lại RAG</span>
                    </button>
                  </div>
                </div>

                {lawInputMode === 'upload' ? (
                  <form onSubmit={handleUploadLawFile} className="space-y-3.5">
                    <div>
                      <label htmlFor="admin-law-upload-name" className="mb-1 block text-xs font-semibold text-[#334155]">
                        Tên văn bản luật <span className="font-normal text-[#64748B]">(không bắt buộc — tự nhận diện từ tệp nếu để trống)</span>
                      </label>
                      <input
                        id="admin-law-upload-name"
                        type="text"
                        maxLength={200}
                        value={lawUploadName}
                        onChange={(e) => setLawUploadName(e.target.value)}
                        placeholder="VD: Luật Thương mại 2005, Nghị định 123/2020/NĐ-CP…"
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] focus-visible:border-[#FF751F] focus-visible:outline-none"
                      />
                    </div>

                    <input
                      ref={lawFileInputRef}
                      id="admin-law-file-input"
                      type="file"
                      accept=".docx,.pdf"
                      onChange={(e) => handleSelectLawFile(e.target.files?.[0])}
                      className="sr-only"
                    />

                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setLawDragOver(true);
                      }}
                      onDragLeave={() => setLawDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setLawDragOver(false);
                        handleSelectLawFile(e.dataTransfer?.files?.[0]);
                      }}
                      className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                        lawDragOver
                          ? 'border-[#FF751F] bg-white'
                          : lawUploadFile
                            ? 'border-[#059669] bg-[#ECFDF5]/60'
                            : 'border-[#FDBA74] bg-white/85 hover:border-[#FF751F]'
                      }`}
                    >
                      {lawUploadFile ? (
                        <div className="flex items-center justify-between gap-3 text-left">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#059669] text-white">
                              <FileCheck2 className="h-4.5 w-4.5" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-[#0F172A]">{lawUploadFile.name}</div>
                              <div className="font-mono text-[11px] text-[#64748B] tabular-nums">
                                {(lawUploadFile.size / 1024).toFixed(1)} KB
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => lawFileInputRef.current?.click()}
                              className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-medium text-[#334155]"
                            >
                              Đổi tệp
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setLawUploadFile(null);
                                if (lawFileInputRef.current) lawFileInputRef.current.value = '';
                              }}
                              aria-label="Gỡ tệp luật"
                              className="rounded-lg border border-[#E2E8F0] bg-white p-1 text-[#64748B] hover:text-[#DC2626]"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="py-1">
                          <UploadCloud className="mx-auto h-8 w-8 text-[#FF751F]" aria-hidden="true" />
                          <p className="mt-1.5 text-xs font-semibold text-[#0F172A]">
                            Kéo thả tệp luật hoặc{' '}
                            <button
                              type="button"
                              onClick={() => lawFileInputRef.current?.click()}
                              className="text-[#C2410C] underline underline-offset-2 hover:text-[#9A3412]"
                            >
                              chọn tệp Word / PDF
                            </button>
                          </p>
                          <p className="mt-1 text-[11px] text-[#64748B]">
                            Hỗ trợ .docx, .pdf (tối đa 15 MB, có OCR cho PDF scan) · Tự động tách từng &ldquo;Điều …&rdquo; và tái nạp ChromaDB
                          </p>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={uploadingLawFile || !lawUploadFile}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-55"
                    >
                      {uploadingLawFile ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <UploadCloud className="h-3.5 w-3.5 text-[#FF751F]" aria-hidden="true" />
                      )}
                      <span>{uploadingLawFile ? 'Đang trích xuất & nạp RAG…' : 'Tải lên & Tách điều luật'}</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleSaveLaw} className="space-y-3.5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label htmlFor="admin-law-name" className="mb-1 block text-xs font-semibold text-[#334155]">
                          Tên văn bản luật
                        </label>
                        <input
                          id="admin-law-name"
                          type="text"
                          required
                          value={lawName}
                          onChange={(e) => setLawName(e.target.value)}
                          className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label htmlFor="admin-law-code" className="mb-1 block text-xs font-semibold text-[#334155]">
                          Mã Điều / Khoản
                        </label>
                        <input
                          id="admin-law-code"
                          type="text"
                          required
                          value={articleCode}
                          onChange={(e) => setArticleCode(e.target.value)}
                          placeholder="VD: Điều 305…"
                          className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label htmlFor="admin-law-title" className="mb-1 block text-xs font-semibold text-[#334155]">
                          Tiêu đề điều luật
                        </label>
                        <input
                          id="admin-law-title"
                          type="text"
                          required
                          value={lawTitle}
                          onChange={(e) => setLawTitle(e.target.value)}
                          placeholder="VD: Nghĩa vụ hạn chế tổn thất…"
                          className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="admin-law-content" className="mb-1 block text-xs font-semibold text-[#334155]">
                        Nội dung trích yếu
                      </label>
                      <textarea
                        id="admin-law-content"
                        rows={3}
                        required
                        minLength={10}
                        value={lawContent}
                        onChange={(e) => setLawContent(e.target.value)}
                        placeholder="Nhập nội dung chính xác của điều luật để RAG trích xuất…"
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={savingLaw}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
                    >
                      {savingLaw ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5 text-[#FF751F]" />}
                      <span>{editingLawId ? 'Cập nhật & Tái nạp RAG' : 'Lưu & Tái nạp RAG'}</span>
                    </button>
                  </form>
                )}
              </div>

              {/* Tìm kiếm và danh sách điều luật */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" aria-hidden="true" />
                    <input
                      type="search"
                      value={lawSearch}
                      onChange={(e) => setLawSearch(e.target.value)}
                      placeholder={`Tìm trong ${laws.length} điều luật…`}
                      className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-9 pr-3 text-xs focus-visible:border-[#FF751F] focus-visible:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F1F5F9] p-1 text-xs">
                    {lawCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setLawCatFilter(cat)}
                        className={`rounded-md px-2.5 py-1 font-semibold ${
                          lawCatFilter === cat ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569]'
                        }`}
                      >
                        {cat === 'ALL' ? 'Tất cả' : cat}
                      </button>
                    ))}
                  </div>
                </div>

                {loadingLaws ? (
                  <div className="py-6 text-center text-xs text-[#64748B]">Đang tải danh mục luật…</div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredLaws.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-[#E2E8F0] p-3.5 hover:border-[#CBD5E1]"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-[#0F172A] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                              {item.article_code}
                            </span>
                            <span className="text-xs font-bold text-[#C2410C]">{item.law_name}</span>
                          </div>
                          <div className="mt-1 text-xs font-bold text-[#0F172A]">{item.title}</div>
                          <p className="mt-1 text-xs leading-relaxed text-[#475569]">{item.content}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEditLaw(item)}
                            aria-label={`Sửa ${item.article_code}`}
                            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:border-[#FDBA74] hover:bg-[#FFF7ED] hover:text-[#C2410C]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLaw(item.id)}
                            aria-label={`Xóa ${item.article_code}`}
                            className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {/* TAB 5: CẤU HÌNH AI & OCR THỜI GIAN THỰC */}
          {tab === 'ai' ? (
            <form
              onSubmit={handleSaveAi}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-5"
            >
              <div className="border-b border-[#F1F5F9] pb-4">
                <h2 className="text-sm font-bold text-[#0F172A]">Cấu hình AI &amp; OCR (Runtime)</h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Chuyển đổi mô hình AI và bật/tắt OCR cho PDF scan trực tiếp không cần khởi động lại máy chủ.
                </p>
              </div>

              {loadingAi || !adminAi ? (
                <div className="flex items-center gap-2 py-6 text-xs text-[#64748B]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#FF751F]" />
                  <span>Đang tải cấu hình AI…</span>
                </div>
              ) : (
                <>
                  <div>
                    <span className="mb-2 block text-xs font-semibold text-[#334155]">
                      Nhà cung cấp AI đang hoạt động
                    </span>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {[
                        {
                          val: 'gemini',
                          label: 'Google Gemini',
                          sub: adminAi.gemini_configured ? 'Đã có API Key' : 'Chưa có API Key',
                        },
                        { val: 'ollama', label: 'Ollama Local', sub: 'Chạy nội bộ' },
                        { val: 'local_legal', label: 'Local Heuristic', sub: 'Offline 100%' },
                      ].map(({ val, label, sub }) => {
                        const active = adminAi.llm_provider === val;
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setAdminAi((p) => ({ ...p, llm_provider: val }))}
                            className={`rounded-xl border-2 px-3 py-2.5 text-left transition-colors ${
                              active
                                ? 'border-[#FF751F] bg-[#FFF7ED]'
                                : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
                            }`}
                          >
                            <div className="text-xs font-bold text-[#0F172A]">{label}</div>
                            <div className="text-[11px] text-[#64748B]">{sub}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="admin-gemini-model" className="mb-1.5 block text-xs font-semibold text-[#334155]">
                      Model Google Gemini
                    </label>
                    <select
                      id="admin-gemini-model"
                      value={adminAi.gemini_model}
                      onChange={(e) => setAdminAi((p) => ({ ...p, gemini_model: e.target.value }))}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus-visible:border-[#FF751F] focus-visible:outline-none"
                    >
                      {GEMINI_MODEL_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="admin-ollama-model" className="mb-1.5 block text-xs font-semibold text-[#334155]">
                      Tên model Ollama Local
                    </label>
                    <input
                      id="admin-ollama-model"
                      type="text"
                      value={adminAi.ollama_model}
                      onChange={(e) => setAdminAi((p) => ({ ...p, ollama_model: e.target.value }))}
                      className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-xs text-[#0F172A] focus-visible:border-[#FF751F] focus-visible:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                    <div>
                      <label htmlFor="admin-ocr-toggle" className="block cursor-pointer text-xs font-semibold text-[#0F172A]">
                        Bật OCR tự động cho file PDF Scan
                      </label>
                      <span className="text-[11px] text-[#64748B]">
                        Sử dụng RapidOCR để trích xuất chữ từ bản hợp đồng chụp ảnh.
                      </span>
                    </div>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        id="admin-ocr-toggle"
                        type="checkbox"
                        checked={adminAi.ocr_enabled}
                        onChange={(e) => setAdminAi((p) => ({ ...p, ocr_enabled: e.target.checked }))}
                        className="peer sr-only"
                      />
                      <div className="h-5.5 w-10 rounded-full bg-[#CBD5E1] transition-colors peer-checked:bg-[#059669] after:absolute after:left-0.5 after:top-0.5 after:h-4.5 after:w-4.5 after:rounded-full after:bg-white after:shadow-xs after:transition-transform peer-checked:after:translate-x-4.5" />
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={savingAi}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
                  >
                    {savingAi ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    <span>Áp dụng cấu hình AI</span>
                  </button>
                </>
              )}
            </form>
          ) : null}
        </div>
      </div>
    </div>
  );
}
