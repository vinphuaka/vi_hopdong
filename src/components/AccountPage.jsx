import React, { useEffect, useState } from 'react';
import {
  User as UserIcon,
  ShieldCheck,
  Sliders,
  Lock,
  Database,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  LogIn,
  Download,
  Plus,
  X,
  Phone,
  Briefcase,
  Mail,
  Eye,
  EyeOff,
  ArrowLeft,
} from 'lucide-react';
import { authApi, contractApi, extractApiError } from '../services/api';

const PII_ENTITY_OPTIONS = [
  { key: 'CONG_TY', label: 'Tên Công ty / Tổ chức', sample: 'Công ty TNHH…' },
  { key: 'MST', label: 'Mã số thuế (MST)', sample: '0101234567' },
  { key: 'STK', label: 'Số tài khoản ngân hàng', sample: '0011004123456' },
  { key: 'CCCD', label: 'CCCD / CMND', sample: '001085012345' },
  { key: 'SDT', label: 'Số điện thoại', sample: '0912345678' },
  { key: 'EMAIL', label: 'Địa chỉ Email', sample: 'info@company.vn' },
  { key: 'DIA_CHI', label: 'Địa chỉ trụ sở', sample: '123 Lê Lợi, Q.1' },
  { key: 'DAI_DIEN', label: 'Người đại diện', sample: 'Ông Nguyễn Văn A' },
];

export const DEFAULT_USER_SETTINGS = {
  default_role: 'BUYER',
  default_pii_mask: true,
  pii_enabled_types: PII_ENTITY_OPTIONS.map((o) => o.key),
  pii_custom_keywords: [],
  default_vat_rate: 10,
  max_advance_pct: 30,
  max_credit_days: 30,
  review_strictness: 'STANDARD',
  retention_days: 0,
};

export function AccountPage({
  user,
  historyCount = 0,
  userSettings,
  onSettingsUpdated,
  onUserUpdated,
  onHistoryCleared,
  onHistoryReload,
  onAccountDeleted,
  onBackToAdmin,
  onOpenAuth,
}) {
  const isAdmin = user?.role === 'ADMIN';
  const [section, setSection] = useState('profile'); // Mục đang chọn: 'profile' | 'pii' | 'rules' | 'security' | 'data'

  // 1. Trạng thái hồ sơ cá nhân (Email chỉ đọc, không cho phép chỉnh sửa)
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [jobTitle, setJobTitle] = useState(user?.job_title || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });

  // 2, 3 & 5. Cài đặt người dùng lưu trên máy chủ
  const [settingsForm, setSettingsForm] = useState(() => ({
    ...DEFAULT_USER_SETTINGS,
    ...(userSettings || {}),
  }));
  const [newKeyword, setNewKeyword] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState({ type: '', text: '' });

  // 4. Trạng thái đổi mật khẩu
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState({ current: false, next: false, confirm: false });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });

  // 5. Trạng thái xuất dữ liệu & khu vực thao tác nguy hiểm
  const [exportingFmt, setExportingFmt] = useState('');
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [dataMsg, setDataMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone || '');
    setJobTitle(user?.job_title || '');
  }, [user?.full_name, user?.phone, user?.job_title]);

  useEffect(() => {
    if (userSettings) {
      setSettingsForm({ ...DEFAULT_USER_SETTINGS, ...userSettings });
    }
  }, [userSettings]);

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 text-center">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-xs">
          <UserIcon className="mx-auto h-10 w-10 text-[#FF751F]" aria-hidden="true" />
          <h1 className="mt-3 font-serif text-xl font-bold text-[#0F172A]">
            Cài đặt &amp; Tài khoản
          </h1>
          <p className="mt-1.5 text-xs text-[#64748B]">
            Đăng nhập để chỉnh sửa hồ sơ, tùy chỉnh ẩn danh PII, ngưỡng rà soát B2B và quản lý dữ liệu.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Đăng nhập</span>
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    setSavingProfile(true);
    try {
      const updated = await authApi.updateProfile({
        full_name: fullName.trim(),
        phone: phone.trim(),
        job_title: jobTitle.trim(),
      });
      onUserUpdated(updated);
      setProfileMsg({ type: 'ok', text: 'Đã cập nhật thông tin tài khoản.' });
    } catch (err) {
      setProfileMsg({ type: 'err', text: extractApiError(err, 'Không thể cập nhật thông tin.') });
    } finally {
      setSavingProfile(false);
    }
  };

  const persistUserSettings = async (nextPayload, successText = 'Đã lưu cài đặt.', notifyTarget = 'settings') => {
    if (notifyTarget === 'data') {
      setDataMsg({ type: '', text: '' });
    } else {
      setSettingsMsg({ type: '', text: '' });
    }
    setSavingSettings(true);
    try {
      const saved = await authApi.updateSettings(nextPayload);
      setSettingsForm(saved);
      onSettingsUpdated(saved);
      if (notifyTarget === 'data') {
        setDataMsg({ type: 'ok', text: successText });
        if (onHistoryReload) onHistoryReload();
      } else {
        setSettingsMsg({ type: 'ok', text: successText });
      }
    } catch (err) {
      const msg = extractApiError(err, 'Không thể lưu cài đặt.');
      if (notifyTarget === 'data') {
        setDataMsg({ type: 'err', text: msg });
      } else {
        setSettingsMsg({ type: 'err', text: msg });
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const togglePiiType = (key) => {
    setSettingsMsg({ type: '', text: '' });
    setSettingsForm((prev) => {
      const exists = prev.pii_enabled_types.includes(key);
      const nextTypes = exists
        ? prev.pii_enabled_types.filter((t) => t !== key)
        : [...prev.pii_enabled_types, key];
      return { ...prev, pii_enabled_types: nextTypes };
    });
  };

  const handleAddCustomKeyword = () => {
    const trimmed = newKeyword.trim();
    if (!trimmed) return;
    setSettingsMsg({ type: '', text: '' });
    if (settingsForm.pii_custom_keywords.length >= 30) {
      setSettingsMsg({ type: 'err', text: 'Tối đa 30 từ khóa nhạy cảm riêng.' });
      return;
    }
    const dup = settingsForm.pii_custom_keywords.some(
      (kw) => kw.toLowerCase() === trimmed.toLowerCase(),
    );
    if (dup) {
      setNewKeyword('');
      return;
    }
    setSettingsForm((prev) => ({
      ...prev,
      pii_custom_keywords: [...prev.pii_custom_keywords, trimmed],
    }));
    setNewKeyword('');
  };

  const handleRemoveCustomKeyword = (kwToRemove) => {
    setSettingsForm((prev) => ({
      ...prev,
      pii_custom_keywords: prev.pii_custom_keywords.filter((kw) => kw !== kwToRemove),
    }));
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'err', text: 'Mật khẩu xác nhận không khớp.' });
      return;
    }
    setSavingPassword(true);
    try {
      await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMsg({ type: 'ok', text: 'Đổi mật khẩu thành công.' });
    } catch (err) {
      setPasswordMsg({ type: 'err', text: extractApiError(err, 'Không thể đổi mật khẩu.') });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleExport = async (format) => {
    setDataMsg({ type: '', text: '' });
    setExportingFmt(format);
    try {
      const { filename } = await contractApi.exportHistory(format);
      setDataMsg({ type: 'ok', text: `Đã tải xuống tệp ${filename}.` });
    } catch (err) {
      setDataMsg({ type: 'err', text: extractApiError(err, 'Không thể xuất dữ liệu.') });
    } finally {
      setExportingFmt('');
    }
  };

  const handleClearHistory = async () => {
    setDataMsg({ type: '', text: '' });
    setClearingHistory(true);
    try {
      const res = await contractApi.clearHistory();
      setConfirmClearHistory(false);
      onHistoryCleared();
      setDataMsg({
        type: 'ok',
        text: `Đã xóa sạch ${res.deleted_count ?? 0} bản phân tích khỏi lịch sử.`,
      });
    } catch (err) {
      setDataMsg({ type: 'err', text: extractApiError(err, 'Không thể xóa lịch sử.') });
    } finally {
      setClearingHistory(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDataMsg({ type: '', text: '' });
    setDeletingAccount(true);
    try {
      await authApi.deleteAccount({ confirm_email: confirmEmail.trim() });
      onAccountDeleted();
    } catch (err) {
      setDataMsg({ type: 'err', text: extractApiError(err, 'Không thể xóa tài khoản.') });
    } finally {
      setDeletingAccount(false);
    }
  };

  const tabs = isAdmin
    ? [
        { id: 'profile', label: 'Hồ sơ cá nhân', Icon: UserIcon },
        { id: 'security', label: 'Đổi mật khẩu', Icon: Lock },
      ]
    : [
        { id: 'profile', label: 'Hồ sơ cá nhân', Icon: UserIcon },
        { id: 'pii', label: 'Quy tắc ẩn danh PII', Icon: ShieldCheck },
        { id: 'rules', label: 'Ngưỡng rà soát B2B', Icon: Sliders },
        { id: 'security', label: 'Đổi mật khẩu', Icon: Lock },
        { id: 'data', label: 'Dữ liệu & Tài khoản', Icon: Database },
      ];

  const activeSection = isAdmin && section !== 'profile' && section !== 'security' ? 'profile' : section;

  const renderBanner = (msg) =>
    msg.text ? (
      <div
        role={msg.type === 'err' ? 'alert' : 'status'}
        className={`flex items-center gap-2 rounded-lg border p-3 text-xs ${
          msg.type === 'ok'
            ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
            : 'border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]'
        }`}
      >
        {msg.type === 'ok' ? (
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>{msg.text}</span>
      </div>
    ) : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-2xl font-bold text-[#0F172A]">
          {isAdmin ? 'Tài khoản Quản trị' : 'Cài đặt & Tài khoản'}
        </h1>
        {isAdmin && onBackToAdmin ? (
          <button
            type="button"
            onClick={onBackToAdmin}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#FF751F] hover:text-[#C2410C]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quay lại Quản trị</span>
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        {/* Thanh điều hướng dạng thẻ bên trái */}
        <nav aria-label="Mục cài đặt" className="space-y-1 md:col-span-4 lg:col-span-3">
          {tabs.map(({ id, label, Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setSection(id);
                  setSettingsMsg({ type: '', text: '' });
                }}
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

        {/* Khung nội dung bên phải */}
        <div className="md:col-span-8 lg:col-span-9">
          {/* 1. Hồ sơ cá nhân (cho phép sửa trừ Email) */}
          {activeSection === 'profile' ? (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-5"
            >
              <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-4">
                <h2 className="text-sm font-bold text-[#0F172A]">Hồ sơ cá nhân</h2>
                <div className="flex items-center gap-2">
                  {!isAdmin ? (
                    <span className="rounded-md bg-[#F8FAFC] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#475569] tabular-nums">
                      {historyCount} hợp đồng
                    </span>
                  ) : null}
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      user.role === 'ADMIN'
                        ? 'bg-[#FEF3C7] text-[#92400E]'
                        : 'bg-[#F1F5F9] text-[#334155]'
                    }`}
                  >
                    {user.role}
                  </span>
                </div>
              </div>

              {renderBanner(profileMsg)}

              {/* Email bị khóa chỉ đọc */}
              <div>
                <label htmlFor="profile-email" className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#334155]">
                  <span>Email đăng nhập</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B]">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Không thể thay đổi
                  </span>
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                  <input
                    id="profile-email"
                    type="email"
                    value={user.email}
                    disabled
                    readOnly
                    className="w-full cursor-not-allowed rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 font-mono text-sm text-[#64748B]"
                  />
                </div>
              </div>

              {/* Họ và tên có thể chỉnh sửa */}
              <div>
                <label htmlFor="profile-fullname" className="mb-1.5 block text-xs font-semibold text-[#334155]">
                  Họ và tên hiển thị
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                  <input
                    id="profile-fullname"
                    type="text"
                    required
                    maxLength={120}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Văn An"
                    className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-9 pr-3 text-sm text-[#0F172A] focus-visible:border-[#FF751F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]/25"
                  />
                </div>
              </div>

              {/* Số điện thoại và chức danh có thể chỉnh sửa */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="profile-phone" className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    Số điện thoại
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                    <input
                      id="profile-phone"
                      type="tel"
                      maxLength={30}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0912 345 678"
                      className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-9 pr-3 text-sm text-[#0F172A] focus-visible:border-[#FF751F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]/25"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="profile-job-title" className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    Chức danh / Bộ phận
                  </label>
                  <div className="relative">
                    <Briefcase className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
                    <input
                      id="profile-job-title"
                      type="text"
                      maxLength={120}
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="Pháp chế / Mua hàng / Giám đốc"
                      className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-9 pr-3 text-sm text-[#0F172A] focus-visible:border-[#FF751F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]/25"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                {savingProfile ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                <span>Lưu thông tin</span>
              </button>
            </form>
          ) : null}

          {/* 2. Quy tắc ẩn danh PII */}
          {!isAdmin && activeSection === 'pii' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                persistUserSettings(settingsForm, 'Đã lưu quy tắc ẩn danh PII.');
              }}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-5"
            >
              <div className="border-b border-[#F1F5F9] pb-4">
                <h2 className="text-sm font-bold text-[#0F172A]">Quy tắc Ẩn danh PII (Privacy-First)</h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Chọn loại dữ liệu nhạy cảm được tự động thay thế trước khi gửi sang AI.
                </p>
              </div>

              {renderBanner(settingsMsg)}

              {/* Công tắc bật/tắt chính */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4.5 w-4.5 text-[#059669]" aria-hidden="true" />
                  <label htmlFor="pref-pii-toggle" className="cursor-pointer text-xs font-semibold text-[#0F172A]">
                    Tự động bật Ẩn danh PII (mã hóa Fernet)
                  </label>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    id="pref-pii-toggle"
                    type="checkbox"
                    checked={settingsForm.default_pii_mask}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, default_pii_mask: e.target.checked }))
                    }
                    className="peer sr-only"
                  />
                  <div className="h-5.5 w-10 rounded-full bg-[#CBD5E1] transition-colors peer-checked:bg-[#059669] after:absolute after:left-0.5 after:top-0.5 after:h-4.5 after:w-4.5 after:rounded-full after:bg-white after:shadow-xs after:transition-transform peer-checked:after:translate-x-4.5" />
                </label>
              </div>

              {/* Danh sách ô chọn theo từng loại thực thể */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#334155]">
                    Loại thực thể cần che ({settingsForm.pii_enabled_types.length}/8)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        pii_enabled_types:
                          prev.pii_enabled_types.length === PII_ENTITY_OPTIONS.length
                            ? []
                            : PII_ENTITY_OPTIONS.map((o) => o.key),
                      }))
                    }
                    className="text-[11px] font-semibold text-[#C2410C] hover:underline"
                  >
                    {settingsForm.pii_enabled_types.length === PII_ENTITY_OPTIONS.length
                      ? 'Bỏ chọn tất cả'
                      : 'Chọn tất cả'}
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {PII_ENTITY_OPTIONS.map(({ key, label, sample }) => {
                    const checked = settingsForm.pii_enabled_types.includes(key);
                    return (
                      <label
                        key={key}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition-colors ${
                          checked
                            ? 'border-[#A7F3D0] bg-[#ECFDF5]/60 text-[#0F172A]'
                            : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#CBD5E1]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePiiType(key)}
                          className="h-4 w-4 rounded accent-[#059669]"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{label}</div>
                          <div className="font-mono text-[10px] text-[#64748B] truncate">
                            [{key}_1] · {sample}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Từ khóa nhạy cảm tùy chỉnh */}
              <div>
                <label htmlFor="pii-custom-kw" className="mb-1.5 block text-xs font-semibold text-[#334155]">
                  Từ khóa nhạy cảm riêng (che thành [CUSTOM_N])
                </label>
                <div className="flex gap-2">
                  <input
                    id="pii-custom-kw"
                    type="text"
                    value={newKeyword}
                    onChange={(e) => setNewKeyword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomKeyword();
                      }
                    }}
                    placeholder="VD: Dự án Phoenix, Tên dự án mật, Mã nội bộ…"
                    className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus-visible:border-[#FF751F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]/25"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomKeyword}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Thêm</span>
                  </button>
                </div>

                {settingsForm.pii_custom_keywords.length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {settingsForm.pii_custom_keywords.map((kw) => (
                      <span
                        key={kw}
                        className="inline-flex items-center gap-1 rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-2.5 py-1 text-xs font-medium text-[#9A3412]"
                      >
                        <span>{kw}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomKeyword(kw)}
                          aria-label={`Xóa từ khóa ${kw}`}
                          className="rounded-full p-0.5 hover:bg-[#FFEDD5]"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1.5 text-[11px] text-[#94A3B8]">
                    Chưa có từ khóa riêng nào (tối đa 30 từ khóa).
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                {savingSettings ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                <span>Lưu quy tắc PII</span>
              </button>
            </form>
          ) : null}

          {/* 3. Ngưỡng quy tắc và rủi ro B2B */}
          {!isAdmin && activeSection === 'rules' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                persistUserSettings(settingsForm, 'Đã lưu cấu hình ngưỡng rà soát B2B.');
              }}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-5"
            >
              <div className="border-b border-[#F1F5F9] pb-4">
                <h2 className="text-sm font-bold text-[#0F172A]">Ngưỡng Kiểm toán &amp; Rủi ro B2B</h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Áp dụng trực tiếp cho Rule Engine tính thuế VAT và bộ lọc cảnh báo AI khi rà soát hợp đồng.
                </p>
              </div>

              {renderBanner(settingsMsg)}

              {/* Thuế suất VAT mặc định và mức độ rà soát nghiêm ngặt */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="mb-2 block text-xs font-semibold text-[#334155]">
                    Thuế suất VAT mặc định
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {[8, 10].map((rate) => {
                      const active = settingsForm.default_vat_rate === rate;
                      return (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => setSettingsForm((p) => ({ ...p, default_vat_rate: rate }))}
                          className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                            active
                              ? 'border-[#FF751F] bg-[#FFF7ED] text-[#C2410C]'
                              : 'border-[#E2E8F0] text-[#475569] hover:border-[#CBD5E1]'
                          }`}
                        >
                          VAT {rate}%
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="mb-2 block text-xs font-semibold text-[#334155]">
                    Mức độ chặt chẽ AI
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { val: 'STANDARD', label: 'Tiêu chuẩn' },
                      { val: 'STRICT', label: 'Nghiêm ngặt' },
                    ].map(({ val, label }) => {
                      const active = settingsForm.review_strictness === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setSettingsForm((p) => ({ ...p, review_strictness: val }))}
                          className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                            active
                              ? 'border-[#FF751F] bg-[#FFF7ED] text-[#C2410C]'
                              : 'border-[#E2E8F0] text-[#475569] hover:border-[#CBD5E1]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Tỷ lệ tạm ứng tối đa (%) */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="max-advance-range" className="font-semibold text-[#0F172A]">
                    Ngưỡng tạm ứng tối đa (cảnh báo Bên Mua)
                  </label>
                  <span className="rounded-md bg-white px-2 py-0.5 font-mono font-bold text-[#C2410C] ring-1 ring-[#FDBA74] tabular-nums">
                    {settingsForm.max_advance_pct}%
                  </span>
                </div>
                <input
                  id="max-advance-range"
                  type="range"
                  min={10}
                  max={90}
                  step={5}
                  value={settingsForm.max_advance_pct}
                  onChange={(e) =>
                    setSettingsForm((p) => ({ ...p, max_advance_pct: Number(e.target.value) }))
                  }
                  className="w-full accent-[#FF751F]"
                />
                <div className="flex items-center gap-2">
                  {[30, 50, 80].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSettingsForm((p) => ({ ...p, max_advance_pct: v }))}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        settingsForm.max_advance_pct === v
                          ? 'bg-[#FF751F] text-white'
                          : 'bg-white text-[#475569] ring-1 ring-[#E2E8F0]'
                      }`}
                    >
                      {v}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Số ngày công nợ tối đa */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="max-credit-range" className="font-semibold text-[#0F172A]">
                    Thời hạn công nợ tối đa (cảnh báo Bên Bán)
                  </label>
                  <span className="rounded-md bg-white px-2 py-0.5 font-mono font-bold text-[#C2410C] ring-1 ring-[#FDBA74] tabular-nums">
                    {settingsForm.max_credit_days} ngày
                  </span>
                </div>
                <input
                  id="max-credit-range"
                  type="range"
                  min={7}
                  max={180}
                  step={1}
                  value={settingsForm.max_credit_days}
                  onChange={(e) =>
                    setSettingsForm((p) => ({ ...p, max_credit_days: Number(e.target.value) }))
                  }
                  className="w-full accent-[#FF751F]"
                />
                <div className="flex items-center gap-2">
                  {[15, 30, 60, 90].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSettingsForm((p) => ({ ...p, max_credit_days: v }))}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        settingsForm.max_credit_days === v
                          ? 'bg-[#FF751F] text-white'
                          : 'bg-white text-[#475569] ring-1 ring-[#E2E8F0]'
                      }`}
                    >
                      {v} ngày
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                {savingSettings ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                <span>Lưu ngưỡng rà soát</span>
              </button>
            </form>
          ) : null}

          {/* 4. Đổi mật khẩu */}
          {activeSection === 'security' ? (
            <form
              onSubmit={handleChangePassword}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-4"
            >
              <div className="border-b border-[#F1F5F9] pb-4">
                <h2 className="text-sm font-bold text-[#0F172A]">Đổi mật khẩu</h2>
              </div>

              {renderBanner(passwordMsg)}

              <div>
                <label htmlFor="pw-current" className="mb-1 block text-xs font-semibold text-[#334155]">
                  Mật khẩu hiện tại
                </label>
                <div className="relative">
                  <input
                    id="pw-current"
                    type={showPw.current ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-3 pr-10 text-sm focus-visible:border-[#FF751F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((p) => ({ ...p, current: !p.current }))}
                    aria-label={showPw.current ? 'Ẩn mật khẩu hiện tại' : 'Hiện mật khẩu hiện tại'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                  >
                    {showPw.current ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="pw-new" className="mb-1 block text-xs font-semibold text-[#334155]">
                  Mật khẩu mới
                </label>
                <div className="relative">
                  <input
                    id="pw-new"
                    type={showPw.next ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự…"
                    className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-3 pr-10 text-sm focus-visible:border-[#FF751F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((p) => ({ ...p, next: !p.next }))}
                    aria-label={showPw.next ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                  >
                    {showPw.next ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="pw-confirm" className="mb-1 block text-xs font-semibold text-[#334155]">
                  Nhập lại mật khẩu mới
                </label>
                <div className="relative">
                  <input
                    id="pw-confirm"
                    type={showPw.confirm ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-3 pr-10 text-sm focus-visible:border-[#FF751F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((p) => ({ ...p, confirm: !p.confirm }))}
                    aria-label={showPw.confirm ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                  >
                    {showPw.confirm ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                {savingPassword ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                <span>Cập nhật mật khẩu</span>
              </button>
            </form>
          ) : null}

          {/* 5. Thời hạn lưu trữ bảo mật, xuất dữ liệu và xóa tài khoản */}
          {!isAdmin && activeSection === 'data' ? (
            <div className="space-y-4">
              {renderBanner(dataMsg)}

              {/* Chính sách tự động xóa theo thời hạn */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
                <h2 className="text-sm font-bold text-[#0F172A]">Chính sách tự động xóa lịch sử</h2>
                <p className="text-xs text-[#64748B]">
                  Tự động dọn dẹp các bản phân tích cũ hơn thời hạn đã chọn để tăng bảo mật dữ liệu hợp đồng.
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { days: 0, label: 'Không tự xóa' },
                    { days: 7, label: 'Sau 7 ngày' },
                    { days: 30, label: 'Sau 30 ngày' },
                  ].map(({ days, label }) => {
                    const active = settingsForm.retention_days === days;
                    return (
                      <button
                        key={days}
                        type="button"
                        disabled={savingSettings}
                        onClick={() => {
                          const next = { ...settingsForm, retention_days: days };
                          setSettingsForm(next);
                          persistUserSettings(next, `Đã áp dụng lưu giữ: ${label}.`, 'data');
                        }}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                          active
                            ? 'border-[#FF751F] bg-[#FFF7ED] text-[#C2410C]'
                            : 'border-[#E2E8F0] text-[#475569] hover:border-[#CBD5E1]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Xuất dữ liệu */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
                <h2 className="text-sm font-bold text-[#0F172A]">Xuất dữ liệu rà soát</h2>
                <p className="text-xs text-[#64748B]">
                  Tải về toàn bộ lịch sử phân tích hợp đồng của bạn ({historyCount} bản) để lưu trữ hoặc báo cáo.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={Boolean(exportingFmt)}
                    onClick={() => handleExport('json')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
                  >
                    {exportingFmt === 'json' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5 text-[#FF751F]" aria-hidden="true" />
                    )}
                    <span>Xuất JSON</span>
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(exportingFmt)}
                    onClick={() => handleExport('csv')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
                  >
                    {exportingFmt === 'csv' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                    )}
                    <span>Xuất CSV (Excel)</span>
                  </button>
                </div>
              </div>

              {/* Xóa toàn bộ lịch sử rà soát */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3">
                <h2 className="text-sm font-bold text-[#0F172A]">Xóa toàn bộ lịch sử rà soát</h2>
                <p className="text-xs text-[#64748B]">
                  Xóa vĩnh viễn tất cả bản phân tích hợp đồng và lịch sử chat hiện có ({historyCount} bản).
                </p>
                {confirmClearHistory ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={clearingHistory}
                      onClick={handleClearHistory}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
                    >
                      {clearingHistory ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                      <span>Xác nhận xóa hết</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearHistory(false)}
                      className="rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-xs font-medium text-[#475569]"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={historyCount === 0}
                    onClick={() => setConfirmClearHistory(true)}
                    className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] disabled:opacity-50"
                  >
                    Xóa toàn bộ lịch sử
                  </button>
                )}
              </div>

              {/* Xóa tài khoản vĩnh viễn */}
              <form
                onSubmit={handleDeleteAccount}
                className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2]/40 p-5 space-y-3"
              >
                <h2 className="text-sm font-bold text-[#991B1B]">Xóa tài khoản vĩnh viễn</h2>
                <p className="text-xs text-[#7F1D1D]">
                  Nhập đúng email <code className="font-mono font-bold">{user.email}</code> để xác nhận xóa toàn bộ tài khoản và dữ liệu.
                </p>
                <input
                  type="email"
                  required
                  spellCheck={false}
                  value={confirmEmail}
                  onChange={(e) => setConfirmEmail(e.target.value)}
                  placeholder={user.email}
                  className="w-full rounded-lg border border-[#FCA5A5] bg-white px-3 py-2 text-xs focus-visible:border-[#DC2626] focus-visible:outline-none"
                />
                <button
                  type="submit"
                  disabled={deletingAccount || confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
                >
                  {deletingAccount ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  <span>Xóa tài khoản</span>
                </button>
              </form>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
