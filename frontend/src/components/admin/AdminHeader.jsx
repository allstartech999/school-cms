import React, { useEffect, useRef } from 'react';
import {
  ChevronDown,
  Globe,
  KeyRound,
  LogOut,
  Menu,
  RefreshCw,
  User,
  X,
} from 'lucide-react';

export default function AdminHeader({
  stats,
  loading,
  currentUser,
  isAdmin,
  mobileNavOpen,
  setMobileNavOpen,
  profileMenuOpen,
  setProfileMenuOpen,
  onViewSite,
  onRefresh,
  onNavigateAccount,
  onLogout,
}) {
  const profileMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [setProfileMenuOpen]);

  return (
    <header className="bg-neutral-900 text-white border-b border-neutral-800 sticky top-0 z-30 shadow-md">
      <div className="w-full px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            className="lg:hidden p-2 -ml-1 rounded-xl text-neutral-300 hover:text-white hover:bg-neutral-800 transition cursor-pointer shrink-0"
            aria-label={mobileNavOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
            {(stats?.school_short_name || stats?.school_name || 'S').charAt(0)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-bold text-xs sm:text-sm tracking-tight text-white truncate max-w-[140px] sm:max-w-xs md:max-w-none">
                {stats?.school_name || 'ระบบจัดการเว็บไซต์โรงเรียน'}
              </span>
            </div>
            <p className="text-xs sm:text-[11px] text-neutral-400 truncate hidden sm:block">
              ระบบบริหารจัดการเว็บไซต์โรงเรียน
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onViewSite}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer border border-neutral-700"
            title="ดูหน้าเว็บหลัก"
          >
            <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="hidden sm:inline">ดูหน้าเว็บหลัก</span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            title="โหลดข้อมูลล่าสุด"
            aria-label="โหลดข้อมูลล่าสุด"
            className="hidden sm:flex p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:outline-none"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          </button>

          {/* User Profile Dropdown */}
          <div className="relative" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 pl-2 pr-2 sm:pr-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs transition cursor-pointer"
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
            >
              <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                <User className="w-3.5 h-3.5" />
              </span>
              <span className="hidden md:inline font-medium text-neutral-100 max-w-[120px] truncate">
                {currentUser?.name || currentUser?.username || 'ผู้ดูแลระบบ'}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-neutral-400 transition-transform ${profileMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {profileMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 rounded-2xl bg-white text-neutral-800 border border-neutral-200 shadow-xl py-1.5 z-50 overflow-hidden"
              >
                <div className="px-3.5 py-2.5 border-b border-neutral-100">
                  <p className="text-xs font-bold text-neutral-900 truncate">
                    {currentUser?.name || currentUser?.username || 'ผู้ดูแลระบบ'}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    สิทธิ์การใช้งาน: {isAdmin ? 'ผู้ดูแลระบบ' : 'เจ้าหน้าที่แก้ไขเนื้อหา'}
                  </p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={onNavigateAccount}
                  className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-neutral-700 hover:bg-neutral-50 flex items-center gap-2.5 transition cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>เปลี่ยนรหัสผ่านของฉัน</span>
                </button>
                <div className="my-1 border-t border-neutral-100" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>ออกจากระบบ</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
