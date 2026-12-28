import React from 'react';
import {
  LayoutDashboard,
  FileText,
  Files,
  Menu,
  Globe,
} from 'lucide-react';
import { useAdaptive } from '../../context/AdaptiveContext';

/**
 * AdminBottomNav:
 * Mobile thumb-zone navigation bar for the Admin Dashboard,
 * showing only frequently used admin sections plus quick view-site action.
 */
export default function AdminBottomNav({
  activeTab,
  onSelectTab,
  onViewSite,
}) {
  const { isMobile, isForcedDesktop } = useAdaptive();

  if (!isMobile || isForcedDesktop) return null;

  const items = [
    {
      id: 'overview',
      title: 'ภาพรวม',
      icon: LayoutDashboard,
      active: activeTab === 'overview',
      onClick: () => onSelectTab?.('overview'),
    },
    {
      id: 'posts',
      title: 'ข่าวสาร',
      icon: FileText,
      active: activeTab === 'posts',
      onClick: () => onSelectTab?.('posts'),
    },
    {
      id: 'pages',
      title: 'หน้าเพจ',
      icon: Files,
      active: activeTab === 'pages',
      onClick: () => onSelectTab?.('pages'),
    },
    {
      id: 'menus',
      title: 'เมนู',
      icon: Menu,
      active: activeTab === 'menus',
      onClick: () => onSelectTab?.('menus'),
    },
    {
      id: 'view-site',
      title: 'ดูหน้าเว็บ',
      icon: Globe,
      active: false,
      onClick: () => onViewSite?.(),
    },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-lg border-t border-neutral-200/80 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom,0px)]"
      aria-label="เมนูลัดผู้ดูแลระบบ"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={item.active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl mx-0.5 my-1 transition cursor-pointer ${
                item.active
                  ? 'text-emerald-700 font-bold'
                  : 'text-neutral-500 hover:text-neutral-800 font-medium'
              }`}
            >
              <span
                className={`p-1.5 rounded-xl transition ${
                  item.active ? 'bg-emerald-50 text-emerald-700' : ''
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={item.active ? 2.4 : 1.9} />
              </span>
              <span className="text-[11px] leading-none truncate max-w-full px-0.5">
                {item.title}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
