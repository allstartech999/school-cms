import React from 'react';
import { X } from 'lucide-react';

export default function AdminSidebar({
  navGroups,
  mobileNavOpen,
  onCloseMobileNav,
}) {
  const renderNavContent = () => (
    <nav className="p-3 space-y-5" aria-label="เมนูจัดการเว็บไซต์">
      {navGroups.map((group) => (
        <div key={group.label}>
          <div className="px-2.5 mb-1.5 text-xs font-bold tracking-wide text-neutral-400">
            {group.label}
          </div>
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  aria-current={item.active ? 'page' : undefined}
                  className={`w-full px-3 py-2.5 rounded-xl text-sm font-medium flex items-center justify-between gap-2 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none ${
                    item.active
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${item.active ? 'text-white' : 'text-neutral-500'}`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.dot && (
                    <span
                      className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0"
                      title="มีเวอร์ชันใหม่"
                    />
                  )}
                  {!item.dot && typeof item.badge === 'number' && (
                    <span
                      className={`text-xs font-semibold px-1.5 py-0.5 rounded-md shrink-0 ${
                        item.active
                          ? 'bg-white/20 text-white'
                          : 'bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 bg-white border-r border-neutral-200/80 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={onCloseMobileNav}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full shadow-2xl overflow-y-auto flex flex-col">
            <div className="px-4 h-14 border-b border-neutral-200 flex items-center justify-between shrink-0">
              <span className="text-sm font-bold text-neutral-900">เมนูจัดการเว็บไซต์</span>
              <button
                type="button"
                onClick={onCloseMobileNav}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
                aria-label="ปิดเมนู"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto pb-[calc(env(safe-area-inset-bottom,16px)+16px)]">
              {renderNavContent()}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
