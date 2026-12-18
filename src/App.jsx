import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldAlert,
  Calculator,
  MessageSquareText,
  FileText,
  Plus,
  LogIn,
} from 'lucide-react';
import { authApi, contractApi, systemApi, tokenStore, preferencesStore, extractApiError } from './services/api';
import { signOutFirebase } from './services/firebase';
import { Header } from './components/Header';
import { AuthModal } from './components/AuthModal';
import { UploadZone } from './components/UploadZone';
import { ContractViewer } from './components/ContractViewer';
import { RiskPanel } from './components/RiskPanel';
import { RulePanel } from './components/RulePanel';
import { ChatBox } from './components/ChatBox';
import { PiiModal } from './components/PiiModal';
import { MaskPreviewModal } from './components/MaskPreviewModal';
import { HistoryPage } from './components/HistoryPage';
import { LawsPage } from './components/LawsPage';
import { AdminPage } from './components/AdminPage';
import { AccountPage, DEFAULT_USER_SETTINGS } from './components/AccountPage';

const VALID_VIEWS = new Set(['review', 'workspace', 'chat', 'history', 'laws', 'admin', 'account']);

function getInitialView() {
  const params = new URLSearchParams(window.location.search);
  const v = params.get('view');
  // Trang chủ ('/') luôn là màn hình Tải lên ('review')
  if (v === 'workspace') return 'review';
  if (v === 'system') return 'admin';
  return v && VALID_VIEWS.has(v) ? v : 'review';
}

export default function App() {
  const [user, setUser] = useState(null);
  const [health, setHealth] = useState(null);
  const [activeView, setActiveView] = useState(getInitialView);
  const [authOpen, setAuthOpen] = useState(false);
  const [piiModalOpen, setPiiModalOpen] = useState(false);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [activeAnalysis, setActiveAnalysis] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);

  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [previewingMask, setPreviewingMask] = useState(false);
  const [remasking, setRemasking] = useState(false);
  const [pendingUpload, setPendingUpload] = useState(null);
  const [maskPreview, setMaskPreview] = useState(null);
  const [extraKeywords, setExtraKeywords] = useState([]);
  const [previewError, setPreviewError] = useState('');

  // Tab Split-View bên phải: 'risks' | 'rules' | 'chat'
  const [activeTab, setActiveTab] = useState('risks');
  const [activeItemId, setActiveItemId] = useState(null);
  const [selectedQuote, setSelectedQuote] = useState('');
  const [citationJump, setCitationJump] = useState({ query: '', nonce: 0 });
  const [historyRoleFilter, setHistoryRoleFilter] = useState('ALL');
  const [lawsInitialFilter, setLawsInitialFilter] = useState('ALL');
  const [adminTab, setAdminTab] = useState('overview');
  const [preferences, setPreferences] = useState(() => preferencesStore.get());
  const [userSettings, setUserSettings] = useState(DEFAULT_USER_SETTINGS);

  const syncSettingsToPreferences = useCallback((cfg) => {
    if (!cfg) return;
    setUserSettings(cfg);
    const nextPrefs = {
      defaultRole: cfg.default_role === 'SELLER' ? 'SELLER' : 'BUYER',
      defaultPiiMask: cfg.default_pii_mask !== false,
    };
    setPreferences(nextPrefs);
    preferencesStore.set(nextPrefs);
  }, []);

  const loadUserSettings = useCallback(async () => {
    try {
      const cfg = await authApi.getSettings();
      syncSettingsToPreferences(cfg);
    } catch {
      // Dùng lại tùy chọn lưu cục bộ nếu không tải được từ máy chủ
    }
  }, [syncSettingsToPreferences]);

  const navigateTo = useCallback((view) => {
    const safeView = VALID_VIEWS.has(view) ? view : 'review';
    setActiveView(safeView);
    if (safeView === 'chat') {
      setActiveTab('chat');
    } else if (safeView === 'review' && activeTab === 'chat') {
      setActiveTab('risks');
    }
    const url = new URL(window.location.href);
    if (safeView === 'review') {
      url.searchParams.delete('view');
    } else {
      url.searchParams.set('view', safeView);
    }
    window.history.replaceState({}, '', url);
  }, [activeTab]);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const res = await contractApi.history(30, 0);
      setHistory(res.items || []);
    } catch {
      // Bỏ qua nếu phiên đăng nhập đã hết hạn
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  // Khởi tạo trạng thái hệ thống và phiên JWT hiện có
  useEffect(() => {
    let active = true;
    systemApi
      .health()
      .then((h) => active && setHealth(h))
      .catch(() => {});

    if (tokenStore.get()) {
      authApi
        .me()
        .then((me) => {
          if (!active) return;
          setUser(me);
          if (me.role === 'ADMIN') {
            setActiveView((cur) => (cur === 'account' ? 'account' : 'admin'));
          } else {
            loadHistory();
            loadUserSettings();
          }
        })
        .catch(() => {
          tokenStore.clear();
        });
    }
    return () => {
      active = false;
    };
  }, [loadHistory, loadUserSettings]);

  const handleAuthSuccess = (authData) => {
    tokenStore.set(authData.access_token);
    setUser(authData.user);
    setAuthOpen(false);
    if (authData.user?.role === 'ADMIN') {
      setAdminTab('overview');
      navigateTo('admin');
    } else {
      loadHistory();
      loadUserSettings();
    }
  };

  const handleLogout = () => {
    tokenStore.clear();
    signOutFirebase();
    setUser(null);
    setUserSettings(DEFAULT_USER_SETTINGS);
    setHistory([]);
    setActiveAnalysis(null);
    setChatMessages([]);
    setSelectedQuote('');
    navigateTo('review');
  };

  // Bước 1: Ẩn danh cục bộ và hiển thị tệp đã ẩn cho người dùng kiểm tra trước khi gửi AI
  const handlePreviewMask = async ({ file, userRole, enablePiiMask }) => {
    setAnalyzeError('');
    setPreviewError('');
    setPreviewingMask(true);
    try {
      const previewData = await contractApi.previewMask({
        file,
        enablePiiMask,
        extraKeywords: [],
      });
      setPendingUpload({ file, userRole, enablePiiMask });
      setExtraKeywords([]);
      setMaskPreview(previewData);
    } catch (err) {
      setAnalyzeError(extractApiError(err, 'Không thể trích xuất và ẩn danh tệp hợp đồng.'));
    } finally {
      setPreviewingMask(false);
    }
  };

  // Cập nhật danh sách từ khóa nhạy cảm bổ sung và ẩn danh lại ngay trên bản xem trước
  const handleUpdateExtraKeywords = async (nextKeywords) => {
    if (!pendingUpload?.file) return;
    setPreviewError('');
    setRemasking(true);
    try {
      const previewData = await contractApi.previewMask({
        file: pendingUpload.file,
        enablePiiMask: pendingUpload.enablePiiMask,
        extraKeywords: nextKeywords,
      });
      setExtraKeywords(nextKeywords);
      setMaskPreview(previewData);
    } catch (err) {
      setPreviewError(extractApiError(err, 'Không thể cập nhật bản ẩn danh.'));
    } finally {
      setRemasking(false);
    }
  };

  const handleCloseMaskPreview = () => {
    if (analyzing) return;
    setMaskPreview(null);
    setPendingUpload(null);
    setExtraKeywords([]);
    setPreviewError('');
  };

  const handleAnalyze = async ({ file, userRole, enablePiiMask, extraKeywords: kws = [] }) => {
    setAnalyzeError('');
    setPreviewError('');
    setAnalyzing(true);
    try {
      const result = await contractApi.analyze({
        file,
        userRole,
        enablePiiMask,
        extraKeywords: kws,
      });
      setMaskPreview(null);
      setPendingUpload(null);
      setExtraKeywords([]);
      setActiveAnalysis(result);
      setChatMessages(result.chat_messages || []);
      setActiveTab('risks');
      setActiveItemId(null);
      setSelectedQuote('');
      navigateTo('workspace');
      loadHistory();
    } catch (err) {
      const msg = extractApiError(err, 'Phân tích hợp đồng thất bại.');
      if (maskPreview) {
        setPreviewError(msg);
      } else {
        setAnalyzeError(msg);
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleConfirmPreviewAnalyze = async () => {
    if (!pendingUpload) return;
    await handleAnalyze({ ...pendingUpload, extraKeywords });
  };

  const handleSelectHistory = async (analysisId, targetTab = 'risks') => {
    setAnalyzeError('');
    try {
      const detail = await contractApi.detail(analysisId);
      setActiveAnalysis(detail);
      setChatMessages(detail.chat_messages || []);
      setActiveTab(targetTab);
      setActiveItemId(null);
      setSelectedQuote('');
      const nextView = targetTab === 'chat' ? 'chat' : 'workspace';
      setActiveView(nextView);
      const url = new URL(window.location.href);
      url.searchParams.set('view', nextView);
      window.history.replaceState({}, '', url);
    } catch (err) {
      setAnalyzeError(extractApiError(err, 'Không thể mở lại phiên rà soát này.'));
    }
  };

  const handleDeleteHistory = async (analysisId) => {
    try {
      await contractApi.remove(analysisId);
      setHistory((prev) => prev.filter((item) => item.analysis_id !== analysisId));
      if (activeAnalysis?.analysis_id === analysisId) {
        setActiveAnalysis(null);
        setChatMessages([]);
      }
    } catch {
      // bỏ qua
    }
  };

  const handleNewReview = () => {
    setSelectedQuote('');
    setActiveItemId(null);
    setActiveTab('risks');
    navigateTo('review');
  };

  const handleOpenSplitTab = (tabName) => {
    setActiveTab(tabName);
    navigateTo(tabName === 'chat' ? 'chat' : 'workspace');
  };

  const handleOpenHistoryWithFilter = (role) => {
    setHistoryRoleFilter(role);
    navigateTo('history');
  };

  const handleOpenLawsWithFilter = (lawName) => {
    setLawsInitialFilter(lawName);
    navigateTo('laws');
  };

  const handleOpenAdminTab = (tabName) => {
    setAdminTab(tabName || 'overview');
    navigateTo('admin');
  };

  // Khi bấm vùng đánh dấu ở khung trái -> mở tab tương ứng và cuộn đến thẻ ở khung phải
  const handleSelectFindingFromDoc = (findingId, kind) => {
    setActiveItemId(findingId);
    setActiveTab(kind === 'rule' ? 'rules' : 'risks');
    setActiveView('workspace');
    setTimeout(() => {
      document
        .getElementById(`finding-card-${findingId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  // Bôi đen để hỏi AI (FR-07 / TC-07)
  const handleAskAboutSelection = (quote) => {
    setSelectedQuote(quote);
    setActiveTab('chat');
    setActiveView('chat');
  };

  // Trích dẫn có thể bấm trong khung Chat -> cuộn và làm nổi bật điều khoản ở ContractViewer bên trái (TC-07)
  const handleCitationClick = (citationText) => {
    setCitationJump((prev) => ({ query: citationText, nonce: prev.nonce + 1 }));
  };

  const risksCount = activeAnalysis?.risks?.length || 0;
  const rulesCount = activeAnalysis?.rule_errors?.length || 0;

  const renderSplitView = () => (
    <div className="mx-auto grid h-[calc(100vh-94px)] max-w-[1600px] grid-cols-1 gap-4 p-4 lg:grid-cols-12">
      {/* Cột trái: Trình xem nội dung hợp đồng kèm đánh dấu đồng bộ */}
      <div className="min-h-[420px] lg:col-span-6 xl:col-span-7 h-full overflow-hidden">
        <ContractViewer
          analysis={activeAnalysis}
          activeItemId={activeItemId}
          citationJumpQuery={citationJump.query}
          citationJumpNonce={citationJump.nonce}
          onSelectFinding={handleSelectFindingFromDoc}
          onAskAboutSelection={handleAskAboutSelection}
          onOpenPiiModal={() => setPiiModalOpen(true)}
        />
      </div>

      {/* Cột phải: Bảng kiểm tra theo tab (Rủi ro / Hybrid Rule Engine / Hỏi đáp AI) */}
      <section
        aria-label="Bảng phân tích rủi ro, kiểm toán số học và hỏi đáp AI"
        className="flex h-full min-h-[480px] flex-col overflow-hidden rounded-xl border border-[#CBD5E1] bg-white shadow-xs lg:col-span-6 xl:col-span-5"
      >
        {/* Thanh chuyển tab */}
        <div
          role="tablist"
          className="grid grid-cols-3 border-b border-[#E2E8F0] bg-[#F8FAFC] p-1.5 gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'risks'}
            onClick={() => {
              setActiveTab('risks');
              setActiveView('workspace');
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F] ${
              activeTab === 'risks'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
            <span className="truncate">Rủi ro ({risksCount})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'rules'}
            onClick={() => {
              setActiveTab('rules');
              setActiveView('workspace');
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F] ${
              activeTab === 'rules'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <Calculator className="h-3.5 w-3.5 text-[#0369A1]" aria-hidden="true" />
            <span className="truncate">Rule Engine ({rulesCount})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'chat'}
            onClick={() => {
              setActiveTab('chat');
              setActiveView('chat');
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F] ${
              activeTab === 'chat'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
            <span className="truncate">Hỏi đáp AI</span>
            {selectedQuote ? (
              <span className="h-2 w-2 rounded-full bg-[#FF751F]" aria-label="Có đoạn bôi đen" />
            ) : null}
          </button>
        </div>

        {/* Nội dung tab đang chọn */}
        <div className="legal-scroll flex-1 overflow-y-auto p-4">
          {activeTab === 'risks' ? (
            <RiskPanel
              analysis={activeAnalysis}
              activeItemId={activeItemId}
              onSelectRisk={(id) => setActiveItemId(id)}
              onAskAboutQuote={handleAskAboutSelection}
            />
          ) : null}

          {activeTab === 'rules' ? (
            <RulePanel
              ruleErrors={activeAnalysis.rule_errors || []}
              activeItemId={activeItemId}
              onSelectRule={(id) => setActiveItemId(id)}
            />
          ) : null}

          {activeTab === 'chat' ? (
            <ChatBox
              analysis={activeAnalysis}
              messages={chatMessages}
              selectedQuote={selectedQuote}
              onClearSelectedQuote={() => setSelectedQuote('')}
              onMessagesUpdate={setChatMessages}
              onClickCitation={handleCitationClick}
            />
          ) : null}
        </div>
      </section>
    </div>
  );

  const renderChatPickerEmptyState = () => (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="rounded-2xl border border-[#CBD5E1] bg-white p-8 text-center shadow-xs">
        <MessageSquareText className="mx-auto h-11 w-11 text-[#FF751F]" aria-hidden="true" />
        <h1 className="mt-4 font-serif text-2xl font-bold text-[#0F172A]">
          Trợ lý Hỏi đáp AI theo Hợp đồng
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-[#475569]">
          Chọn một hợp đồng đã rà soát bên dưới để mở khung chat (hỗ trợ bôi đen điều khoản &amp; nhảy trích dẫn tự động), hoặc tải lên hợp đồng mới.
        </p>

        {!user ? (
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B]"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Đăng nhập để mở lịch sử &amp; hỏi AI</span>
          </button>
        ) : history.length > 0 ? (
          <div className="mt-6 space-y-2 text-left">
            <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Chọn nhanh hợp đồng gần đây để hỏi AI
            </p>
            {history.slice(0, 5).map((item) => (
              <button
                key={item.analysis_id}
                type="button"
                onClick={() => handleSelectHistory(item.analysis_id, 'chat')}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-left transition-colors hover:border-[#FF751F] hover:bg-[#FFF7ED]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-4 w-4 shrink-0 text-[#FF751F]" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[#0F172A]">{item.filename}</div>
                    <div className="text-[11px] text-[#64748B]">
                      {item.user_role === 'BUYER' ? 'Bên Mua' : 'Bên Bán'} · {item.overall_score}/100đ
                    </div>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-semibold text-[#C2410C]">Mở Chat →</span>
              </button>
            ))}
          </div>
        ) : (
          <button
            type="button"
            onClick={handleNewReview}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B]"
          >
            <Plus className="h-4 w-4 text-[#FF751F]" aria-hidden="true" />
            <span>Tải hợp đồng đầu tiên để bắt đầu hỏi AI</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Header
        user={user}
        activeView={activeView}
        onNavigate={navigateTo}
        hasActiveAnalysis={Boolean(activeAnalysis)}
        history={history}
        onNewAnalysis={handleNewReview}
        onOpenSplitTab={handleOpenSplitTab}
        onOpenHistoryWithFilter={handleOpenHistoryWithFilter}
        onOpenContract={(id) => handleSelectHistory(id, 'risks')}
        onOpenLawsWithFilter={handleOpenLawsWithFilter}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={handleLogout}
      />

      <main id="main-content" className="flex-1 min-w-0">
        {user?.role === 'ADMIN' ? (
          activeView === 'account' ? (
            <AccountPage
              user={user}
              historyCount={0}
              userSettings={userSettings}
              onSettingsUpdated={syncSettingsToPreferences}
              onUserUpdated={setUser}
              onHistoryCleared={() => {}}
              onHistoryReload={() => {}}
              onAccountDeleted={handleLogout}
              onBackToAdmin={() => navigateTo('admin')}
              onOpenAuth={() => setAuthOpen(true)}
            />
          ) : (
            <AdminPage
              user={user}
              initialTab={adminTab}
              onHealthUpdated={setHealth}
            />
          )
        ) : (
          <>
        {activeView === 'review' ? (
          <UploadZone
            user={user}
            defaultRole={preferences.defaultRole}
            defaultPiiMask={preferences.defaultPiiMask}
            onAnalyze={handleAnalyze}
            onPreviewMask={handlePreviewMask}
            onRequireAuth={() => setAuthOpen(true)}
            onOpenSettings={() => navigateTo('account')}
            analyzing={analyzing}
            previewing={previewingMask}
            error={analyzeError}
          />
        ) : null}

        {activeView === 'workspace' ? (
          activeAnalysis ? (
            renderSplitView()
          ) : (
            <UploadZone
              user={user}
              defaultRole={preferences.defaultRole}
              defaultPiiMask={preferences.defaultPiiMask}
              onAnalyze={handleAnalyze}
              onPreviewMask={handlePreviewMask}
              onRequireAuth={() => setAuthOpen(true)}
              onOpenSettings={() => navigateTo('account')}
              analyzing={analyzing}
              previewing={previewingMask}
              error={analyzeError}
            />
          )
        ) : null}

          {activeView === 'chat' ? (
            activeAnalysis ? renderSplitView() : renderChatPickerEmptyState()
          ) : null}

          {activeView === 'history' ? (
            <HistoryPage
              user={user}
              history={history}
              loading={historyLoading}
              roleFilter={historyRoleFilter}
              onRoleFilterChange={setHistoryRoleFilter}
              onOpenAuth={() => setAuthOpen(true)}
              onNewReview={handleNewReview}
              onOpenContract={(id) => handleSelectHistory(id, 'risks')}
              onOpenContractChat={(id) => handleSelectHistory(id, 'chat')}
              onDeleteContract={handleDeleteHistory}
            />
          ) : null}

          {activeView === 'laws' ? (
            <LawsPage
              lawFilter={lawsInitialFilter}
              onLawFilterChange={setLawsInitialFilter}
            />
          ) : null}

          {activeView === 'admin' ? (
            user?.role === 'ADMIN' ? (
              <AdminPage
                user={user}
                initialTab={adminTab}
                onHealthUpdated={setHealth}
              />
            ) : (
              <UploadZone
                user={user}
                defaultRole={preferences.defaultRole}
                defaultPiiMask={preferences.defaultPiiMask}
                onAnalyze={handleAnalyze}
                onPreviewMask={handlePreviewMask}
                onRequireAuth={() => setAuthOpen(true)}
                onOpenSettings={() => navigateTo('account')}
                analyzing={analyzing}
                previewing={previewingMask}
                error={analyzeError}
              />
            )
          ) : null}

          {activeView === 'account' ? (
            <AccountPage
              user={user}
              historyCount={history.length}
              userSettings={userSettings}
              onSettingsUpdated={syncSettingsToPreferences}
              onUserUpdated={setUser}
              onHistoryCleared={() => {
                setHistory([]);
                setActiveAnalysis(null);
                setChatMessages([]);
              }}
              onHistoryReload={loadHistory}
              onAccountDeleted={handleLogout}
              onOpenAuth={() => setAuthOpen(true)}
            />
          ) : null}
          </>
        )}
      </main>

      {/* Các hộp thoại Modal */}
      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      <PiiModal
        isOpen={piiModalOpen}
        onClose={() => setPiiModalOpen(false)}
        analysis={activeAnalysis}
      />

      <MaskPreviewModal
        isOpen={Boolean(maskPreview)}
        preview={maskPreview}
        userRole={pendingUpload?.userRole || preferences.defaultRole}
        extraKeywords={extraKeywords}
        remasking={remasking}
        analyzing={analyzing}
        error={previewError}
        onUpdateExtraKeywords={handleUpdateExtraKeywords}
        onConfirmAnalyze={handleConfirmPreviewAnalyze}
        onClose={handleCloseMaskPreview}
      />
    </div>
  );
}
