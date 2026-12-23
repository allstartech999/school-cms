import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Undo2,
  Redo2,
  Plus,
  Trash2,
  Copy,
  Download,
  Printer,
  RotateCw,
  RotateCcw,
  BringToFront,
  SendToBack,
  ArrowUp,
  ArrowDown,
  Lock,
  Unlock,
  BookmarkPlus,
  X,
  ChevronRight,
  ChevronLeft,
  AlignLeft,
  AlignCenterHorizontal,
  AlignRight,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  Columns3,
  Rows3,
  FilePlus2,
  LayoutTemplate,
} from 'lucide-react';
import ColorPicker from './ui/ColorPicker';
import { useConfirmDialog } from './ui';
import AdminImagePickerField from './AdminImagePickerField';
import {
  DEFAULT_SVG_TEMPLATE_ITEMS,
  SVG_ITEM_CATEGORIES,
  SVG_ITEM_DEFAULTS,
  SVG_ITEM_TYPES,
  SVG_MAP_BASE,
  alignSvgItems,
  buildLegendGroups,
  createEmptySvgPlan,
  driveImgUrl,
  exportSvgPlanToPng,
  getCompassAngle,
  getFitBox,
  getGroupBox,
  getItemAabb,
  getItemLabelSvg,
  getItemShapeSvg,
  getSvgDefsMarkup,
  getTextAngle,
  printSvgPlanA4,
  rotateItemsAroundCenter,
  snapToGuides,
  toHex,
} from '../../utils/svgMapEngine';

function PaletteIcon({ type, color, img, w, h }) {
  const d = SVG_ITEM_DEFAULTS[type] || SVG_ITEM_DEFAULTS.gable;
  const iw = w || d.w;
  const ih = h || d.h;
  const pad = Math.max(iw, ih) * 0.06;
  const shapeHtml = getItemShapeSvg({
    type,
    w: iw,
    h: ih,
    color: color || d.color,
    img: img || '',
  });
  return (
    <svg
      viewBox={`${-pad} ${-pad} ${iw + pad * 2} ${ih + pad * 2}`}
      preserveAspectRatio="xMidYMid meet"
      className="w-9 h-9 shrink-0"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: shapeHtml }}
    />
  );
}

export default function AdminSvgMapEditor({
  svgPlans,
  activePlanId,
  presets = [],
  onChangePlans,
  onChangeActivePlan,
  onChangePresets,
  onPersistPresets,
  onMarkDirty,
  token,
  mediaList = [],
  onMediaUploaded,
  showNotification,
  defaultHeader = {},
}) {
  const { confirm, confirmDialog } = useConfirmDialog();
  const svgRef = useRef(null);
  const pointersRef = useRef({});
  const dragRef = useRef(null);
  const pinchRef = useRef(null);

  const activePlan = useMemo(
    () => svgPlans.find((p) => p.id === activePlanId) || svgPlans[0],
    [svgPlans, activePlanId]
  );

  const items = activePlan?.items || [];
  const settings = activePlan?.settings || {};

  // Live ref for pointer/keyboard handlers to avoid stale closures
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const [view, setView] = useState(() => getFitBox(items));
  const [selIds, setSelIds] = useState([]);
  const [primaryId, setPrimaryId] = useState(null);
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const historyRef = useRef(history);
  const futureRef = useRef(future);
  const prevFutureRef = useRef(null);
  historyRef.current = history;
  futureRef.current = future;
  const [guidesOn, setGuidesOn] = useState(true);
  const [gridOn, setGridOn] = useState(false);
  const [marqOn, setMarqOn] = useState(false);
  const [rotMode, setRotMode] = useState(false);
  const [mrDeg, setMrDeg] = useState(15);
  const [guideLines, setGuideLines] = useState([]);
  const [marquee, setMarquee] = useState(null);
  const [rotPreview, setRotPreview] = useState(null);
  const [panning, setPanning] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [panelTab, setPanelTab] = useState('add'); // 'add' | 'edit' | 'align' | 'plan'
  const [exporting, setExporting] = useState(false);
  const [exportIncludeDetails, setExportIncludeDetails] = useState(true);

  // Modals
  const [newPlanOpen, setNewPlanOpen] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanCopyHeader, setNewPlanCopyHeader] = useState(true);
  const [newPlanTemplate, setNewPlanTemplate] = useState(false);

  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [presetDraft, setPresetDraft] = useState({
    name: '',
    type: 'gable',
    color: '#EE8A3C',
    w: 120,
    h: 60,
    cat: 'edu',
    img: '',
  });

  const fitBox = useMemo(() => getFitBox(items), [items]);
  const defsMarkup = useMemo(() => getSvgDefsMarkup(), []);
  const legend = useMemo(() => buildLegendGroups(items), [items]);
  const compassAngle = useMemo(
    () => getCompassAngle(items, settings.compassAngle),
    [items, settings.compassAngle]
  );

  const selSet = useMemo(() => new Set(selIds), [selIds]);
  const selItems = useMemo(() => items.filter((it) => selSet.has(it.id)), [items, selSet]);
  const one = selItems.length === 1 ? selItems[0] : null;
  const k = view.w / SVG_MAP_BASE.w;
  const zoomPct = Math.round((fitBox.w / (view.w || fitBox.w)) * 100);

  // Refit & reset selection when switching plan
  useEffect(() => {
    setView(getFitBox(activePlan?.items || []));
    setSelIds([]);
    setPrimaryId(null);
    setHistory([]);
    setFuture([]);
    historyRef.current = [];
    futureRef.current = [];
    prevFutureRef.current = null;
    setRotMode(false);
  }, [activePlan?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-switch to edit tab when user selects an item
  useEffect(() => {
    if (selIds.length === 1 && panelTab === 'add') {
      setPanelTab('edit');
    }
  }, [selIds.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const notify = useCallback(
    (msg, type = 'success') => showNotification?.(msg, type),
    [showNotification]
  );

  const updateActivePlan = useCallback(
    (updater) => {
      onChangePlans((prev) =>
        prev.map((p) => (p.id === activePlan.id ? updater(p) : p))
      );
      onMarkDirty?.();
    },
    [activePlan?.id, onChangePlans, onMarkDirty]
  );

  const setItems = useCallback(
    (nextItemsOrFn) => {
      updateActivePlan((p) => ({
        ...p,
        items: typeof nextItemsOrFn === 'function' ? nextItemsOrFn(p.items) : nextItemsOrFn,
      }));
    },
    [updateActivePlan]
  );

  const setPlanSettings = useCallback(
    (patch) => {
      updateActivePlan((p) => ({
        ...p,
        settings: { ...p.settings, ...patch },
      }));
    },
    [updateActivePlan]
  );

  const pushSnapshot = useCallback((snapshotItems) => {
    const snap = JSON.stringify(snapshotItems ?? itemsRef.current);
    prevFutureRef.current = futureRef.current;
    const next = [...historyRef.current, snap];
    const trimmed = next.length > 80 ? next.slice(next.length - 80) : next;
    historyRef.current = trimmed;
    futureRef.current = [];
    setHistory(trimmed);
    setFuture([]);
  }, []);

  const discardLastSnapshot = useCallback(() => {
    const nextHistory = historyRef.current.slice(0, -1);
    historyRef.current = nextHistory;
    setHistory(nextHistory);
    if (prevFutureRef.current !== null) {
      futureRef.current = prevFutureRef.current;
      setFuture(prevFutureRef.current);
      prevFutureRef.current = null;
    }
  }, []);

  const handleUndo = useCallback(() => {
    const prev = historyRef.current;
    if (!prev.length) return;
    const copy = [...prev];
    const last = copy.pop();
    const currentSnap = JSON.stringify(itemsRef.current);
    try {
      const restored = JSON.parse(last);
      const nextFuture = [...futureRef.current, currentSnap];
      const trimmedFuture = nextFuture.length > 80 ? nextFuture.slice(nextFuture.length - 80) : nextFuture;
      historyRef.current = copy;
      futureRef.current = trimmedFuture;
      prevFutureRef.current = null;
      setHistory(copy);
      setFuture(trimmedFuture);
      setItems(restored);
      setSelIds((s) => s.filter((id) => restored.some((it) => it.id === id)));
    } catch {
      // ignore invalid snapshot
    }
  }, [setItems]);

  const handleRedo = useCallback(() => {
    const nextStack = futureRef.current;
    if (!nextStack.length) return;
    const copy = [...nextStack];
    const nextSnap = copy.pop();
    const currentSnap = JSON.stringify(itemsRef.current);
    try {
      const restored = JSON.parse(nextSnap);
      const nextHistory = [...historyRef.current, currentSnap];
      const trimmedHistory = nextHistory.length > 80 ? nextHistory.slice(nextHistory.length - 80) : nextHistory;
      historyRef.current = trimmedHistory;
      futureRef.current = copy;
      prevFutureRef.current = null;
      setHistory(trimmedHistory);
      setFuture(copy);
      setItems(restored);
      setSelIds((s) => s.filter((id) => restored.some((it) => it.id === id)));
    } catch {
      // ignore invalid snapshot
    }
  }, [setItems]);

  const svgPt = useCallback((clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg || !svg.getScreenCTM()) return { x: 0, y: 0 };
    const p = svg.createSVGPoint();
    p.x = clientX;
    p.y = clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  }, []);

  const unitsPerPx = useCallback(() => {
    const svg = svgRef.current;
    if (!svg) return 1;
    const rect = svg.getBoundingClientRect();
    return Math.max(
      rect.width ? view.w / rect.width : 1,
      rect.height ? view.h / rect.height : 1
    );
  }, [view.w, view.h]);

  const zoomAt = useCallback(
    (px, py, factor) => {
      setView((prev) => {
        const minW = SVG_MAP_BASE.w / 8;
        const maxW = Math.max(SVG_MAP_BASE.w * 1.5, fitBox.w * 1.5);
        const nw = Math.max(minW, Math.min(maxW, prev.w / factor));
        const r = nw / prev.w;
        const ratio = prev.h / prev.w;
        return {
          x: px - (px - prev.x) * r,
          y: py - (py - prev.y) * r,
          w: nw,
          h: nw * ratio,
        };
      });
    },
    [fitBox.w]
  );

  const zoomCenter = useCallback(
    (factor) => zoomAt(view.x + view.w / 2, view.y + view.h / 2, factor),
    [view, zoomAt]
  );

  const fitView = useCallback(() => setView(getFitBox(itemsRef.current)), []);

  const selectIds = useCallback((ids, primary = null) => {
    setSelIds(ids);
    setPrimaryId(primary || ids[ids.length - 1] || null);
  }, []);

  const handleSelectAll = useCallback(() => {
    selectIds(itemsRef.current.filter((it) => it.type !== 'road' && !it.locked).map((it) => it.id));
  }, [selectIds]);

  const handleToggleLockSelected = useCallback(() => {
    const current = itemsRef.current.filter((it) => selSet.has(it.id));
    if (!current.length) return;
    const allLocked = current.every((it) => it.locked);
    const nextLocked = !allLocked;
    pushSnapshot();
    setItems((prev) =>
      prev.map((it) => (selSet.has(it.id) ? { ...it, locked: nextLocked } : it))
    );
    notify(
      nextLocked
        ? `ล็อกวัตถุ ${current.length === 1 ? 'เรียบร้อยแล้ว' : `${current.length} รายการเรียบร้อยแล้ว`}`
        : `ปลดล็อกวัตถุ ${current.length === 1 ? 'เรียบร้อยแล้ว' : `${current.length} รายการเรียบร้อยแล้ว`}`
    );
  }, [notify, pushSnapshot, selSet, setItems]);

  const handleMoveLayer = useCallback(
    (id, direction) => {
      const list = itemsRef.current;
      const idx = list.findIndex((x) => x.id === id);
      if (idx === -1) return;
      if (direction === 'forward' && idx === list.length - 1) return;
      if (direction === 'backward' && idx === 0) return;
      if (direction === 'front' && idx === list.length - 1) return;
      if (direction === 'back' && idx === 0) return;
      pushSnapshot();
      setItems((prev) => {
        const i = prev.findIndex((x) => x.id === id);
        if (i === -1) return prev;
        const copy = [...prev];
        const [item] = copy.splice(i, 1);
        if (direction === 'front') copy.push(item);
        else if (direction === 'back') copy.unshift(item);
        else if (direction === 'forward') copy.splice(Math.min(copy.length, i + 1), 0, item);
        else if (direction === 'backward') copy.splice(Math.max(0, i - 1), 0, item);
        return copy;
      });
    },
    [pushSnapshot, setItems]
  );

  const handleDeleteSelected = useCallback(() => {
    const selected = itemsRef.current.filter((it) => selSet.has(it.id));
    if (!selected.length) return;
    const current = selected.filter((it) => !it.locked);
    if (!current.length) {
      notify('วัตถุที่เลือกล็อกอยู่ กรุณาปลดล็อกก่อนลบ', 'error');
      return;
    }
    const label =
      current.length === 1
        ? `"${String(current[0].name || SVG_ITEM_TYPES[current[0].type] || '').replace(/\|/g, '')}"`
        : `${current.length} รายการ`;
    const deleteIds = new Set(current.map((it) => it.id));
    pushSnapshot();
    setItems((prev) => prev.filter((it) => !deleteIds.has(it.id)));
    selectIds(selIds.filter((id) => !deleteIds.has(id)));
    notify(
      `ลบ ${label} แล้ว (กด Ctrl+Z เพื่อย้อนกลับ)${
        selected.length > current.length ? ` · ข้ามที่ล็อก ${selected.length - current.length} รายการ` : ''
      }`
    );
  }, [notify, pushSnapshot, selIds, selSet, selectIds, setItems]);

  const handleDuplicate = useCallback(() => {
    const current = itemsRef.current.filter((it) => selSet.has(it.id));
    if (!current.length) return;
    pushSnapshot();
    const ts = Date.now().toString(36);
    const clones = current.map((it, i) => ({
      ...it,
      id: `n${ts}-${i}`,
      locked: false,
      x: Math.round((it.x + 16) * 10) / 10,
      y: Math.round((it.y + 16) * 10) / 10,
    }));
    setItems((prev) => [...prev, ...clones]);
    selectIds(clones.map((c) => c.id));
  }, [pushSnapshot, selSet, selectIds, setItems]);

  const handleAddItem = useCallback(
    (type, preset = null) => {
      const d = preset
        ? {
            name: preset.name,
            cat: preset.cat || 'other',
            w: Number(preset.w) || 60,
            h: Number(preset.h) || 60,
            color: preset.color || '#EE8A3C',
            img: preset.img || '',
          }
        : {
            ...SVG_ITEM_DEFAULTS[type],
            img: '',
          };
      pushSnapshot();
      const id = `n${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
      const next = {
        id,
        no: '',
        name: d.name,
        detail: '',
        trot: '',
        type: preset ? preset.type : type,
        category: d.cat,
        img: d.img || '',
        x: Math.round(view.x + view.w / 2 - d.w / 2),
        y: Math.round(view.y + view.h / 2 - d.h / 2),
        w: d.w,
        h: d.h,
        rot: 0,
        color: d.color,
      };
      setItems((prev) => [...prev, next]);
      selectIds([id], id);
      notify(`เพิ่ม "${String(d.name || SVG_ITEM_TYPES[type]).replace(/\|/g, '')}" ไว้กลางหน้าจอแล้ว`);
    },
    [notify, pushSnapshot, selectIds, setItems, view]
  );

  const handleAlign = useCallback(
    (mode) => {
      const unlockedIds = itemsRef.current
        .filter((it) => selSet.has(it.id) && !it.locked)
        .map((it) => it.id);
      if (!unlockedIds.length) {
        notify('วัตถุที่เลือกล็อกอยู่ กรุณาปลดล็อกก่อนจัดแนว', 'error');
        return;
      }
      pushSnapshot();
      setItems((prev) => alignSvgItems(prev, unlockedIds, mode, primaryId));
    },
    [notify, primaryId, pushSnapshot, selSet, setItems]
  );

  const handleMapRotate = useCallback(
    (deg) => {
      const d = Number(deg) || 0;
      if (!d) return;
      const baseTargets = selIds.length > 1 ? selIds : itemsRef.current.map((it) => it.id);
      const targets = itemsRef.current
        .filter((it) => baseTargets.includes(it.id) && !it.locked)
        .map((it) => it.id);
      if (!targets.length) {
        notify('ไม่มีวัตถุที่ปลดล็อกให้หมุน', 'error');
        return;
      }
      pushSnapshot();
      const next = rotateItemsAroundCenter(itemsRef.current, targets, d);
      setItems(next);
      if (selIds.length <= 1 && targets.length === itemsRef.current.length) {
        setView(getFitBox(next));
      }
      notify(`${selIds.length > 1 ? 'หมุนกลุ่มที่เลือก' : 'หมุนทั้งผัง'} ${d > 0 ? '+' : ''}${d}°`);
    },
    [notify, pushSnapshot, selIds, setItems]
  );

  const updateSelectedItem = useCallback(
    (patch, recordHistory = false) => {
      if (!one) return;
      if (recordHistory) pushSnapshot();
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== one.id) return it;
          const next = { ...it, ...patch };
          if (next.w < 6) next.w = 6;
          if (next.h < 6) next.h = 6;
          return next;
        })
      );
      if (one.type === 'compass' && patch.rot != null) {
        setPlanSettings({ compassAngle: Number(patch.rot) || 0 });
      }
    },
    [one, pushSnapshot, setItems, setPlanSettings]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
      const key = e.key;
      if (key === '+' || key === '=') {
        zoomCenter(1.25);
        return;
      }
      if (key === '-') {
        zoomCenter(1 / 1.25);
        return;
      }
      if (key === '0') {
        fitView();
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      const isZ = key.toLowerCase() === 'z' || e.code === 'KeyZ';
      const isY = key.toLowerCase() === 'y' || e.code === 'KeyY';
      if (mod && isZ) {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (mod && isY && !e.shiftKey) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key.toLowerCase() === 'a') {
        e.preventDefault();
        handleSelectAll();
        return;
      }
      if (key === 'Escape') {
        if (rotMode) setRotMode(false);
        else selectIds([]);
        return;
      }
      if ((key === 'r' || key === 'R') && !e.ctrlKey && !e.metaKey) {
        setRotMode((prev) => !prev);
        return;
      }
      if (!selIds.length) return;
      const st = e.shiftKey ? 10 : 1;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
        const hasUnlocked = itemsRef.current.some((it) => selSet.has(it.id) && !it.locked);
        if (!hasUnlocked) return;
        e.preventDefault();
        pushSnapshot();
        const dx = key === 'ArrowLeft' ? -st : key === 'ArrowRight' ? st : 0;
        const dy = key === 'ArrowUp' ? -st : key === 'ArrowDown' ? st : 0;
        setItems((prev) =>
          prev.map((it) => (selSet.has(it.id) && !it.locked ? { ...it, x: it.x + dx, y: it.y + dy } : it))
        );
      } else if (key === 'Delete' || key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    fitView,
    handleDeleteSelected,
    handleSelectAll,
    handleRedo,
    handleUndo,
    pushSnapshot,
    rotMode,
    selIds.length,
    selSet,
    selectIds,
    setItems,
    zoomCenter,
  ]);

  // SVG Pointer Interactions (non-passive wheel listener so e.preventDefault() stops page scrolling)
  const wheelZoomRef = useRef(null);
  wheelZoomRef.current = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const p = svgPt(e.clientX, e.clientY);
    zoomAt(p.x, p.y, Math.pow(1.0015, -e.deltaY));
  };

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const onWheel = (e) => wheelZoomRef.current?.(e);
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, []);

  const handlePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const handleEl = e.target?.closest?.('[data-handle]');
    const itemEl = e.target?.closest?.('[data-item-id]');
    pointersRef.current[e.pointerId] = { x: e.clientX, y: e.clientY };
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // ignore if capture is unavailable
    }
    e.preventDefault();

    const ids = Object.keys(pointersRef.current);
    if (ids.length === 2) {
      const a = pointersRef.current[ids[0]];
      const b = pointersRef.current[ids[1]];
      dragRef.current = null;
      setMarquee(null);
      setGuideLines([]);
      pinchRef.current = {
        d: Math.hypot(a.x - b.x, a.y - b.y),
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2,
      };
      return;
    }
    if (ids.length > 2) return;

    const p = svgPt(e.clientX, e.clientY);

    if (rotMode) {
      const pool = selIds.length > 1 ? itemsRef.current.filter((it) => selSet.has(it.id)) : itemsRef.current;
      const targets = pool.filter((it) => !it.locked);
      if (!targets.length) return;
      const gb = getGroupBox(targets);
      pushSnapshot();
      dragRef.current = {
        mode: 'maprot',
        px: gb.cx,
        py: gb.cy,
        a0: Math.atan2(p.y - gb.cy, p.x - gb.cx),
        deg: 0,
        moved: false,
        orig: targets.map((x) => ({ id: x.id, x: x.x, y: x.y, w: x.w, h: x.h, rot: Number(x.rot) || 0 })),
      };
      return;
    }

    if (handleEl && one && !one.locked) {
      pushSnapshot();
      dragRef.current = {
        mode: handleEl.getAttribute('data-handle'),
        id: one.id,
        sx: p.x,
        sy: p.y,
        ox: one.x,
        oy: one.y,
        ow: one.w,
        oh: one.h,
        orot: Number(one.rot) || 0,
        otype: one.type,
        moved: false,
      };
      return;
    }

    if (itemEl && !marqOn) {
      const id = itemEl.getAttribute('data-item-id');
      let nextSel = selIds;
      if (e.shiftKey || e.ctrlKey || e.metaKey) {
        if (selSet.has(id)) {
          selectIds(selIds.filter((x) => x !== id));
          return;
        }
        nextSel = [...selIds, id];
        selectIds(nextSel, id);
      } else if (!selSet.has(id)) {
        nextSel = [id];
        selectIds(nextSel, id);
      } else {
        setPrimaryId(id);
      }
      const nextSet = new Set(nextSel);
      const movable = itemsRef.current.filter((x) => nextSet.has(x.id) && !x.locked);
      if (!movable.length) return;
      pushSnapshot();
      dragRef.current = {
        mode: 'move',
        sx: p.x,
        sy: p.y,
        orig: movable.map((x) => ({ id: x.id, x: x.x, y: x.y, w: x.w, h: x.h, rot: Number(x.rot) || 0 })),
        moved: false,
      };
      return;
    }

    if (marqOn || e.shiftKey) {
      setMarquee({ x0: p.x, y0: p.y, x1: p.x, y1: p.y, add: e.shiftKey });
      dragRef.current = { mode: 'marq', x0: p.x, y0: p.y, add: e.shiftKey };
      return;
    }

    dragRef.current = { mode: 'pan', cx: e.clientX, cy: e.clientY, moved: false };
    setPanning(true);
  };

  const handlePointerMove = (e) => {
    const prevPtr = pointersRef.current[e.pointerId];
    if (!prevPtr) return;
    pointersRef.current[e.pointerId] = { x: e.clientX, y: e.clientY };

    const ids = Object.keys(pointersRef.current);
    if (pinchRef.current && ids.length >= 2) {
      const a = pointersRef.current[ids[0]];
      const b = pointersRef.current[ids[1]];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const u = unitsPerPx();
      setView((v) => ({
        ...v,
        x: v.x - (mx - pinchRef.current.mx) * u,
        y: v.y - (my - pinchRef.current.my) * u,
      }));
      const c = svgPt(mx, my);
      const ratio = pinchRef.current.d > 0 ? d / pinchRef.current.d : 1;
      pinchRef.current = { d, mx, my };
      if (ratio !== 1) zoomAt(c.x, c.y, ratio);
      return;
    }

    const D = dragRef.current;
    if (!D) return;
    const p = svgPt(e.clientX, e.clientY);

    if (D.mode === 'pan') {
      const u = unitsPerPx();
      setView((v) => ({
        ...v,
        x: v.x - (e.clientX - prevPtr.x) * u,
        y: v.y - (e.clientY - prevPtr.y) * u,
      }));
      if (Math.abs(e.clientX - D.cx) + Math.abs(e.clientY - D.cy) > 4) D.moved = true;
      return;
    }

    if (D.mode === 'marq') {
      setMarquee({ x0: D.x0, y0: D.y0, x1: p.x, y1: p.y, add: D.add });
      return;
    }

    if (D.mode === 'maprot') {
      let deg = ((Math.atan2(p.y - D.py, p.x - D.px) - D.a0) * 180) / Math.PI;
      deg = ((deg + 540) % 360) - 180;
      deg = e.shiftKey ? Math.round(deg / 15) * 15 : Math.round(deg);
      D.deg = deg;
      if (deg !== 0) D.moved = true;
      const a = (deg * Math.PI) / 180;
      const cs = Math.cos(a);
      const sn = Math.sin(a);
      const patchMap = new Map();
      D.orig.forEach((o) => {
        const cx = o.x + o.w / 2 - D.px;
        const cy = o.y + o.h / 2 - D.py;
        patchMap.set(o.id, {
          x: Math.round((D.px + cx * cs - cy * sn - o.w / 2) * 10) / 10,
          y: Math.round((D.py + cx * sn + cy * cs - o.h / 2) * 10) / 10,
          rot: Math.round(((((o.rot + deg) % 360) + 540) % 360) - 180),
        });
      });
      setItems((prev) => prev.map((it) => (patchMap.has(it.id) ? { ...it, ...patchMap.get(it.id) } : it)));
      setRotPreview({ px: D.px, py: D.py, cur: [p.x, p.y], deg });
      return;
    }

    if (D.mode === 'move') {
      const dx = p.x - D.sx;
      const dy = p.y - D.sy;
      if (!D.moved && Math.abs(dx) + Math.abs(dy) < 2 * k) return;
      D.moved = true;
      const tempMoved = D.orig.map((o) => ({ ...o, x: o.x + dx, y: o.y + dy }));
      const box = getGroupBox(tempMoved);
      let ax = 0;
      let ay = 0;
      let nextLines = [];
      if (gridOn && !e.altKey) {
        ax = Math.round(box.l / 10) * 10 - box.l;
        ay = Math.round(box.t / 10) * 10 - box.t;
      } else if (guidesOn && !e.altKey) {
        const sg = snapToGuides(box, itemsRef.current, D.orig.map((o) => o.id), k);
        ax = sg.dx;
        ay = sg.dy;
        nextLines = sg.lines;
      }
      setGuideLines(nextLines);
      const patchMap = new Map();
      D.orig.forEach((o) => {
        patchMap.set(o.id, {
          x: Math.round((o.x + dx + ax) * 10) / 10,
          y: Math.round((o.y + dy + ay) * 10) / 10,
        });
      });
      setItems((prev) => prev.map((it) => (patchMap.has(it.id) ? { ...it, ...patchMap.get(it.id) } : it)));
      return;
    }

    // Resize or single rotate
    D.moved = true;
    if (D.mode === 'rot') {
      const ccx = D.ox + D.ow / 2;
      const ccy = D.oy + D.oh / 2;
      let deg = (Math.atan2(p.y - ccy, p.x - ccx) * 180) / Math.PI + 90;
      if (!e.shiftKey) deg = Math.round(deg / 15) * 15;
      const rot = Math.round(((deg + 540) % 360) - 180);
      setItems((prev) => prev.map((it) => (it.id === D.id ? { ...it, rot } : it)));
      if (D.otype === 'compass') setPlanSettings({ compassAngle: rot });
      return;
    }

    const rad = (D.orot * Math.PI) / 180;
    const cs = Math.cos(rad);
    const sn = Math.sin(rad);
    const wx = p.x - D.sx;
    const wy = p.y - D.sy;
    const lx = wx * cs + wy * sn;
    const ly = -wx * sn + wy * cs;
    let L = 0;
    let R = D.ow;
    let T = 0;
    let B = D.oh;
    const hm = D.mode;
    const mn = 6;
    if (hm.includes('w')) L = Math.min(lx, D.ow - mn);
    if (hm.includes('e')) R = Math.max(D.ow + lx, mn);
    if (hm.includes('n')) T = Math.min(ly, D.oh - mn);
    if (hm.includes('s')) B = Math.max(D.oh + ly, mn);
    if (gridOn && !e.altKey) {
      L = Math.round(L / 10) * 10;
      R = Math.round(R / 10) * 10;
      T = Math.round(T / 10) * 10;
      B = Math.round(B / 10) * 10;
    }
    let nw = Math.max(mn, R - L);
    let nh = Math.max(mn, B - T);
    if ((D.otype === 'tree' || e.shiftKey) && hm.length === 2) {
      const ratio = D.ow / D.oh;
      if (nw / nh > ratio) nh = nw / ratio;
      else nw = nh * ratio;
      if (hm.includes('w')) L = R - nw;
      if (hm.includes('n')) T = B - nh;
    }
    const ox = L + nw / 2 - D.ow / 2;
    const oy = T + nh / 2 - D.oh / 2;
    const ncx = D.ox + D.ow / 2 + ox * cs - oy * sn;
    const ncy = D.oy + D.oh / 2 + ox * sn + oy * cs;
    setItems((prev) =>
      prev.map((it) =>
        it.id === D.id
          ? {
              ...it,
              w: Math.round(nw),
              h: Math.round(nh),
              x: Math.round((ncx - nw / 2) * 10) / 10,
              y: Math.round((ncy - nh / 2) * 10) / 10,
            }
          : it
      )
    );
  };

  const handlePointerUp = (e) => {
    delete pointersRef.current[e.pointerId];
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore if capture was already released
    }
    if (pinchRef.current) {
      if (Object.keys(pointersRef.current).length < 2) pinchRef.current = null;
      return;
    }
    const D = dragRef.current;
    dragRef.current = null;
    setPanning(false);
    setGuideLines([]);
    setRotPreview(null);
    if (!D) return;

    if (D.mode === 'pan') {
      if (!D.moved) selectIds([]);
      return;
    }
    if (D.mode === 'maprot') {
      if (!D.moved) {
        discardLastSnapshot();
      } else {
        const whole = D.orig.length === itemsRef.current.length;
        if (whole) setView(getFitBox(itemsRef.current));
        notify(`หมุน ${D.deg > 0 ? '+' : ''}${D.deg}°`);
      }
      return;
    }
    if (D.mode === 'marq') {
      if (marquee) {
        const x0 = Math.min(marquee.x0, marquee.x1);
        const x1 = Math.max(marquee.x0, marquee.x1);
        const y0 = Math.min(marquee.y0, marquee.y1);
        const y1 = Math.max(marquee.y0, marquee.y1);
        let hit = itemsRef.current
          .filter((it) => {
            const a = getItemAabb(it);
            return a.l < x1 && a.r > x0 && a.t < y1 && a.b > y0 && it.type !== 'road' && !it.locked;
          })
          .map((it) => it.id);
        if (Math.abs(x1 - x0) + Math.abs(y1 - y0) < 4 * k) hit = [];
        setMarquee(null);
        selectIds(
          marquee.add ? [...selIds, ...hit.filter((id) => !selSet.has(id))] : hit
        );
      }
      return;
    }
    if (!D.moved) {
      discardLastSnapshot();
    }
  };

  // Multi-map actions
  const handleCreateNewPlan = () => {
    const trimmed = newPlanName.trim();
    if (!trimmed) {
      notify('กรุณาตั้งชื่อผัง', 'error');
      return;
    }
    const header = newPlanCopyHeader ? { ...settings } : { ...defaultHeader };
    const created = createEmptySvgPlan(trimmed, header, newPlanTemplate);
    onChangePlans((prev) => [...prev, created]);
    onChangeActivePlan(created.id);
    onMarkDirty?.();
    setNewPlanOpen(false);
    setNewPlanName('');
    notify(`สร้างผัง "${trimmed}" แล้ว กดบันทึกเพื่อเก็บข้อมูล`);
  };

  const handleDeletePlan = async () => {
    if (svgPlans.length <= 1) {
      notify('ต้องมีผังอย่างน้อย 1 ผัง ลบผังสุดท้ายไม่ได้', 'error');
      return;
    }
    const ok = await confirm({
      title: 'ลบผังโรงเรียน',
      message: `ต้องการลบผัง "${activePlan.name}" ทั้งผังหรือไม่? (ผังอื่นจะไม่ถูกลบ)`,
      confirmLabel: 'ลบผังนี้',
      cancelLabel: 'ยกเลิก',
      tone: 'danger',
    });
    if (!ok) return;
    const remaining = svgPlans.filter((p) => p.id !== activePlan.id);
    onChangePlans(remaining);
    onChangeActivePlan(remaining[0].id);
    onMarkDirty?.();
    notify('ลบผังเรียบร้อยแล้ว กดบันทึกเพื่อยืนยัน');
  };

  const handleApplyTemplate = async () => {
    const ok = items.length === 0 || (await confirm({
      title: 'แทนด้วยผังตัวอย่าง',
      message: `ต้องการแทนรายการทั้งหมดในผัง "${activePlan.name}" ด้วยผังตัวอย่างสมบูรณ์หรือไม่? (สามารถกดย้อนกลับได้)`,
      confirmLabel: 'ใช้ผังตัวอย่าง',
      cancelLabel: 'ยกเลิก',
    }));
    if (!ok) return;
    pushSnapshot();
    const ts = Date.now().toString(36);
    const next = DEFAULT_SVG_TEMPLATE_ITEMS.map((it, i) => ({ ...it, id: `t${ts}-${i}` }));
    setItems(next);
    setPlanSettings({ compassAngle: 0 });
    selectIds([]);
    setView(getFitBox(next));
    notify('ใส่ผังตัวอย่างเรียบร้อยแล้ว กดบันทึกเพื่อเก็บข้อมูล');
  };

  // Custom Presets
  const openPresetModal = (from = null) => {
    const t = from ? from.type : 'gable';
    const d = SVG_ITEM_DEFAULTS[t] || SVG_ITEM_DEFAULTS.gable;
    setPresetDraft({
      name: from ? from.name : '',
      type: t,
      color: toHex(from ? from.color : d.color),
      w: Math.round(from ? from.w : d.w),
      h: Math.round(from ? from.h : d.h),
      cat: from ? from.category || from.cat || d.cat : d.cat,
      img: from ? from.img || '' : '',
    });
    setPresetModalOpen(true);
  };

  const handleSavePresetDraft = () => {
    if (!presetDraft.name.trim()) {
      notify('กรุณาใส่ชื่อรายการ', 'error');
      return;
    }
    if (presetDraft.type === 'image' && !presetDraft.img) {
      notify('กรุณาเลือกรูปไอคอนก่อน', 'error');
      return;
    }
    const nextPreset = {
      id: `p${Date.now().toString(36)}`,
      name: presetDraft.name.trim(),
      type: presetDraft.type,
      color: presetDraft.color,
      w: Math.max(6, Number(presetDraft.w) || 60),
      h: Math.max(6, Number(presetDraft.h) || 60),
      cat: presetDraft.cat,
      img: presetDraft.img || '',
    };
    const nextPresets = [...presets, nextPreset];
    onChangePresets(nextPresets);
    setPresetModalOpen(false);
    if (onPersistPresets) {
      onPersistPresets(nextPresets, `เพิ่ม "${nextPreset.name.replace(/\|/g, '')}" ในรายการของฉันและบันทึกแล้ว`);
    } else {
      onMarkDirty?.();
      notify(`เพิ่ม "${nextPreset.name.replace(/\|/g, '')}" ในรายการของฉันแล้ว`);
    }
  };

  const handleDeletePreset = async (preset) => {
    const ok = await confirm({
      title: 'ลบรายการของฉัน',
      message: `ต้องการลบ "${preset.name.replace(/\|/g, '')}" ออกจากรายการของฉันหรือไม่?`,
      confirmLabel: 'ลบรายการ',
      cancelLabel: 'ยกเลิก',
      tone: 'danger',
    });
    if (!ok) return;
    const nextPresets = presets.filter((p) => p.id !== preset.id);
    onChangePresets(nextPresets);
    if (onPersistPresets) {
      onPersistPresets(nextPresets, `ลบ "${preset.name.replace(/\|/g, '')}" ออกจากรายการของฉันแล้ว`);
    } else {
      onMarkDirty?.();
    }
  };

  const handleDownloadPng = async () => {
    try {
      setExporting(true);
      const baseName = activePlan?.name || settings.schoolName || 'แผนผังโรงเรียน';
      await exportSvgPlanToPng(
        items,
        exportIncludeDetails ? `${baseName}-รายละเอียด` : baseName,
        {
          includeDetails: exportIncludeDetails,
          plan: activePlan,
          fallbackLogoUrl: defaultHeader.logoUrl || '',
          dpi: 600,
        }
      );
      notify(
        exportIncludeDetails
          ? 'ดาวน์โหลดภาพ PNG พร้อมรายละเอียด (600 DPI) เรียบร้อยแล้ว'
          : 'ดาวน์โหลดภาพ PNG เฉพาะแผนที่ (600 DPI) เรียบร้อยแล้ว'
      );
    } catch (err) {
      notify(err.message || 'สร้างภาพ PNG ไม่สำเร็จ', 'error');
    } finally {
      setExporting(false);
    }
  };

  const itemsMarkup = useMemo(
    () =>
      items
        .map((it) => {
          const tr = `translate(${it.x} ${it.y})${it.rot ? ` rotate(${it.rot} ${it.w / 2} ${it.h / 2})` : ''}`;
          return `<g data-item-id="${it.id}" transform="${tr}" style="cursor:${rotMode ? 'alias' : it.locked ? 'default' : 'move'}">${getItemShapeSvg(it)}<rect width="${it.w}" height="${it.h}" fill="transparent"/></g>`;
        })
        .join(''),
    [items, rotMode]
  );

  const labelsMarkup = useMemo(() => items.map((it) => getItemLabelSvg(it)).join(''), [items]);

  // Selection overlay handles
  const selOverlay = useMemo(() => {
    const sw = 2 * k;
    const hs = 11 * k;
    let s = '';
    selItems.forEach((it) => {
      const tr = `translate(${it.x} ${it.y})${it.rot ? ` rotate(${it.rot} ${it.w / 2} ${it.h / 2})` : ''}`;
      const strokeColor = it.locked ? '#64748B' : '#E8A33D';
      s += `<g transform="${tr}"><rect x="${-3 * k}" y="${-3 * k}" width="${it.w + 6 * k}" height="${it.h + 6 * k}" fill="none" stroke="${strokeColor}" stroke-width="${sw}" stroke-dasharray="${6 * k} ${4 * k}" pointer-events="none"/>`;
      if (it.locked) {
        const bx = it.w + 2 * k;
        const by = -4 * k;
        const br = 9 * k;
        s += `<g pointer-events="none" transform="translate(${bx} ${by})">` +
          `<circle r="${br}" fill="#475569" stroke="#fff" stroke-width="${1.5 * k}"/>` +
          `<rect x="${-3.6 * k}" y="${-0.8 * k}" width="${7.2 * k}" height="${5.4 * k}" rx="${1 * k}" fill="#fff"/>` +
          `<path d="M${-2.2 * k} ${-0.8 * k}V${-2.6 * k}A${2.2 * k} ${2.2 * k} 0 0 1 ${2.2 * k} ${-2.6 * k}V${-0.8 * k}" fill="none" stroke="#fff" stroke-width="${1.4 * k}"/>` +
          `</g>`;
      } else if (selItems.length === 1) {
        const { w, h } = it;
        s += `<g data-handle="rot" style="cursor:grab"><path d="M${w / 2} 0V${-24 * k}" stroke="#E8A33D" stroke-width="${sw}"/><circle cx="${w / 2}" cy="${-30 * k}" r="${8 * k}" fill="#fff" stroke="#E8A33D" stroke-width="${2.5 * k}"/></g>`;
        [
          ['nw', 0, 0, 'nwse'], ['n', w / 2, 0, 'ns'], ['ne', w, 0, 'nesw'], ['e', w, h / 2, 'ew'],
          ['se', w, h, 'nwse'], ['s', w / 2, h, 'ns'], ['sw', 0, h, 'nesw'], ['w', 0, h / 2, 'ew'],
        ].forEach(([mode, hx, hy, cur]) => {
          s += `<rect data-handle="${mode}" x="${hx - hs / 2}" y="${hy - hs / 2}" width="${hs}" height="${hs}" rx="${2 * k}" fill="#fff" stroke="#E8A33D" stroke-width="${2.5 * k}" style="cursor:${cur}-resize"/>`;
        });
      }
      s += '</g>';
    });
    if (selItems.length > 1) {
      const g = getGroupBox(selItems);
      s += `<rect x="${g.l - 8 * k}" y="${g.t - 8 * k}" width="${g.w + 16 * k}" height="${g.h + 16 * k}" fill="none" stroke="#1E3A5F" stroke-width="${1.5 * k}" stroke-dasharray="${3 * k} ${3 * k}" pointer-events="none"/>`;
    }
    if (rotPreview) {
      const rr = Math.hypot(rotPreview.cur[0] - rotPreview.px, rotPreview.cur[1] - rotPreview.py);
      s += `<g pointer-events="none"><circle cx="${rotPreview.px}" cy="${rotPreview.py}" r="${rr}" fill="none" stroke="#E8A33D" stroke-width="${1.4 * k}" stroke-dasharray="${6 * k} ${5 * k}"/>` +
        `<path d="M${rotPreview.px} ${rotPreview.py}L${rotPreview.cur[0]} ${rotPreview.cur[1]}" stroke="#E8A33D" stroke-width="${1.6 * k}"/>` +
        `<circle cx="${rotPreview.px}" cy="${rotPreview.py}" r="${5 * k}" fill="#E8A33D" stroke="#fff" stroke-width="${2 * k}"/>` +
        `<text x="${rotPreview.cur[0] + 14 * k}" y="${rotPreview.cur[1] - 12 * k}" font-family="Prompt,sans-serif" font-weight="600" font-size="${18 * k}" fill="#1E3A5F" paint-order="stroke" stroke="#fff" stroke-width="${4 * k}">${rotPreview.deg > 0 ? '+' : ''}${rotPreview.deg}°</text></g>`;
    }
    guideLines.forEach((ln) => {
      s += `<path d="M${ln[0]} ${ln[1]}L${ln[2]} ${ln[3]}" stroke="#E0338A" stroke-width="${1.4 * k}" pointer-events="none"/>`;
    });
    if (marquee) {
      const x = Math.min(marquee.x0, marquee.x1);
      const y = Math.min(marquee.y0, marquee.y1);
      s += `<rect x="${x}" y="${y}" width="${Math.abs(marquee.x1 - marquee.x0)}" height="${Math.abs(marquee.y1 - marquee.y0)}" fill="rgba(74,120,176,.12)" stroke="#4A78B0" stroke-width="${1.4 * k}" stroke-dasharray="${5 * k} ${3 * k}" pointer-events="none"/>`;
    }
    return s;
  }, [guideLines, k, marquee, rotPreview, selItems]);

  const logoSrc = driveImgUrl(settings.logoUrl || defaultHeader.logoUrl || '');

  return (
    <div className="space-y-3">
      {/* Editor Toolbar */}
      <div className="bg-white rounded-2xl p-3 border border-neutral-200/80 shadow-xs flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 bg-neutral-50 border border-neutral-200 rounded-xl px-2.5 py-1">
          <label htmlFor="svg-plan-sel" className="text-sm font-semibold text-neutral-700 whitespace-nowrap">
            ผัง
          </label>
          <select
            id="svg-plan-sel"
            value={activePlan?.id || ''}
            onChange={(e) => onChangeActivePlan(e.target.value)}
            className="text-sm bg-transparent font-medium text-neutral-900 focus:outline-none max-w-[200px]"
          >
            {svgPlans.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setNewPlanOpen(true)}
          className="px-3 py-1.5 rounded-xl bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 flex items-center gap-1.5 cursor-pointer"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>สร้างผังใหม่</span>
        </button>

        <button
          type="button"
          onClick={handleUndo}
          disabled={!history.length}
          title="ย้อนกลับ (Ctrl+Z)"
          className="px-3 py-1.5 rounded-xl bg-white border border-neutral-200 text-sm font-medium text-neutral-700 hover:bg-neutral-50 flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          <Undo2 className="w-4 h-4" />
          <span>ย้อนกลับ</span>
        </button>

        <button
          type="button"
          onClick={handleRedo}
          disabled={!future.length}
          title="ทำซ้ำ (Ctrl+Y / Ctrl+Shift+Z)"
          className="px-3 py-1.5 rounded-xl bg-white border border-neutral-200 text-sm font-medium text-neutral-700 hover:bg-neutral-50 flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          <Redo2 className="w-4 h-4" />
          <span>ทำซ้ำ</span>
        </button>

        <div className="flex items-center gap-1.5 bg-neutral-50 border border-neutral-200 rounded-xl px-2 py-1">
          <label
            htmlFor="admin-svg-export-details"
            title="ติ๊กเพื่อรวมหัวแผนที่ ตราโรงเรียน ทิศ รายละเอียด และสัญลักษณ์ • ไม่ติ๊กเพื่อส่งออกเฉพาะแผนที่"
            className="flex items-center gap-1.5 text-sm text-neutral-700 cursor-pointer select-none pr-1.5 border-r border-neutral-200"
          >
            <input
              id="admin-svg-export-details"
              type="checkbox"
              checked={exportIncludeDetails}
              onChange={(e) => setExportIncludeDetails(e.target.checked)}
              className="w-4 h-4 rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <span>รวมรายละเอียด</span>
          </label>
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={exporting}
            title="ดาวน์โหลดภาพ PNG ความละเอียดสูง 600 DPI"
            className="px-2.5 py-1 rounded-lg bg-white border border-neutral-200 text-sm font-medium text-neutral-700 hover:bg-neutral-50 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'กำลังสร้าง...' : 'PNG'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              printSvgPlanA4(activePlan, defaultHeader.logoUrl || '', {
                includeDetails: exportIncludeDetails,
              })
            }
            className="px-2.5 py-1 rounded-lg bg-white border border-neutral-200 text-sm font-medium text-neutral-700 hover:bg-neutral-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>พิมพ์ / PDF</span>
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1 ml-auto bg-neutral-50 border border-neutral-200 rounded-xl p-1">
          <button
            type="button"
            onClick={() => zoomCenter(1 / 1.25)}
            className="p-1.5 rounded-lg hover:bg-white text-neutral-700 cursor-pointer"
            title="ย่อ"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-neutral-700 min-w-[44px] text-center">
            {zoomPct}%
          </span>
          <button
            type="button"
            onClick={() => zoomCenter(1.25)}
            className="p-1.5 rounded-lg hover:bg-white text-neutral-700 cursor-pointer"
            title="ขยาย"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={fitView}
            className="px-2 py-1 rounded-lg hover:bg-white text-xs font-medium text-neutral-700 flex items-center gap-1 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>พอดีจอ</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPanelOpen((o) => !o)}
          className="p-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 cursor-pointer"
          title={panelOpen ? 'ซ่อนแผงเครื่องมือ' : 'แสดงแผงเครื่องมือ'}
        >
          {panelOpen ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Main Split: Canvas + Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start">
        {/* Canvas Area */}
        <div className={`${panelOpen ? 'xl:col-span-8' : 'xl:col-span-12'} bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden`}>
          {/* Paper header preview */}
          <div className="px-4 py-2.5 border-b border-neutral-100 grid grid-cols-[52px_minmax(0,1fr)_72px] items-center gap-3 bg-neutral-50/40">
            <div className="w-12 h-12 flex items-center justify-center overflow-hidden rounded-lg">
              {logoSrc ? (
                <img src={logoSrc} alt="ตราโรงเรียน" className="max-w-full max-h-full object-contain" />
              ) : (
                <div className="w-full h-full bg-amber-100 border border-amber-300 rounded-lg flex items-center justify-center text-[10px] font-bold text-amber-900 text-center">
                  ตรา รร.
                </div>
              )}
            </div>
            <div className="text-center leading-tight min-w-0">
              <div className="text-sm font-bold text-neutral-900 truncate">{settings.heading || 'แผนผัง'}</div>
              <div className="text-xs font-semibold text-neutral-700 truncate">{settings.schoolName || 'ชื่อโรงเรียน'}</div>
              {settings.office && <div className="text-[11px] text-neutral-500 truncate">{settings.office}</div>}
            </div>
            <div className="flex items-center justify-center gap-1">
              <svg width="36" height="36" viewBox="-55 -55 110 110" aria-hidden="true">
                <g transform={`rotate(${compassAngle})`}>
                  <path d="M0 -50 L34 -10 L12 -10 L12 46 L-12 46 L-12 -10 L-34 -10 Z" fill="#111" />
                </g>
              </svg>
              <span className="text-[10px] font-bold text-neutral-700 [writing-mode:vertical-rl] rotate-180">
                {settings.compassNote || 'ทิศเหนือ'}
              </span>
            </div>
          </div>

          <div className="relative p-2 bg-white">
            <svg
              ref={svgRef}
              viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
              preserveAspectRatio="xMidYMid meet"
              style={{ touchAction: 'none' }}
              className={`w-full h-[640px] max-h-[75vh] block select-none ${
                rotMode ? 'cursor-alias' : panning ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onLostPointerCapture={handlePointerUp}
              role="img"
              aria-label="พื้นที่แก้ไขแผนผังโรงเรียน"
            >
              <defs dangerouslySetInnerHTML={{ __html: defsMarkup }} />
              {gridOn && (
                <rect x="-3000" y="-3000" width="7000" height="7000" fill="url(#svg-map-pGrid)" pointerEvents="none" />
              )}
              <g dangerouslySetInnerHTML={{ __html: itemsMarkup }} />
              <g pointerEvents="none" dangerouslySetInnerHTML={{ __html: labelsMarkup }} />
              <g dangerouslySetInnerHTML={{ __html: selOverlay }} />
            </svg>
          </div>

          <div className="px-4 py-2 border-t border-neutral-100 bg-neutral-50/70 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
            <span>
              คลิกเพื่อเลือก · Shift+คลิก หรือลากกรอบเลือกหลายชิ้น · ปุ่มลูกศรขยับ · Alt ค้างวางอิสระ · กด R หมุนทั้งผัง
            </span>
            <span className="font-medium text-neutral-700">
              {items.length} รายการ · มีหมายเลข {legend.length} รายการ
            </span>
          </div>
        </div>

        {/* Right Inspector Panel */}
        {panelOpen && (
          <div className="xl:col-span-4 bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden flex flex-col max-h-[780px]">
            {/* Tabs */}
            <div className="grid grid-cols-4 border-b border-neutral-200 bg-neutral-50">
              {[
                ['add', 'เพิ่ม'],
                ['edit', `แก้ไข${selIds.length ? ` (${selIds.length})` : ''}`],
                ['align', 'จัดแนว'],
                ['plan', 'ผังนี้'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPanelTab(id)}
                  className={`py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
                    panelTab === id
                      ? 'border-emerald-600 text-emerald-700 bg-white font-semibold'
                      : 'border-transparent text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="p-3.5 overflow-y-auto space-y-4">
              {/* TAB: ADD ITEMS */}
              {panelTab === 'add' && (
                <>
                  <div>
                    <h4 className="text-sm font-semibold text-neutral-800 mb-2">คลิกไอคอนเพื่อเพิ่มลงผัง</h4>
                    <div className="grid grid-cols-4 gap-1.5">
                      {Object.keys(SVG_ITEM_TYPES)
                        .filter((t) => t !== 'image')
                        .map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => handleAddItem(t)}
                            title={SVG_ITEM_TYPES[t]}
                            className="flex flex-col items-center gap-1 p-1.5 rounded-xl border border-neutral-200 bg-white hover:border-amber-500 hover:bg-amber-50/50 transition cursor-pointer text-center"
                          >
                            <PaletteIcon type={t} />
                            <span className="text-[11px] leading-tight text-neutral-700 line-clamp-2">
                              {SVG_ITEM_TYPES[t]}
                            </span>
                          </button>
                        ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-neutral-100">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-semibold text-neutral-800">รายการของฉัน</h4>
                      <button
                        type="button"
                        onClick={() => openPresetModal(null)}
                        className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>สร้างใหม่</span>
                      </button>
                    </div>

                    {presets.length > 0 ? (
                      <div className="grid grid-cols-3 gap-1.5">
                        {presets.map((p) => (
                          <div key={p.id} className="relative group">
                            <button
                              type="button"
                              onClick={() => handleAddItem(p.type, p)}
                              className="w-full flex flex-col items-center gap-1 p-2 rounded-xl border border-neutral-200 hover:border-amber-500 hover:bg-amber-50/50 cursor-pointer"
                            >
                              <PaletteIcon type={p.type} color={p.color} img={p.img} w={p.w} h={p.h} />
                              <span className="text-[11px] leading-tight text-neutral-700 line-clamp-2">
                                {String(p.name).replace(/\|/g, ' ')}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePreset(p)}
                              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer"
                              title="ลบรายการนี้"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-neutral-500 bg-neutral-50 border border-dashed border-neutral-200 rounded-xl p-3">
                        ยังไม่มีรายการของฉัน กด &quot;สร้างใหม่&quot; หรือเลือกวัตถุบนผังแล้วกด &quot;บันทึกเป็นรายการของฉัน&quot;
                      </p>
                    )}

                    {one && (
                      <button
                        type="button"
                        onClick={() => openPresetModal(one)}
                        className="mt-2 w-full px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-sm font-medium text-neutral-700 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <BookmarkPlus className="w-4 h-4" />
                        <span>บันทึกรายการที่เลือกเป็นของฉัน</span>
                      </button>
                    )}
                  </div>
                </>
              )}

              {/* TAB: EDIT SELECTED */}
              {panelTab === 'edit' && (
                <>
                  {selIds.length === 0 ? (
                    <div className="py-10 text-center space-y-2 text-neutral-500">
                      <p className="text-sm font-medium">ยังไม่ได้เลือกรายการบนผัง</p>
                      <p className="text-xs">คลิกอาคารหรือวัตถุบนแผนผังเพื่อแก้ไขรายละเอียด สี ขนาด หรือการหมุน</p>
                    </div>
                  ) : one ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label htmlFor="svg-f-no" className="block text-sm font-medium text-neutral-700 mb-1">
                            หมายเลข
                          </label>
                          <input
                            id="svg-f-no"
                            value={one.no}
                            onChange={(e) => updateSelectedItem({ no: e.target.value })}
                            placeholder="เช่น 1"
                            className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200 bg-white"
                          />
                        </div>
                        <ColorPicker
                          id="svg-f-color"
                          label="สี"
                          value={toHex(one.color)}
                          onChange={(hex) => updateSelectedItem({ color: hex })}
                        />
                      </div>

                      <div>
                        <label htmlFor="svg-f-name" className="block text-sm font-medium text-neutral-700 mb-1">
                          ชื่อ (ใส่ | เพื่อขึ้นบรรทัดใหม่)
                        </label>
                        <input
                          id="svg-f-name"
                          value={one.name}
                          onChange={(e) => updateSelectedItem({ name: e.target.value })}
                          className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200 bg-white"
                        />
                      </div>

                      <div>
                        <label htmlFor="svg-f-detail" className="block text-sm font-medium text-neutral-700 mb-1">
                          รายละเอียดเพิ่มเติม (แสดงในรายการ)
                        </label>
                        <input
                          id="svg-f-detail"
                          value={one.detail || ''}
                          onChange={(e) => updateSelectedItem({ detail: e.target.value })}
                          placeholder="เช่น แบบ สปช.105/29"
                          className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200 bg-white"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label htmlFor="svg-f-type" className="block text-sm font-medium text-neutral-700 mb-1">
                            รูปแบบ
                          </label>
                          <select
                            id="svg-f-type"
                            value={one.type}
                            onChange={(e) => updateSelectedItem({ type: e.target.value }, true)}
                            className="w-full px-2.5 py-1.5 text-sm rounded-xl border border-neutral-200 bg-white"
                          >
                            {Object.keys(SVG_ITEM_TYPES).map((t) => (
                              <option key={t} value={t}>{SVG_ITEM_TYPES[t]}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label htmlFor="svg-f-cat" className="block text-sm font-medium text-neutral-700 mb-1">
                            หมวดหมู่
                          </label>
                          <select
                            id="svg-f-cat"
                            value={one.category}
                            onChange={(e) => updateSelectedItem({ category: e.target.value }, true)}
                            className="w-full px-2.5 py-1.5 text-sm rounded-xl border border-neutral-200 bg-white"
                          >
                            {Object.keys(SVG_ITEM_CATEGORIES).map((c) => (
                              <option key={c} value={c}>{SVG_ITEM_CATEGORIES[c].name}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-2">
                        {[
                          ['svg-f-x', 'X', 'x', Math.round(one.x)],
                          ['svg-f-y', 'Y', 'y', Math.round(one.y)],
                          ['svg-f-w', 'กว้าง', 'w', Math.round(one.w)],
                          ['svg-f-h', 'สูง', 'h', Math.round(one.h)],
                        ].map(([id, label, field, val]) => (
                          <div key={id}>
                            <label htmlFor={id} className="block text-xs font-medium text-neutral-600 mb-1">
                              {label}
                            </label>
                            <input
                              id={id}
                              type="number"
                              value={val}
                              onChange={(e) => updateSelectedItem({ [field]: Number(e.target.value) || 0 })}
                              className="w-full px-2 py-1.5 text-sm rounded-xl border border-neutral-200 bg-white"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-neutral-100 space-y-2">
                        <label htmlFor="svg-f-rot" className="block text-sm font-medium text-neutral-700">
                          หมุนอาคาร ({one.rot || 0}°)
                        </label>
                        <input
                          id="svg-f-rot"
                          type="range"
                          min={-180}
                          max={180}
                          step={1}
                          value={one.rot || 0}
                          onChange={(e) => updateSelectedItem({ rot: Number(e.target.value) })}
                          className="w-full accent-emerald-600"
                        />
                        <div className="grid grid-cols-4 gap-1.5">
                          {[-90, -45, 45, 90].map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => updateSelectedItem({ rot: ((((Number(one.rot) || 0) + d) + 540) % 360) - 180 }, true)}
                              className="py-1.5 rounded-lg border border-neutral-200 text-xs font-medium hover:bg-neutral-50 cursor-pointer"
                            >
                              {d > 0 ? `+${d}°` : `${d}°`}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-neutral-100 space-y-2">
                        <label htmlFor="svg-f-trot" className="block text-sm font-medium text-neutral-700">
                          หมุนตัวอักษร (เว้นว่าง = อัตโนมัติ)
                        </label>
                        <div className="grid grid-cols-2 gap-2 items-center">
                          <input
                            id="svg-f-trot"
                            type="number"
                            value={one.trot ?? ''}
                            placeholder="อัตโนมัติ"
                            onChange={(e) => updateSelectedItem({ trot: e.target.value })}
                            className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200 bg-white"
                          />
                          <input
                            type="range"
                            min={-180}
                            max={180}
                            value={
                              one.trot === '' || one.trot == null
                                ? getTextAngle(one, one.type === 'road' ? one.h > one.w : one.h > one.w * 1.6 && one.w < 90)
                                : Number(one.trot)
                            }
                            onChange={(e) => updateSelectedItem({ trot: String(e.target.value) })}
                            className="w-full accent-emerald-600"
                            aria-label="แถบหมุนตัวอักษร"
                          />
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {[
                            ['', 'อัตโนมัติ'],
                            ['0', '0°'],
                            ['-90', 'ตั้ง ↑'],
                            ['90', 'ตั้ง ↓'],
                          ].map(([val, lbl]) => (
                            <button
                              key={lbl}
                              type="button"
                              onClick={() => updateSelectedItem({ trot: val }, true)}
                              className="py-1.5 rounded-lg border border-neutral-200 text-xs font-medium hover:bg-neutral-50 cursor-pointer"
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-neutral-100 space-y-2">
                        <div className="flex items-center justify-between text-xs text-neutral-500">
                          <span className="font-medium text-neutral-700 text-sm">ลำดับชั้น (ซ้อนทับ)</span>
                          <span>
                            ชั้น {items.findIndex((x) => x.id === one.id) + 1} / {items.length}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={items.findIndex((x) => x.id === one.id) >= items.length - 1}
                            onClick={() => handleMoveLayer(one.id, 'forward')}
                            className="py-1.5 px-2.5 rounded-xl border border-neutral-200 text-sm font-medium hover:bg-neutral-50 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <ArrowUp className="w-4 h-4" />
                            <span>ขยับขึ้น 1 ชั้น</span>
                          </button>
                          <button
                            type="button"
                            disabled={items.findIndex((x) => x.id === one.id) <= 0}
                            onClick={() => handleMoveLayer(one.id, 'backward')}
                            className="py-1.5 px-2.5 rounded-xl border border-neutral-200 text-sm font-medium hover:bg-neutral-50 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <ArrowDown className="w-4 h-4" />
                            <span>ขยับลง 1 ชั้น</span>
                          </button>
                          <button
                            type="button"
                            disabled={items.findIndex((x) => x.id === one.id) >= items.length - 1}
                            onClick={() => handleMoveLayer(one.id, 'front')}
                            className="py-1.5 px-2.5 rounded-xl border border-neutral-200 text-sm font-medium hover:bg-neutral-50 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <BringToFront className="w-4 h-4" />
                            <span>ไว้หน้าสุด</span>
                          </button>
                          <button
                            type="button"
                            disabled={items.findIndex((x) => x.id === one.id) <= 0}
                            onClick={() => handleMoveLayer(one.id, 'back')}
                            className="py-1.5 px-2.5 rounded-xl border border-neutral-200 text-sm font-medium hover:bg-neutral-50 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <SendToBack className="w-4 h-4" />
                            <span>ไว้หลังสุด</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                      เลือกอยู่ {selIds.length} รายการ — ใช้แท็บ &quot;จัดแนว&quot; หรือปุ่มด้านล่างเพื่อจัดการพร้อมกัน
                    </div>
                  )}

                  {selIds.length > 0 && (
                    <div className="space-y-2 pt-3 border-t border-neutral-100">
                      {selItems.some((it) => it.locked) && (
                        <div className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-center gap-2">
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {selItems.every((it) => it.locked)
                              ? 'วัตถุที่เลือกล็อกอยู่ — ปลดล็อกก่อนลาก ย่อขยาย หรือลบ'
                              : 'มีวัตถุบางรายการที่ล็อกอยู่'}
                          </span>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={handleToggleLockSelected}
                        className={`w-full py-2 px-3 rounded-xl border text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer transition ${
                          selItems.every((it) => it.locked)
                            ? 'bg-slate-700 border-slate-700 text-white hover:bg-slate-800'
                            : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                        }`}
                      >
                        {selItems.every((it) => it.locked) ? (
                          <>
                            <Unlock className="w-4 h-4" />
                            <span>ปลดล็อกวัตถุ</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-4 h-4" />
                            <span>ล็อกวัตถุไม่ให้ขยับ/ลบ</span>
                          </>
                        )}
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={handleDuplicate}
                          className="py-2 px-3 rounded-xl bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Copy className="w-4 h-4" />
                          <span>ทำสำเนา</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDeleteSelected}
                          className="py-2 px-3 rounded-xl bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>ลบที่เลือก</span>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* TAB: ALIGN & ROTATE */}
              {panelTab === 'align' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
                      <input type="checkbox" checked={guidesOn} onChange={(e) => setGuidesOn(e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                      <span>เส้นช่วยจัดแนว (Snap Guides)</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
                      <input type="checkbox" checked={gridOn} onChange={(e) => setGridOn(e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                      <span>ตารางช่วยวาง (ขยับทีละ 10)</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
                      <input type="checkbox" checked={marqOn} onChange={(e) => setMarqOn(e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                      <span>ลากกรอบเลือกหลายรายการ</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button type="button" onClick={handleSelectAll} className="py-1.5 rounded-xl border border-neutral-200 text-sm font-medium hover:bg-neutral-50 cursor-pointer">
                        เลือกทั้งหมด
                      </button>
                      <button type="button" onClick={() => selectIds([])} className="py-1.5 rounded-xl border border-neutral-200 text-sm font-medium hover:bg-neutral-50 cursor-pointer">
                        ยกเลิกเลือก
                      </button>
                    </div>
                  </div>

                  {/* Rotate Whole Map */}
                  <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-neutral-900">หมุนทั้งผัง</h4>
                      <span className="text-xs text-neutral-500">
                        {selIds.length > 1 ? `เฉพาะ ${selIds.length} รายการ` : 'ทุกรายการ'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button type="button" onClick={() => handleMapRotate(-90)} className="py-2 rounded-lg bg-white border border-neutral-200 text-xs font-medium flex flex-col items-center gap-1 hover:bg-neutral-50 cursor-pointer">
                        <RotateCcw className="w-4 h-4 text-neutral-700" />
                        <span>ซ้าย 90°</span>
                      </button>
                      <button type="button" onClick={() => handleMapRotate(90)} className="py-2 rounded-lg bg-white border border-neutral-200 text-xs font-medium flex flex-col items-center gap-1 hover:bg-neutral-50 cursor-pointer">
                        <RotateCw className="w-4 h-4 text-neutral-700" />
                        <span>ขวา 90°</span>
                      </button>
                      <button type="button" onClick={() => handleMapRotate(180)} className="py-2 rounded-lg bg-white border border-neutral-200 text-xs font-medium flex flex-col items-center gap-1 hover:bg-neutral-50 cursor-pointer">
                        <RotateCw className="w-4 h-4 text-neutral-700" />
                        <span>กลับ 180°</span>
                      </button>
                    </div>
                    <div className="flex gap-2 items-end">
                      <div className="flex-1">
                        <label htmlFor="svg-mr-deg" className="block text-xs text-neutral-600 mb-1">องศา (+ ขวา / − ซ้าย)</label>
                        <input
                          id="svg-mr-deg"
                          type="number"
                          value={mrDeg}
                          onChange={(e) => setMrDeg(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-neutral-200 bg-white"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleMapRotate(mrDeg)}
                        className="px-3 py-1.5 rounded-lg bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800 cursor-pointer"
                      >
                        หมุน
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRotMode((r) => !r)}
                      className={`w-full py-2 rounded-xl text-sm font-medium border cursor-pointer transition ${
                        rotMode
                          ? 'bg-amber-500 border-amber-600 text-neutral-900 font-semibold'
                          : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                      }`}
                    >
                      {rotMode ? 'กำลังหมุนด้วยเมาส์ (กดอีกครั้ง/Esc เพื่อหยุด)' : 'หมุนด้วยเมาส์ (กด R)'}
                    </button>
                  </div>

                  {/* Align Grid */}
                  <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-neutral-900">จัดแนว</h4>
                      <span className="text-xs text-neutral-500">
                        {selIds.length > 1 ? `เลือก ${selIds.length} รายการ` : selIds.length === 1 ? 'เทียบขอบผัง' : 'ยังไม่เลือก'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        ['left', 'ชิดซ้าย', AlignLeft, selIds.length < 1],
                        ['hcenter', 'กึ่งกลาง', AlignCenterHorizontal, selIds.length < 1],
                        ['right', 'ชิดขวา', AlignRight, selIds.length < 1],
                        ['top', 'ชิดบน', AlignStartVertical, selIds.length < 1],
                        ['vcenter', 'กลางตั้ง', AlignCenterVertical, selIds.length < 1],
                        ['bottom', 'ชิดล่าง', AlignEndVertical, selIds.length < 1],
                        ['distH', 'ห่างเท่า ↔', Columns3, selIds.length < 3],
                        ['distV', 'ห่างเท่า ↕', Rows3, selIds.length < 3],
                        ['rot0', 'ตั้งตรง 0°', Maximize2, selIds.length < 1],
                      ].map(([mode, lbl, Icon, disabled]) => (
                        <button
                          key={mode}
                          type="button"
                          disabled={disabled}
                          onClick={() => handleAlign(mode)}
                          className="py-2 px-1 rounded-lg bg-white border border-neutral-200 text-xs font-medium text-neutral-700 hover:bg-neutral-100 flex flex-col items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Icon className="w-4 h-4 text-emerald-700" />
                          <span>{lbl}</span>
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={selIds.length < 2}
                        onClick={() => handleAlign('sameW')}
                        className="py-1.5 rounded-lg bg-white border border-neutral-200 text-xs font-medium hover:bg-neutral-100 cursor-pointer disabled:opacity-40"
                      >
                        กว้างเท่ากัน
                      </button>
                      <button
                        type="button"
                        disabled={selIds.length < 2}
                        onClick={() => handleAlign('sameH')}
                        className="py-1.5 rounded-lg bg-white border border-neutral-200 text-xs font-medium hover:bg-neutral-100 cursor-pointer disabled:opacity-40"
                      >
                        สูงเท่ากัน
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: PLAN SETTINGS */}
              {panelTab === 'plan' && (
                <div className="space-y-3">
                  <div>
                    <label htmlFor="svg-p-name" className="block text-sm font-medium text-neutral-700 mb-1">
                      ชื่อผัง (แสดงในกล่องเลือกผัง)
                    </label>
                    <input
                      id="svg-p-name"
                      value={activePlan?.name || ''}
                      onChange={(e) => updateActivePlan((p) => ({ ...p, name: e.target.value }))}
                      className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200 bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="svg-s-heading" className="block text-sm font-medium text-neutral-700 mb-1">หัวเรื่อง</label>
                    <input
                      id="svg-s-heading"
                      value={settings.heading || ''}
                      onChange={(e) => setPlanSettings({ heading: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200 bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="svg-s-school" className="block text-sm font-medium text-neutral-700 mb-1">ชื่อโรงเรียน</label>
                    <input
                      id="svg-s-school"
                      value={settings.schoolName || ''}
                      onChange={(e) => setPlanSettings({ schoolName: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200 bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="svg-s-office" className="block text-sm font-medium text-neutral-700 mb-1">สังกัด</label>
                    <input
                      id="svg-s-office"
                      value={settings.office || ''}
                      onChange={(e) => setPlanSettings({ office: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200 bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="svg-s-angle" className="block text-sm font-medium text-neutral-700 mb-1">มุมทิศเหนือ (°)</label>
                      <input
                        id="svg-s-angle"
                        type="number"
                        step={15}
                        value={compassAngle}
                        onChange={(e) => {
                          const angle = Number(e.target.value) || 0;
                          setPlanSettings({ compassAngle: angle });
                          setItems((prev) =>
                            prev.map((it) => (it.type === 'compass' ? { ...it, rot: angle } : it))
                          );
                        }}
                        className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200 bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="svg-s-cnote" className="block text-sm font-medium text-neutral-700 mb-1">ข้อความทิศ</label>
                      <input
                        id="svg-s-cnote"
                        value={settings.compassNote || ''}
                        onChange={(e) => setPlanSettings({ compassNote: e.target.value })}
                        className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200 bg-white"
                      />
                    </div>
                  </div>

                  <AdminImagePickerField
                    label="ตราโรงเรียน (เว้นว่าง = ใช้โลโก้โรงเรียนในระบบ)"
                    value={settings.logoUrl || ''}
                    onChange={(url) => setPlanSettings({ logoUrl: url })}
                    token={token}
                    mediaList={mediaList}
                    onMediaUploaded={onMediaUploaded}
                    showNotification={showNotification}
                    previewShape="square"
                  />

                  <div className="pt-3 border-t border-neutral-100 space-y-2">
                    <button
                      type="button"
                      onClick={handleApplyTemplate}
                      className="w-full py-2 px-3 rounded-xl border border-neutral-200 text-sm font-medium text-neutral-700 hover:bg-neutral-50 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <LayoutTemplate className="w-4 h-4" />
                      <span>แทนด้วยผังตัวอย่าง</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDeletePlan}
                      disabled={svgPlans.length <= 1}
                      className="w-full py-2 px-3 rounded-xl bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>ลบผังนี้</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Create New Plan Modal */}
      {newPlanOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 w-full max-w-md shadow-xl space-y-4">
            <h4 className="text-base font-bold text-neutral-900">สร้างผังใหม่</h4>
            <p className="text-sm text-neutral-600">
              ผังเดิมจะยังอยู่ครบ ผังใหม่จะถูกเพิ่มเข้าไปในกล่องเลือกผัง
            </p>
            <div>
              <label htmlFor="svg-new-plan-name" className="block text-sm font-medium text-neutral-700 mb-1">
                ชื่อผัง
              </label>
              <input
                id="svg-new-plan-name"
                value={newPlanName}
                onChange={(e) => setNewPlanName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateNewPlan()}
                placeholder="เช่น ผังโรงเรียน ปี 2570"
                className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-200"
                autoFocus
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={newPlanCopyHeader}
                onChange={(e) => setNewPlanCopyHeader(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
              <span>ใช้หัวกระดาษเดิม (ชื่อโรงเรียน สังกัด ตรา)</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={newPlanTemplate}
                onChange={(e) => setNewPlanTemplate(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
              <span>เริ่มจากผังตัวอย่างสมบูรณ์ (ไม่ติ๊ก = หน้าว่าง)</span>
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewPlanOpen(false)}
                className="flex-1 py-2 rounded-xl border border-neutral-200 text-sm font-medium hover:bg-neutral-50 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleCreateNewPlan}
                className="flex-1 py-2 rounded-xl bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 cursor-pointer"
              >
                สร้างผัง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Preset Modal */}
      {presetModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl space-y-4">
            <h4 className="text-base font-bold text-neutral-900">สร้างรายการของฉัน</h4>
            <div>
              <label htmlFor="svg-preset-name" className="block text-sm font-medium text-neutral-700 mb-1">
                ชื่อรายการ (ใส่ | เพื่อขึ้นบรรทัดใหม่)
              </label>
              <input
                id="svg-preset-name"
                value={presetDraft.name}
                onChange={(e) => setPresetDraft((d) => ({ ...d, name: e.target.value }))}
                placeholder="เช่น ห้องพยาบาล"
                className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-200"
                autoFocus
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-neutral-700 mb-1.5">เลือกไอคอน</span>
              <div className="grid grid-cols-4 gap-1.5 max-h-52 overflow-y-auto p-2 border border-neutral-200 rounded-xl">
                {Object.keys(SVG_ITEM_TYPES)
                  .filter((t) => t !== 'compass')
                  .map((t) => {
                    const active = presetDraft.type === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          const d = SVG_ITEM_DEFAULTS[t];
                          setPresetDraft((prev) => ({
                            ...prev,
                            type: t,
                            color: toHex(d.color),
                            w: d.w,
                            h: d.h,
                            cat: d.cat,
                            name: !prev.name.trim() && t !== 'image' ? d.name : prev.name,
                          }));
                        }}
                        className={`flex flex-col items-center gap-1 p-1.5 rounded-xl border text-center cursor-pointer ${
                          active ? 'border-amber-600 bg-amber-50 ring-1 ring-amber-500/30' : 'border-neutral-200 hover:bg-neutral-50'
                        }`}
                      >
                        <PaletteIcon type={t} color={active ? presetDraft.color : undefined} img={t === 'image' ? presetDraft.img : ''} />
                        <span className="text-[11px] leading-tight line-clamp-2">{SVG_ITEM_TYPES[t]}</span>
                      </button>
                    );
                  })}
              </div>
            </div>

            {presetDraft.type === 'image' && (
              <AdminImagePickerField
                label="รูปไอคอนของฉัน (เลือกจากคลังสื่อหรืออัปโหลด)"
                value={presetDraft.img}
                onChange={(url) => setPresetDraft((d) => ({ ...d, img: url }))}
                token={token}
                mediaList={mediaList}
                onMediaUploaded={onMediaUploaded}
                showNotification={showNotification}
                previewShape="square"
              />
            )}

            <div className="grid grid-cols-3 gap-2.5 items-end">
              <ColorPicker
                id="svg-preset-color"
                label="สี"
                value={presetDraft.color}
                onChange={(hex) => setPresetDraft((d) => ({ ...d, color: hex }))}
              />
              <div>
                <label htmlFor="svg-preset-w" className="block text-sm font-medium text-neutral-700 mb-1">กว้าง</label>
                <input
                  id="svg-preset-w"
                  type="number"
                  min={6}
                  value={presetDraft.w}
                  onChange={(e) => setPresetDraft((d) => ({ ...d, w: Number(e.target.value) || 6 }))}
                  className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200"
                />
              </div>
              <div>
                <label htmlFor="svg-preset-h" className="block text-sm font-medium text-neutral-700 mb-1">สูง</label>
                <input
                  id="svg-preset-h"
                  type="number"
                  min={6}
                  value={presetDraft.h}
                  onChange={(e) => setPresetDraft((d) => ({ ...d, h: Number(e.target.value) || 6 }))}
                  className="w-full px-3 py-1.5 text-sm rounded-xl border border-neutral-200"
                />
              </div>
            </div>

            <div>
              <label htmlFor="svg-preset-cat" className="block text-sm font-medium text-neutral-700 mb-1">หมวดหมู่</label>
              <select
                id="svg-preset-cat"
                value={presetDraft.cat}
                onChange={(e) => setPresetDraft((d) => ({ ...d, cat: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-200 bg-white"
              >
                {Object.keys(SVG_ITEM_CATEGORIES).map((c) => (
                  <option key={c} value={c}>{SVG_ITEM_CATEGORIES[c].name}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPresetModalOpen(false)}
                className="flex-1 py-2 rounded-xl border border-neutral-200 text-sm font-medium hover:bg-neutral-50 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleSavePresetDraft}
                className="flex-1 py-2 rounded-xl bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 cursor-pointer"
              >
                เพิ่มในรายการของฉัน
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDialog}
    </div>
  );
}
