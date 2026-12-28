import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Compass,
  CornerDownRight,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  GripVertical,
  Home,
  Link2,
  Loader2,
  Lock,
  MessageSquareHeart,
  Newspaper,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useConfirmDialog } from '../ui/ConfirmDialog';
import { fetchMenu, updateNavigationMenu, resetNavigationMenu } from '../../../api';

const BUILTIN_ROUTES = [
  { id: 'home', title: 'หน้าแรก', path: 'home', type: 'route', icon: 'Home' },
  { id: 'about', title: 'เกี่ยวกับโรงเรียน', path: 'about', type: 'route', icon: 'Building2' },
  { id: 'eservice', title: 'ระบบ E-Service', path: 'eservice', type: 'route', icon: 'Sparkles' },
  { id: 'news', title: 'ข่าวและประกาศ', path: 'news', type: 'route', icon: 'Newspaper' },
  { id: 'contact', title: 'ติดต่อเรา', path: 'contact', type: 'route', icon: 'Phone' },
  { id: 'history', title: 'ประวัติและวิสัยทัศน์', path: 'history', type: 'route', icon: 'Compass' },
];

const ICON_OPTIONS = [
  { value: '', label: 'อัตโนมัติ' },
  { value: 'Home', label: 'หน้าแรก' },
  { value: 'Building2', label: 'อาคาร' },
  { value: 'Sparkles', label: 'บริการ' },
  { value: 'Newspaper', label: 'ข่าวสาร' },
  { value: 'Phone', label: 'ติดต่อ' },
  { value: 'FileText', label: 'เอกสาร' },
  { value: 'GraduationCap', label: 'การศึกษา' },
  { value: 'Users', label: 'บุคลากร' },
  { value: 'Compass', label: 'เข็มทิศ' },
  { value: 'Link2', label: 'ลิงก์' },
];

const ICON_MAP = {
  Home,
  Building2,
  Sparkles,
  Newspaper,
  Phone,
  FileText,
  GraduationCap,
  Users,
  Compass,
  Link2,
};

function getMenuIcon(item) {
  if (item?.icon && ICON_MAP[item.icon]) return ICON_MAP[item.icon];
  const text = `${item?.title || ''} ${item?.path || ''} ${item?.id || ''}`.toLowerCase();
  if (text.includes('home') || text.includes('หน้าแรก')) return Home;
  if (text.includes('news') || text.includes('ข่าว')) return Newspaper;
  if (text.includes('eservice') || text.includes('service') || text.includes('บริการ')) return Sparkles;
  if (text.includes('about') || text.includes('เกี่ยวกับ')) return Building2;
  if (text.includes('contact') || text.includes('ติดต่อ')) return Phone;
  if (text.includes('history') || text.includes('ประวัติ')) return Compass;
  return FileText;
}

function getTypeLabel(item) {
  if (item?.type === 'route') return 'หน้าหลักระบบ';
  if (item?.type === 'page') return 'หน้าเพจ';
  if (item?.type === 'external' || /^https?:\/\//i.test(item?.path || '')) return 'ลิงก์ภายนอก';
  return 'ลิงก์กำหนดเอง';
}

function cloneItems(list) {
  return (Array.isArray(list) ? list : []).map((item) => ({
    ...item,
    children: Array.isArray(item.children) ? item.children.map((c) => ({ ...c })) : [],
  }));
}

function normalizeOrders(list) {
  return list.map((item, idx) => ({
    ...item,
    order: (idx + 1) * 10,
    children: Array.isArray(item.children)
      ? item.children.map((c, cIdx) => ({ ...c, order: cIdx + 1 }))
      : [],
  }));
}

function genId(prefix = 'menu') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function MenuManagerTab({ token, pages = [], onMenuUpdated }) {
  const { confirm, confirmDialog } = useConfirmDialog();
  const [items, setItems] = useState([]);
  const [initialJson, setInitialJson] = useState('[]');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error'|'info', text: string }

  // Expanded inline edit key: `top-${id}` or `child-${parentId}-${childId}`
  const [editingKey, setEditingKey] = useState(null);

  // Drag & drop state
  // dragState: { level: 'top'|'child', parentIdx?: number, idx: number }
  const [dragState, setDragState] = useState(null);
  // dropTarget: { kind: 'top-reorder'|'nest-into'|'child-reorder'|'promote-top', parentIdx?: number, idx?: number }
  const [dropTarget, setDropTarget] = useState(null);

  // Add item modal/panel state
  const [showAddForm, setShowAddForm] = useState(false);
  const [addSource, setAddSource] = useState('page'); // 'page' | 'route' | 'custom'
  const [selectedSlug, setSelectedSlug] = useState('');
  const [selectedRoute, setSelectedRoute] = useState('home');
  const [customTitle, setCustomTitle] = useState('');
  const [customPath, setCustomPath] = useState('');
  const [addParentId, setAddParentId] = useState('');
  const [addIcon, setAddIcon] = useState('');

  const publishedPages = useMemo(
    () => (Array.isArray(pages) ? pages.filter((p) => p && p.status === 'published') : []),
    [pages]
  );

  const loadMenu = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const data = await fetchMenu();
      const cloned = cloneItems(data);
      setItems(cloned);
      setInitialJson(JSON.stringify(cloned));
      setEditingKey(null);
    } catch (err) {
      setFeedback({ type: 'error', text: `โหลดเมนูไม่สำเร็จ: ${err.message}` });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMenu();
  }, []);

  const isDirty = useMemo(() => JSON.stringify(items) !== initialJson, [items, initialJson]);
  const visibleTopCount = useMemo(
    () => items.filter((item) => item.show_in_menu !== false).length,
    [items]
  );
  const bottomNavItems = useMemo(
    () => items.filter((item) => item.show_in_bottom_nav === true),
    [items]
  );

  const updateItem = (idx, patch) => {
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const updateChild = (parentIdx, childIdx, patch) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== parentIdx) return item;
        const nextChildren = (item.children || []).map((c, j) =>
          j === childIdx ? { ...c, ...patch } : c
        );
        return { ...item, children: nextChildren };
      })
    );
  };

  const toggleBottomNav = (idx) => {
    const item = items[idx];
    if (!item) return;
    if (!item.show_in_bottom_nav && bottomNavItems.length >= 4) {
      setFeedback({
        type: 'info',
        text: 'แถบล่างมือถือปักหมุดได้สูงสุด 4 เมนู (กดเอาเมนูเดิมออกก่อนเพื่อเลือกเมนูนี้)',
      });
      return;
    }
    setFeedback(null);
    updateItem(idx, { show_in_bottom_nav: !item.show_in_bottom_nav });
  };

  const reorderTop = (fromIdx, toIdx) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return normalizeOrders(next);
    });
  };

  const reorderChild = (parentIdx, fromIdx, toIdx) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== parentIdx) return item;
        const list = [...(item.children || [])];
        if (fromIdx === toIdx || toIdx < 0 || toIdx >= list.length) return item;
        const [moved] = list.splice(fromIdx, 1);
        list.splice(toIdx, 0, moved);
        return { ...item, children: list.map((c, j) => ({ ...c, order: j + 1 })) };
      })
    );
  };

  const moveChildToParent = (fromParentIdx, childIdx, targetParentId) => {
    setItems((prev) => {
      const next = cloneItems(prev);
      const child = next[fromParentIdx]?.children?.[childIdx];
      if (!child) return prev;
      next[fromParentIdx].children.splice(childIdx, 1);
      if (!targetParentId) {
        next.push(child);
      } else {
        const dest = next.find((it) => it.id === targetParentId);
        if (dest) {
          dest.children = [...(dest.children || []), child];
        } else {
          next.push(child);
        }
      }
      return normalizeOrders(next);
    });
    setEditingKey(null);
  };

  const moveTopToParent = (fromIdx, targetParentId) => {
    if (!targetParentId) return;
    setItems((prev) => {
      const next = cloneItems(prev);
      const item = next[fromIdx];
      if (!item || item.id === targetParentId) return prev;
      if (item.children && item.children.length > 0) return prev;
      next.splice(fromIdx, 1);
      const dest = next.find((it) => it.id === targetParentId);
      if (!dest) return prev;
      dest.children = [...(dest.children || []), { ...item, show_in_bottom_nav: false }];
      return normalizeOrders(next);
    });
    setEditingKey(null);
  };

  const removeItem = async (idx) => {
    const item = items[idx];
    if (!item) return;
    if (item.children && item.children.length > 0) {
      const ok = await confirm({
        title: `ลบเมนู "${item.title}"?`,
        message: `เมนูนี้มีเมนูย่อยอยู่ ${item.children.length} รายการ หากลบจะลบเมนูย่อยทั้งหมดไปด้วย`,
        confirmLabel: 'ลบเมนู',
        cancelLabel: 'ยกเลิก',
        tone: 'danger',
      });
      if (!ok) return;
    }
    setItems((prev) => normalizeOrders(prev.filter((_, i) => i !== idx)));
    setEditingKey(null);
  };

  const removeChild = (parentIdx, childIdx) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== parentIdx) return item;
        return {
          ...item,
          children: (item.children || []).filter((_, j) => j !== childIdx),
        };
      })
    );
    setEditingKey(null);
  };

  // Cross-level drag & drop helpers
  const moveDraggedToChildOf = (targetParentIdx, insertAtIdx = null) => {
    if (!dragState) return;
    setItems((prev) => {
      const next = cloneItems(prev);
      const targetParent = next[targetParentIdx];
      if (!targetParent) return prev;

      if (dragState.level === 'top') {
        if (dragState.idx === targetParentIdx) return prev;
        const moving = next[dragState.idx];
        if (!moving) return prev;
        if (moving.children && moving.children.length > 0) return prev;
        next.splice(dragState.idx, 1);
        const adjustedParentIdx = dragState.idx < targetParentIdx ? targetParentIdx - 1 : targetParentIdx;
        const dest = next[adjustedParentIdx];
        if (!dest) return prev;
        const childCopy = { ...moving, show_in_bottom_nav: false };
        const destChildren = [...(dest.children || [])];
        if (insertAtIdx === null || insertAtIdx >= destChildren.length) {
          destChildren.push(childCopy);
        } else {
          destChildren.splice(insertAtIdx, 0, childCopy);
        }
        dest.children = destChildren;
      } else {
        const srcParent = next[dragState.parentIdx];
        if (!srcParent?.children?.[dragState.idx]) return prev;
        const [moving] = srcParent.children.splice(dragState.idx, 1);
        const destChildren = [...(next[targetParentIdx].children || [])];
        if (dragState.parentIdx === targetParentIdx) {
          if (insertAtIdx === null) {
            destChildren.push(moving);
          } else {
            const toIdx = dragState.idx < insertAtIdx ? Math.max(0, insertAtIdx - 1) : insertAtIdx;
            destChildren.splice(toIdx, 0, moving);
          }
        } else if (insertAtIdx === null || insertAtIdx >= destChildren.length) {
          destChildren.push(moving);
        } else {
          destChildren.splice(insertAtIdx, 0, moving);
        }
        next[targetParentIdx].children = destChildren;
      }
      return normalizeOrders(next);
    });
    setEditingKey(null);
  };

  const promoteDraggedChildToTop = (insertAtIdx = null) => {
    if (!dragState || dragState.level !== 'child') return;
    setItems((prev) => {
      const next = cloneItems(prev);
      const srcParent = next[dragState.parentIdx];
      if (!srcParent?.children?.[dragState.idx]) return prev;
      const [moving] = srcParent.children.splice(dragState.idx, 1);
      if (insertAtIdx === null || insertAtIdx >= next.length) {
        next.push(moving);
      } else {
        next.splice(insertAtIdx, 0, moving);
      }
      return normalizeOrders(next);
    });
    setEditingKey(null);
  };

  // Drag handlers
  const handleTopDragStart = (e, idx) => {
    setDragState({ level: 'top', idx });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', `top:${idx}`);
  };

  const handleTopDragOver = (e, idx) => {
    if (!dragState) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragState.level === 'top') {
      if (dropTarget?.kind !== 'top-reorder' || dropTarget.idx !== idx) {
        setDropTarget({ kind: 'top-reorder', idx });
      }
    } else if (dropTarget?.kind !== 'promote-top' || dropTarget.idx !== idx) {
      setDropTarget({ kind: 'promote-top', idx });
    }
  };

  const handleTopDrop = (e, toIdx) => {
    e.preventDefault();
    if (!dragState) return;
    if (dragState.level === 'top' && dragState.idx !== toIdx) {
      reorderTop(dragState.idx, toIdx);
    } else if (dragState.level === 'child') {
      promoteDraggedChildToTop(toIdx);
    }
    setDragState(null);
    setDropTarget(null);
  };

  const handleNestZoneDragOver = (e, parentIdx) => {
    if (!dragState) return;
    if (dragState.level === 'top') {
      if (dragState.idx === parentIdx) return;
      const moving = items[dragState.idx];
      if (moving?.children && moving.children.length > 0) return;
    }
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    if (dropTarget?.kind !== 'nest-into' || dropTarget.parentIdx !== parentIdx) {
      setDropTarget({ kind: 'nest-into', parentIdx });
    }
  };

  const handleNestZoneDrop = (e, parentIdx) => {
    e.preventDefault();
    e.stopPropagation();
    moveDraggedToChildOf(parentIdx, null);
    setDragState(null);
    setDropTarget(null);
  };

  const handleChildDragStart = (e, parentIdx, idx) => {
    e.stopPropagation();
    setDragState({ level: 'child', parentIdx, idx });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', `child:${parentIdx}:${idx}`);
  };

  const handleChildDragOver = (e, parentIdx, idx) => {
    if (!dragState) return;
    if (dragState.level === 'top') {
      if (dragState.idx === parentIdx) return;
      const moving = items[dragState.idx];
      if (moving?.children && moving.children.length > 0) return;
    }
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    if (
      dropTarget?.kind !== 'child-reorder' ||
      dropTarget.parentIdx !== parentIdx ||
      dropTarget.idx !== idx
    ) {
      setDropTarget({ kind: 'child-reorder', parentIdx, idx });
    }
  };

  const handleChildDrop = (e, parentIdx, toIdx) => {
    e.preventDefault();
    e.stopPropagation();
    moveDraggedToChildOf(parentIdx, toIdx);
    setDragState(null);
    setDropTarget(null);
  };

  const clearDrag = () => {
    setDragState(null);
    setDropTarget(null);
  };

  const handleAddItem = (e) => {
    e.preventDefault();
    let newItem = null;

    if (addSource === 'page') {
      const page = publishedPages.find((p) => p.slug === selectedSlug);
      if (!page) {
        setFeedback({ type: 'error', text: 'กรุณาเลือกหน้าเพจที่ต้องการเพิ่ม' });
        return;
      }
      newItem = {
        id: `page-${page.slug}-${Date.now().toString(36).slice(-3)}`,
        title: customTitle.trim() || page.menu_title || page.title,
        path: `/page/${page.slug}`,
        type: 'page',
        order: 99,
        show_in_menu: true,
        show_in_bottom_nav: false,
        icon: addIcon || page.menu_icon || 'FileText',
        children: [],
      };
    } else if (addSource === 'route') {
      const route = BUILTIN_ROUTES.find((r) => r.id === selectedRoute);
      if (!route) return;
      newItem = {
        id: `${route.id}-${Date.now().toString(36).slice(-3)}`,
        title: customTitle.trim() || route.title,
        path: route.path,
        type: 'route',
        order: 99,
        show_in_menu: true,
        show_in_bottom_nav: false,
        icon: addIcon || route.icon,
        children: [],
      };
    } else {
      const title = customTitle.trim();
      const path = customPath.trim();
      if (!title || !path) {
        setFeedback({ type: 'error', text: 'กรุณากรอกชื่อเมนูและลิงก์ให้ครบถ้วน' });
        return;
      }
      const isExternal = /^https?:\/\//i.test(path);
      newItem = {
        id: genId('custom'),
        title,
        path,
        type: isExternal ? 'external' : 'custom',
        order: 99,
        show_in_menu: true,
        show_in_bottom_nav: false,
        icon: addIcon || 'Link2',
        children: [],
      };
    }

    if (addParentId) {
      setItems((prev) =>
        normalizeOrders(
          prev.map((item) => {
            if (item.id !== addParentId) return item;
            return { ...item, children: [...(item.children || []), newItem] };
          })
        )
      );
    } else {
      setItems((prev) => normalizeOrders([...prev, newItem]));
    }

    setCustomTitle('');
    setCustomPath('');
    setSelectedSlug('');
    setAddIcon('');
    setAddParentId('');
    setShowAddForm(false);
    setFeedback({ type: 'success', text: `เพิ่มเมนู "${newItem.title}" แล้ว — อย่าลืมกดบันทึก` });
  };

  const handleSave = async () => {
    if (visibleTopCount === 0) {
      setFeedback({
        type: 'error',
        text: 'กรุณาเปิดแสดงเมนูหลักอย่างน้อย 1 รายการก่อนบันทึก',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const payload = normalizeOrders(items);
      await updateNavigationMenu(payload, token);
      setItems(payload);
      setInitialJson(JSON.stringify(payload));
      setEditingKey(null);
      setFeedback({ type: 'success', text: 'บันทึกเมนูเว็บไซต์เรียบร้อยแล้ว' });
      onMenuUpdated?.();
    } catch (err) {
      setFeedback({ type: 'error', text: `บันทึกเมนูไม่สำเร็จ: ${err.message}` });
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    try {
      setItems(JSON.parse(initialJson));
      setEditingKey(null);
      setFeedback(null);
    } catch {
      loadMenu();
    }
  };

  const handleReset = async () => {
    const ok = await confirm({
      title: 'รีเซ็ตเมนูเป็นค่าเริ่มต้น?',
      message:
        'ระบบจะล้างการจัดเมนูที่ปรับแต่งไว้ และกลับไปแสดงเมนูหลักพร้อมหน้าเพจที่เผยแพร่โดยอัตโนมัติ',
      confirmLabel: 'รีเซ็ตเมนู',
      cancelLabel: 'ยกเลิก',
      tone: 'danger',
    });
    if (!ok) return;

    setResetting(true);
    setFeedback(null);
    try {
      await resetNavigationMenu(token);
      await loadMenu();
      setFeedback({ type: 'success', text: 'รีเซ็ตเมนูกลับเป็นค่าเริ่มต้นเรียบร้อยแล้ว' });
      onMenuUpdated?.();
    } catch (err) {
      setFeedback({ type: 'error', text: `รีเซ็ตเมนูไม่สำเร็จ: ${err.message}` });
    } finally {
      setResetting(false);
    }
  };

  const previewSlots = bottomNavItems.slice(0, 4);

  return (
    <div className="space-y-4">
      {confirmDialog}

      {/* Header Action Card */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-neutral-600 leading-relaxed">
            ลากวางเพื่อเรียงลำดับเมนู กดปุ่มรูปตาเพื่อซ่อน/แสดง และกดปุ่มรูปมือถือเพื่อเลือกเมนูแถบล่าง (สูงสุด 4 รายการ)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition cursor-pointer shadow-xs"
          >
            {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showAddForm ? 'ปิดฟอร์มเพิ่ม' : 'เพิ่มเมนู'}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={resetting || loading}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-neutral-50 border border-neutral-200 text-neutral-700 text-sm font-medium inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            {resetting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RotateCcw className="w-4 h-4" />
            )}
            <span>รีเซ็ตค่าเริ่มต้น</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-medium border flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : feedback.type === 'info'
              ? 'bg-sky-50 border-sky-200 text-sky-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
            aria-label="ปิดข้อความ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Add Menu Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddItem}
          className="bg-white rounded-2xl border-2 border-emerald-200 p-4 sm:p-5 space-y-4 shadow-xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'page', label: 'จากหน้าเพจ', icon: FileText },
              { id: 'route', label: 'หน้าหลักระบบ', icon: Home },
              { id: 'custom', label: 'ลิงก์กำหนดเอง', icon: Link2 },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = addSource === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAddSource(opt.id)}
                  className={`px-3.5 py-2 rounded-xl text-sm font-medium inline-flex items-center gap-1.5 border transition cursor-pointer ${
                    active
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                      : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {addSource === 'page' && (
              <div>
                <label htmlFor="menu-add-page" className="block text-sm font-medium text-neutral-700 mb-1">
                  เลือกหน้าเพจที่เผยแพร่แล้ว
                </label>
                <select
                  id="menu-add-page"
                  value={selectedSlug}
                  onChange={(e) => setSelectedSlug(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm bg-white"
                >
                  <option value="">-- เลือกหน้าเพจ --</option>
                  {publishedPages.map((p) => (
                    <option key={p.id || p.slug} value={p.slug}>
                      {p.title} (/page/{p.slug})
                    </option>
                  ))}
                </select>
                {publishedPages.length === 0 && (
                  <p className="text-xs text-amber-600 mt-1">
                    ยังไม่มีหน้าเพจที่เผยแพร่ กรุณาสร้างหน้าเพจก่อนหรือเลือกรูปแบบอื่น
                  </p>
                )}
              </div>
            )}

            {addSource === 'route' && (
              <div>
                <label htmlFor="menu-add-route" className="block text-sm font-medium text-neutral-700 mb-1">
                  เลือกหน้าของระบบ
                </label>
                <select
                  id="menu-add-route"
                  value={selectedRoute}
                  onChange={(e) => setSelectedRoute(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm bg-white"
                >
                  {BUILTIN_ROUTES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.path})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {addSource === 'custom' && (
              <div>
                <label htmlFor="menu-add-path" className="block text-sm font-medium text-neutral-700 mb-1">
                  ลิงก์ปลายทาง
                </label>
                <input
                  id="menu-add-path"
                  type="text"
                  value={customPath}
                  onChange={(e) => setCustomPath(e.target.value)}
                  placeholder="เช่น https://example.com หรือ /page/about"
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
                />
              </div>
            )}

            <div>
              <label htmlFor="menu-add-title" className="block text-sm font-medium text-neutral-700 mb-1">
                ชื่อที่แสดงในเมนู {addSource !== 'custom' && '(เว้นว่างได้)'}
              </label>
              <input
                id="menu-add-title"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="เช่น เกี่ยวกับเรา"
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="menu-add-parent" className="block text-sm font-medium text-neutral-700 mb-1">
                ตำแหน่งเมนู
              </label>
              <select
                id="menu-add-parent"
                value={addParentId}
                onChange={(e) => setAddParentId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm bg-white"
              >
                <option value="">เป็นเมนูหลัก (ระดับบนสุด)</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    เมนูย่อยใต้: {item.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="menu-add-icon" className="block text-sm font-medium text-neutral-700 mb-1">
                ไอคอน (สำหรับมือถือ)
              </label>
              <select
                id="menu-add-icon"
                value={addIcon}
                onChange={(e) => setAddIcon(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm bg-white"
              >
                {ICON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-700 text-sm font-medium hover:bg-neutral-50 cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มลงรายการ</span>
            </button>
          </div>
        </form>
      )}

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Drag & Drop Menu List */}
        <div className="lg:col-span-8 space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-sm font-semibold text-neutral-800">
              รายการเมนู ({items.length})
            </span>
            <span className="text-xs text-neutral-500">
              แสดงบนเว็บ {visibleTopCount} รายการ
            </span>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-neutral-200/80 p-10 text-center text-sm text-neutral-500 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>กำลังโหลดรายการเมนู...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-neutral-300 p-10 text-center text-sm text-neutral-500">
              ยังไม่มีรายการเมนู กดปุ่ม &ldquo;เพิ่มเมนู&rdquo; หรือ &ldquo;รีเซ็ตค่าเริ่มต้น&rdquo;
            </div>
          ) : (
            <div className="space-y-2.5">
              {items.map((item, idx) => {
                const Icon = getMenuIcon(item);
                const hidden = item.show_in_menu === false;
                const rowKey = `top-${item.id || idx}`;
                const isEditing = editingKey === rowKey;
                const isDragging = dragState?.level === 'top' && dragState.idx === idx;
                const isDropOver =
                  (dropTarget?.kind === 'top-reorder' &&
                    dropTarget.idx === idx &&
                    dragState?.idx !== idx) ||
                  (dropTarget?.kind === 'promote-top' && dropTarget.idx === idx);
                const canAcceptNest =
                  dragState &&
                  (dragState.level === 'child'
                    ? dragState.parentIdx !== idx
                    : dragState.idx !== idx &&
                      !(items[dragState.idx]?.children?.length > 0));
                const isNestOver =
                  dropTarget?.kind === 'nest-into' && dropTarget.parentIdx === idx;

                return (
                  <div
                    key={item.id || idx}
                    draggable={!isEditing}
                    onDragStart={(e) => handleTopDragStart(e, idx)}
                    onDragOver={(e) => handleTopDragOver(e, idx)}
                    onDrop={(e) => handleTopDrop(e, idx)}
                    onDragEnd={clearDrag}
                    className={`rounded-2xl border bg-white transition ${
                      isDragging ? 'opacity-40 scale-[0.99]' : ''
                    } ${
                      isDropOver
                        ? 'border-emerald-500 ring-2 ring-emerald-200'
                        : hidden
                        ? 'border-neutral-200 bg-neutral-50/70'
                        : 'border-neutral-200/90 hover:border-neutral-300'
                    }`}
                  >
                    {/* Main Row */}
                    <div className="p-3 sm:p-3.5 flex items-center gap-2.5">
                      <button
                        type="button"
                        className="p-1 text-neutral-400 hover:text-neutral-700 cursor-grab active:cursor-grabbing shrink-0"
                        title="ลากเพื่อสลับลำดับ"
                        aria-label="ลากเพื่อสลับลำดับ"
                      >
                        <GripVertical className="w-4 h-4" />
                      </button>

                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          hidden
                            ? 'bg-neutral-200/70 text-neutral-400'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      <div
                        className="flex-1 min-w-0 cursor-pointer"
                        onClick={() => setEditingKey(isEditing ? null : rowKey)}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`text-sm font-semibold truncate ${
                              hidden ? 'text-neutral-400 line-through' : 'text-neutral-900'
                            }`}
                          >
                            {item.title || '(ไม่มีชื่อ)'}
                          </span>
                          {item.show_in_bottom_nav && (
                            <span className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-semibold shrink-0">
                              <Smartphone className="w-3 h-3" />
                              แถบล่าง
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-neutral-400 truncate">
                          {getTypeLabel(item)} • {item.path}
                        </p>
                      </div>

                      {/* Quick Action Buttons */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            updateItem(idx, { show_in_menu: item.show_in_menu === false })
                          }
                          title={hidden ? 'แสดงบนเว็บ' : 'ซ่อนจากเว็บ'}
                          className={`p-2 rounded-xl border transition cursor-pointer ${
                            hidden
                              ? 'bg-neutral-100 border-neutral-300 text-neutral-500'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleBottomNav(idx)}
                          title={
                            item.show_in_bottom_nav
                              ? 'นำออกจากแถบล่างมือถือ'
                              : 'ปักหมุดไว้ที่แถบล่างมือถือ (สูงสุด 4)'
                          }
                          className={`p-2 rounded-xl border transition cursor-pointer ${
                            item.show_in_bottom_nav
                              ? 'bg-sky-50 border-sky-300 text-sky-700 hover:bg-sky-100'
                              : 'bg-white border-neutral-200 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-50'
                          }`}
                        >
                          <Smartphone className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingKey(isEditing ? null : rowKey)}
                          title="แก้ไขชื่อ / ลิงก์ / ย้ายตำแหน่ง"
                          className={`p-2 rounded-xl border transition cursor-pointer ${
                            isEditing
                              ? 'bg-neutral-900 border-neutral-900 text-white'
                              : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                          }`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          title="ลบเมนู"
                          className="p-2 rounded-xl border border-neutral-200 text-red-500 hover:bg-red-50 hover:border-red-200 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Expanded Inline Editor */}
                    {isEditing && (
                      <div className="px-4 pb-4 pt-3 border-t border-neutral-100 bg-neutral-50/70 rounded-b-2xl space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-neutral-600 mb-1">
                              ชื่อที่แสดง
                            </label>
                            <input
                              type="text"
                              value={item.title || ''}
                              onChange={(e) => updateItem(idx, { title: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-neutral-600 mb-1">
                              ลิงก์ปลายทาง
                            </label>
                            <input
                              type="text"
                              value={item.path || ''}
                              onChange={(e) => updateItem(idx, { path: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-neutral-600 mb-1">
                              ไอคอน
                            </label>
                            <select
                              value={item.icon || ''}
                              onChange={(e) => updateItem(idx, { icon: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm bg-white"
                            >
                              {ICON_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          {(!item.children || item.children.length === 0) && items.length > 1 && (
                            <div>
                              <label className="block text-xs font-medium text-neutral-600 mb-1">
                                ย้ายไปเป็นเมนูย่อยใต้
                              </label>
                              <select
                                value=""
                                onChange={(e) => {
                                  if (e.target.value) moveTopToParent(idx, e.target.value);
                                }}
                                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm bg-white"
                              >
                                <option value="">คงเป็นเมนูหลัก</option>
                                {items
                                  .filter((other) => other.id !== item.id)
                                  .map((other) => (
                                    <option key={other.id} value={other.id}>
                                      ย้ายไปใต้: {other.title}
                                    </option>
                                  ))}
                              </select>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => reorderTop(idx, idx - 1)}
                              disabled={idx === 0}
                              className="px-2.5 py-1 rounded-lg border border-neutral-200 bg-white text-xs text-neutral-600 inline-flex items-center gap-1 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" /> ขึ้น
                            </button>
                            <button
                              type="button"
                              onClick={() => reorderTop(idx, idx + 1)}
                              disabled={idx === items.length - 1}
                              className="px-2.5 py-1 rounded-lg border border-neutral-200 bg-white text-xs text-neutral-600 inline-flex items-center gap-1 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" /> ลง
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setEditingKey(null)}
                            className="px-3.5 py-1.5 rounded-lg bg-neutral-900 text-white text-xs font-semibold cursor-pointer"
                          >
                            เสร็จสิ้น
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Nested Children */}
                    {(Array.isArray(item.children) && item.children.length > 0) || canAcceptNest ? (
                      <div className="pl-6 sm:pl-11 pr-3 sm:pr-3.5 pb-3 space-y-1.5">
                        {Array.isArray(item.children) && item.children.map((child, cIdx) => {
                          const childHidden = child.show_in_menu === false;
                          const childKey = `child-${item.id || idx}-${child.id || cIdx}`;
                          const childEditing = editingKey === childKey;
                          const childDragging =
                            dragState?.level === 'child' &&
                            dragState.parentIdx === idx &&
                            dragState.idx === cIdx;
                          const childDropOver =
                            dropTarget?.kind === 'child-reorder' &&
                            dropTarget.parentIdx === idx &&
                            dropTarget.idx === cIdx &&
                            !(dragState?.level === 'child' &&
                              dragState.parentIdx === idx &&
                              dragState.idx === cIdx);

                          return (
                            <div
                              key={child.id || cIdx}
                              draggable={!childEditing}
                              onDragStart={(e) => handleChildDragStart(e, idx, cIdx)}
                              onDragOver={(e) => handleChildDragOver(e, idx, cIdx)}
                              onDrop={(e) => handleChildDrop(e, idx, cIdx)}
                              onDragEnd={clearDrag}
                              className={`rounded-xl border transition ${
                                childDragging ? 'opacity-40' : ''
                              } ${
                                childDropOver
                                  ? 'border-emerald-500 ring-2 ring-emerald-200 bg-emerald-50/40'
                                  : childHidden
                                  ? 'border-neutral-200 bg-neutral-100/70'
                                  : 'border-neutral-200/80 bg-neutral-50/80'
                              }`}
                            >
                              <div className="px-2.5 py-2 flex items-center gap-2">
                                <GripVertical className="w-3.5 h-3.5 text-neutral-400 cursor-grab shrink-0" />
                                <CornerDownRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                                <div
                                  className="flex-1 min-w-0 cursor-pointer"
                                  onClick={() => setEditingKey(childEditing ? null : childKey)}
                                >
                                  <div
                                    className={`text-sm font-medium truncate ${
                                      childHidden
                                        ? 'text-neutral-400 line-through'
                                        : 'text-neutral-800'
                                    }`}
                                  >
                                    {child.title || '(ไม่มีชื่อ)'}
                                  </div>
                                  <div className="text-[11px] text-neutral-400 truncate">
                                    {child.path}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateChild(idx, cIdx, {
                                        show_in_menu: child.show_in_menu === false,
                                      })
                                    }
                                    title={childHidden ? 'แสดง' : 'ซ่อน'}
                                    className={`p-1.5 rounded-lg border cursor-pointer ${
                                      childHidden
                                        ? 'bg-neutral-100 border-neutral-300 text-neutral-500'
                                        : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                    }`}
                                  >
                                    {childHidden ? (
                                      <EyeOff className="w-3.5 h-3.5" />
                                    ) : (
                                      <Eye className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingKey(childEditing ? null : childKey)}
                                    title="แก้ไขเมนูย่อย"
                                    className={`p-1.5 rounded-lg border cursor-pointer ${
                                      childEditing
                                        ? 'bg-neutral-900 border-neutral-900 text-white'
                                        : 'bg-white border-neutral-200 text-neutral-600'
                                    }`}
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeChild(idx, cIdx)}
                                    title="ลบเมนูย่อย"
                                    className="p-1.5 rounded-lg border border-neutral-200 bg-white text-red-500 hover:bg-red-50 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {childEditing && (
                                <div className="px-3 pb-3 pt-2 border-t border-neutral-200/70 space-y-2.5 bg-white rounded-b-xl">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    <div>
                                      <label className="block text-xs font-medium text-neutral-600 mb-1">
                                        ชื่อเมนูย่อย
                                      </label>
                                      <input
                                        type="text"
                                        value={child.title || ''}
                                        onChange={(e) =>
                                          updateChild(idx, cIdx, { title: e.target.value })
                                        }
                                        className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-300 text-sm"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-xs font-medium text-neutral-600 mb-1">
                                        ลิงก์ปลายทาง
                                      </label>
                                      <input
                                        type="text"
                                        value={child.path || ''}
                                        onChange={(e) =>
                                          updateChild(idx, cIdx, { path: e.target.value })
                                        }
                                        className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-300 text-sm"
                                      />
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <select
                                      value={item.id}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        if (val !== item.id) {
                                          moveChildToParent(idx, cIdx, val === '__top__' ? '' : val);
                                        }
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg border border-neutral-300 text-xs bg-white"
                                    >
                                      <option value="__top__">ย้ายขึ้นเป็นเมนูหลัก</option>
                                      {items.map((p) => (
                                        <option key={p.id} value={p.id}>
                                          อยู่ใต้: {p.title}
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => setEditingKey(null)}
                                      className="px-3 py-1 rounded-lg bg-neutral-900 text-white text-xs font-semibold cursor-pointer"
                                    >
                                      เสร็จสิ้น
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {canAcceptNest && (
                          <div
                            onDragOver={(e) => handleNestZoneDragOver(e, idx)}
                            onDrop={(e) => handleNestZoneDrop(e, idx)}
                            className={`rounded-xl border-2 border-dashed px-3 py-2 text-xs font-medium text-center transition ${
                              isNestOver
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                                : 'border-neutral-300 bg-neutral-50/70 text-neutral-500'
                            }`}
                          >
                            วางที่นี่เพื่อใส่เป็นเมนูย่อยใต้ &ldquo;{item.title}&rdquo;
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                );
              })}

              {/* Promote Child Back to Top-Level Drop Zone (visible while dragging a sub-menu) */}
              {dragState?.level === 'child' && (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dropTarget?.kind !== 'promote-top' || dropTarget.idx !== items.length) {
                      setDropTarget({ kind: 'promote-top', idx: items.length });
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    promoteDraggedChildToTop(null);
                    clearDrag();
                  }}
                  className={`rounded-2xl border-2 border-dashed px-4 py-3 text-sm font-medium text-center transition ${
                    dropTarget?.kind === 'promote-top' && dropTarget.idx === items.length
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                      : 'border-sky-300 bg-sky-50/60 text-sky-700'
                  }`}
                >
                  วางที่นี่เพื่อยกเมนูย่อยขึ้นเป็นเมนูหลัก
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Live Mobile Bottom Nav Preview */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-3">
          <div className="bg-white rounded-2xl border border-neutral-200/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-sky-600" />
                <h3 className="text-sm font-bold text-neutral-900">แถบเมนูด้านล่าง (มือถือ)</h3>
              </div>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  bottomNavItems.length === 4
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-sky-50 text-sky-700'
                }`}
              >
                {bottomNavItems.length}/4
              </span>
            </div>

            <p className="text-xs text-neutral-500 leading-relaxed">
              ผู้เยี่ยมชมเว็บผ่านมือถือจะเห็นเมนูด้านล่างนี้ (เลือกปักหมุดได้สูงสุด 4 รายการ ส่วนปุ่ม &ldquo;ล็อกอิน/หลังบ้าน&rdquo; แสดงให้อัตโนมัติ)
            </p>

            {/* Phone Bottom Bar Mockup */}
            <div className="rounded-2xl bg-neutral-100 p-2.5 border border-neutral-200/80">
              <div className="bg-white rounded-xl border border-neutral-200/70 shadow-sm grid grid-cols-5 py-2 px-1">
                {[0, 1, 2, 3].map((slotIdx) => {
                  const slot = previewSlots[slotIdx];
                  if (!slot) {
                    return (
                      <div
                        key={`empty-${slotIdx}`}
                        className="flex flex-col items-center justify-center gap-1 text-neutral-300 py-0.5"
                      >
                        <div className="w-6 h-6 rounded-lg border border-dashed border-neutral-300 flex items-center justify-center">
                          <Plus className="w-3 h-3" />
                        </div>
                        <span className="text-[10px]">ว่าง</span>
                      </div>
                    );
                  }
                  const SlotIcon = getMenuIcon(slot);
                  return (
                    <div
                      key={slot.id || slotIdx}
                      className="flex flex-col items-center justify-center gap-1 text-emerald-700 py-0.5 min-w-0"
                    >
                      <SlotIcon className="w-4 h-4" />
                      <span className="text-[10px] font-semibold truncate max-w-full px-0.5">
                        {slot.title}
                      </span>
                    </div>
                  );
                })}
                <div className="flex flex-col items-center justify-center gap-1 text-neutral-500 py-0.5 min-w-0">
                  <Lock className="w-4 h-4" />
                  <span className="text-[10px] truncate max-w-full px-0.5">หลังบ้าน</span>
                </div>
              </div>
            </div>

            {bottomNavItems.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-medium text-neutral-500">รายการที่ปักหมุดอยู่:</p>
                {bottomNavItems.map((it) => {
                  const origIdx = items.findIndex((x) => x.id === it.id);
                  return (
                    <div
                      key={it.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-sky-50/70 border border-sky-200/80 text-xs"
                    >
                      <span className="font-semibold text-sky-900 truncate">{it.title}</span>
                      <button
                        type="button"
                        onClick={() => origIdx >= 0 && toggleBottomNav(origIdx)}
                        className="text-sky-700 hover:text-red-600 cursor-pointer shrink-0"
                        title="นำออกจากแถบล่าง"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Sticky Save Bar when dirty */}
      {isDirty && (
        <div className="sticky bottom-20 lg:bottom-4 z-30 bg-neutral-900 text-white rounded-2xl px-4 py-3 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="text-sm font-medium">มีการเปลี่ยนแปลงเมนูที่ยังไม่ได้บันทึก</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDiscard}
              disabled={saving}
              className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>บันทึกเมนู</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
