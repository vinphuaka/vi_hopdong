import React, { useEffect, useRef, useState } from 'react';
import {
  Scale,
  BookOpen,
  LogOut,
  LogIn,
  Menu,
  FileSearch,
  MessageSquareText,
  History,
  ChevronDown,
  UploadCloud,
  ShoppingBag,
  Store,
  FileText,
  Settings,
} from 'lucide-react';

export function Header({
  user,
  activeView,
  onNavigate,
  hasActiveAnalysis,
  history = [],
  onNewAnalysis,
  onOpenSplitTab,
  onOpenHistoryWithFilter,
  onOpenContract,
  onOpenLawsWithFilter,
  onOpenAuth,
  onLogout,
}) {
  const isAdmin = user?.role === 'ADMIN';
  const [openMenuId, setOpenMenuId] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleClickMenuTrigger = (id) => {
    setOpenMenuId((cur) => (cur === id ? null : id));
  };

  const runAction = (fn) => {
    setOpenMenuId(null);
    setMobileMenuOpen(false);
    fn();
  };

  const menuGroups = [
    {
      id: 'review',
      label: 'Rà soát',
      Icon: FileSearch,
      items: [
        { label: 'Tải hợp đồng mới', Icon: UploadCloud, action: () => onNewAnalysis() },
        ...(hasActiveAnalysis
          ? [{ label: 'Quay lại hợp đồng đang mở', Icon: FileText, action: () => onOpenSplitTab('risks') }]
          : []),
      ],
    },
    {
      id: 'chat',
      label: 'Hỏi AI',
      Icon: MessageSquareText,
      items: [
        {
          label: hasActiveAnalysis ? 'Mở khung Chat hợp đồng đang xem' : 'Chọn hợp đồng để hỏi AI',
          Icon: MessageSquareText,
          action: () => (hasActiveAnalysis ? onOpenSplitTab('chat') : onNavigate('chat')),
        },
      ],
    },
    {
      id: 'history',
      label: 'Lịch sử',
      Icon: History,
      items: [
        { label: 'Tất cả lịch sử', Icon: History, action: () => onOpenHistoryWithFilter('ALL') },
        { label: 'Bên Mua (BUYER)', Icon: ShoppingBag, action: () => onOpenHistoryWithFilter('BUYER') },
        { label: 'Bên Bán (SELLER)', Icon: Store, action: () => onOpenHistoryWithFilter('SELLER') },
      ],
      recentContracts: user ? history.slice(0, 3) : [],
    },
    {
      id: 'laws',
      label: 'Kho Luật',
      Icon: BookOpen,
      items: [
        { label: 'Tất cả điều luật', Icon: BookOpen, action: () => onOpenLawsWithFilter('ALL') },
        { label: 'Luật Thương mại 2005', Icon: Scale, action: () => onOpenLawsWithFilter('Luật Thương mại 2005') },
        { label: 'Bộ luật Dân sự 2015', Icon: Scale, action: () => onOpenLawsWithFilter('Bộ luật Dân sự 2015') },
      ],
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
      {/* Thanh trên cùng: Thương hiệu (trái) + Tài khoản (phải) — không lặp nút điều hướng */}
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-4 lg:px-6">
        <button
          type="button"
          onClick={() => runAction(() => (isAdmin ? onNavigate('admin') : onNewAnalysis()))}
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]"
        >
          <img
            src="/logo-mark.png"
            alt="VI HOPDONG"
            width="34"
            height="34"
            className="h-8.5 w-8.5 shrink-0 rounded-lg object-cover ring-1 ring-[#FF751F]/25"
          />
          <span className="font-sans text-sm font-bold tracking-[0.14em] text-[#0F172A]">
            VI HOPDONG
          </span>
        </button>

        <div className="flex items-center gap-2">
          {user ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => runAction(() => onNavigate('account'))}
                title="Cài đặt & Quản lý tài khoản"
                className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F] ${
                  activeView === 'account'
                    ? 'border-[#FDBA74] bg-[#FFF7ED] text-[#C2410C]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#CBD5E1] hover:bg-[#F1F5F9]'
                }`}
              >
                <Settings className="h-3.5 w-3.5 text-[#FF751F] shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline max-w-[160px] truncate">
                  {user.full_name || user.email}
                </span>
                {user.role === 'ADMIN' ? (
                  <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#92400E]">
                    ADMIN
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Đăng xuất"
                title="Đăng xuất"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] transition-colors hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B]"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đăng nhập</span>
            </button>
          )}
        </div>
      </div>

      {/* Thanh điều hướng người dùng — ẩn hoàn toàn với ADMIN (Admin dùng giao diện Quản trị riêng) */}
      {!isAdmin ? (
      <nav
        ref={navRef}
        aria-label="Menu chức năng chính"
        className="relative border-t border-[#F1F5F9] bg-white"
      >
        {/* Nút bật/tắt menu trên di động */}
        <div className="px-4 py-1.5 md:hidden">
          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="flex w-full items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
          >
            <span className="inline-flex items-center gap-2">
              <Menu className="h-3.5 w-3.5 text-[#FF751F]" aria-hidden="true" />
              <span>Menu</span>
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#64748B] transition-transform ${mobileMenuOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Ngăn kéo menu trên di động */}
        {mobileMenuOpen ? (
          <div className="max-h-[70vh] overflow-y-auto border-t border-[#E2E8F0] bg-white px-4 py-2 space-y-1.5 md:hidden">
            {menuGroups.map((group) => {
              const GroupIcon = group.Icon;
              const isOpen = openMenuId === group.id;
              return (
                <div key={group.id} className="rounded-lg border border-[#E2E8F0] bg-white">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => handleClickMenuTrigger(group.id)}
                    className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold text-[#0F172A]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <GroupIcon className="h-4 w-4 text-[#FF751F]" aria-hidden="true" />
                      <span>{group.label}</span>
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[#FF751F] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen ? (
                    <div className="space-y-0.5 border-t border-[#F1F5F9] px-2 py-1.5">
                      {group.items.map((sub, i) => {
                        const SubIcon = sub.Icon;
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => runAction(sub.action)}
                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-[#334155] hover:bg-[#FFF7ED] hover:text-[#C2410C]"
                          >
                            <SubIcon className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                            <span>{sub.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Thanh menu ngang mở bằng thao tác bấm trên máy tính */}
        <div className="mx-auto hidden max-w-[1600px] items-center gap-1 px-4 md:flex lg:px-6">
          {menuGroups.map((group) => {
            const GroupIcon = group.Icon;
            const isActive =
              activeView === group.id || (group.id === 'review' && activeView === 'workspace');
            const isOpen = openMenuId === group.id;

            return (
              <div key={group.id} className="relative">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="menu"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleClickMenuTrigger(group.id)}
                  className={`inline-flex items-center gap-2 border-b-2 px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF751F] ${
                    isActive || isOpen
                      ? 'border-[#FF751F] bg-[#FFF7ED]/70 text-[#0F172A]'
                      : 'border-transparent text-[#334155] hover:bg-[#FFF7ED]/40 hover:text-[#0F172A]'
                  }`}
                >
                  <GroupIcon className="h-4 w-4 shrink-0 text-[#FF751F]" aria-hidden="true" />
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`h-3 w-3 text-[#FF751F]/80 transition-transform duration-150 ${
                      isOpen ? 'rotate-180 text-[#FF751F]' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isOpen ? (
                  <div
                    role="menu"
                    aria-label={group.label}
                    className="absolute left-0 top-full z-50 mt-0.5 w-60 rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg ring-1 ring-black/5"
                  >
                    <div className="space-y-0.5">
                      {group.items.map((sub, idx) => {
                        const SubIcon = sub.Icon;
                        return (
                          <button
                            key={idx}
                            type="button"
                            role="menuitem"
                            onClick={() => runAction(sub.action)}
                            className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#334155] transition-colors hover:bg-[#FFF7ED] hover:text-[#C2410C] focus-visible:bg-[#FFF7ED] focus-visible:outline-none"
                          >
                            <SubIcon
                              className="h-3.5 w-3.5 shrink-0 text-[#64748B] group-hover:text-[#FF751F]"
                              aria-hidden="true"
                            />
                            <span className="truncate">{sub.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {group.recentContracts && group.recentContracts.length > 0 ? (
                      <div className="mt-1.5 border-t border-[#F1F5F9] pt-1.5">
                        <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                          Mở nhanh gần đây
                        </p>
                        {group.recentContracts.map((item) => (
                          <button
                            key={item.analysis_id}
                            type="button"
                            role="menuitem"
                            onClick={() => runAction(() => onOpenContract(item.analysis_id))}
                            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                          >
                            <span className="inline-flex items-center gap-1.5 min-w-0">
                              <FileText className="h-3 w-3 shrink-0 text-[#FF751F]" aria-hidden="true" />
                              <span className="truncate">{item.filename}</span>
                            </span>
                            <span className="shrink-0 font-mono text-[10px] font-bold text-[#64748B] tabular-nums">
                              {item.overall_score}đ
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </nav>
      ) : null}
    </header>
  );
}
