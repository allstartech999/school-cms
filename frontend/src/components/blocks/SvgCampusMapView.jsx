import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Download,
  Printer,
  Box,
  Layers,
  RotateCw,
} from 'lucide-react';
import {
  SVG_MAP_BASE,
  buildLegendGroups,
  driveImgUrl,
  exportSvgPlanToPng,
  getCompassAngle,
  getContentAspect,
  getFitBox,
  getItemLabelSvg,
  getItemShapeSvg,
  getSvgDefsMarkup,
  printSvgPlanA4,
  SYMBOL_LEGEND_ROWS,
} from '../../utils/svgMapEngine';
import { buildIsoScene } from '../../utils/svgIsoEngine';

export default function SvgCampusMapView({
  plan,
  fallbackLogoUrl = '',
  selectedId = null,
  onSelectItem,
  showPaperHeader = true,
  heightClass = 'min-h-[240px] sm:min-h-[360px] lg:min-h-[420px]',
}) {
  const items = useMemo(() => plan?.items || [], [plan?.items]);
  const settings = plan?.settings || {};
  const svgRef = useRef(null);
  const pointersRef = useRef({});
  const dragRef = useRef(null);
  const pinchRef = useRef(null);
  const viewRef = useRef(null);
  const animFrameRef = useRef(null);
  const lastCenteredKeyRef = useRef(null);

  const [projection, setProjection] = useState('2d'); // '2d' | 'iso'
  const [isoAngle, setIsoAngle] = useState(0); // 0, 90, 180, 270
  const [view, setView] = useState(() => getFitBox(items));
  const [panning, setPanning] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [includeDetails, setIncludeDetails] = useState(true);

  viewRef.current = view;

  const stopAnimation = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  }, []);

  const animateViewTo = useCallback((target, duration = 450) => {
    stopAnimation();
    const from = viewRef.current || target;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    const closeEnough =
      Math.abs(from.x - target.x) < 0.5 &&
      Math.abs(from.y - target.y) < 0.5 &&
      Math.abs(from.w - target.w) < 0.5 &&
      Math.abs(from.h - target.h) < 0.5;

    if (prefersReduced || closeEnough || duration <= 0) {
      setView(target);
      return;
    }

    const startTime = performance.now();
    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const ease = 1 - Math.pow(1 - t, 3); // ease-out cubic
      setView({
        x: from.x + (target.x - from.x) * ease,
        y: from.y + (target.y - from.y) * ease,
        w: from.w + (target.w - from.w) * ease,
        h: from.h + (target.h - from.h) * ease,
      });
      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        animFrameRef.current = null;
      }
    };
    animFrameRef.current = requestAnimationFrame(step);
  }, [stopAnimation]);

  useEffect(() => () => stopAnimation(), [stopAnimation]);

  const isoScene = useMemo(
    () => (projection === 'iso' ? buildIsoScene(plan, selectedId, isoAngle) : null),
    [projection, plan, selectedId, isoAngle]
  );

  const fitBox = useMemo(
    () => (projection === 'iso' && isoScene ? isoScene.viewBox : getFitBox(items)),
    [projection, isoScene, items]
  );
  const aspect = useMemo(
    () => (projection === 'iso' && isoScene ? isoScene.aspect : getContentAspect(items)),
    [projection, isoScene, items]
  );
  const legend = useMemo(() => buildLegendGroups(items), [items]);
  const compassAngle = useMemo(
    () => getCompassAngle(items, settings.compassAngle),
    [items, settings.compassAngle]
  );

  const symbolsUsed = useMemo(() => {
    const used = {};
    items.forEach((it) => { used[it.type] = true; });
    return SYMBOL_LEGEND_ROWS.filter((r) => used[r[0]] || r[0] === 'gable' || r[0] === 'roof');
  }, [items]);

  // Refit whenever switching plans, projection, or isometric angle
  useEffect(() => {
    stopAnimation();
    if (projection === 'iso' && isoScene) {
      setView(isoScene.viewBox);
    } else {
      setView(getFitBox(plan?.items || []));
    }
    // Skip immediate auto-center for the current selection right after switching plan/projection
    lastCenteredKeyRef.current = selectedId ? `${plan?.id || ''}:${projection}:${isoAngle}:${selectedId}` : null;
  }, [plan?.id, projection, isoAngle]); // eslint-disable-line react-hooks/exhaustive-deps

  const zoomPct = Math.round((fitBox.w / (view.w || fitBox.w)) * 100);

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
    return rect.width ? view.w / rect.width : 1;
  }, [view.w]);

  const zoomAt = useCallback((px, py, factor) => {
    stopAnimation();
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
  }, [fitBox.w, stopAnimation]);

  const zoomCenter = useCallback((factor) => {
    zoomAt(view.x + view.w / 2, view.y + view.h / 2, factor);
  }, [view, zoomAt]);

  const fitView = useCallback(() => {
    if (projection === 'iso' && isoScene) {
      animateViewTo(isoScene.viewBox, 380);
    } else {
      animateViewTo(getFitBox(items), 380);
    }
  }, [projection, isoScene, items, animateViewTo]);

  // Smoothly pan (and gently zoom if zoomed far out) to center the selected building
  useEffect(() => {
    if (!selectedId) {
      lastCenteredKeyRef.current = null;
      return;
    }
    const key = `${plan?.id || ''}:${projection}:${isoAngle}:${selectedId}`;
    if (lastCenteredKeyRef.current === null) {
      // Keep the full campus overview on initial mount
      lastCenteredKeyRef.current = key;
      return;
    }
    if (lastCenteredKeyRef.current === key) return;
    lastCenteredKeyRef.current = key;

    const current = viewRef.current || fitBox;
    const ratio = (current.h && current.w) ? current.h / current.w : (fitBox.h / (fitBox.w || 1));

    let cx = null;
    let cy = null;
    let itemW = 0;
    let itemH = 0;

    if (projection === 'iso') {
      const svg = svgRef.current;
      if (svg) {
        const safeId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(String(selectedId)) : String(selectedId).replace(/"/g, '\\"');
        const el = svg.querySelector(`[data-svg-item-id="${safeId}"]`);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 || rect.height > 0) {
            const pCenter = svgPt(rect.left + rect.width / 2, rect.top + rect.height / 2);
            const pTL = svgPt(rect.left, rect.top);
            const pBR = svgPt(rect.right, rect.bottom);
            cx = pCenter.x;
            cy = pCenter.y;
            itemW = Math.abs(pBR.x - pTL.x);
            itemH = Math.abs(pBR.y - pTL.y);
          }
        }
      }
    } else {
      const found = items.find((it) => it.id === selectedId);
      if (found) {
        cx = Number(found.x) + Number(found.w) / 2;
        cy = Number(found.y) + Number(found.h) / 2;
        itemW = Math.abs(Number(found.w) || 0);
        itemH = Math.abs(Number(found.h) || 0);
      }
    }

    if (cx == null || cy == null || Number.isNaN(cx) || Number.isNaN(cy)) return;

    // Gentle zoom when currently showing almost the entire map; preserve zoom if already zoomed in
    let targetW = current.w;
    if (current.w > fitBox.w * 0.72) {
      const comfortableSpan = Math.max(itemW * 2.4, (itemH / (ratio || 1)) * 2.4, fitBox.w * 0.58);
      targetW = Math.min(current.w, comfortableSpan);
    }
    const minW = SVG_MAP_BASE.w / 8;
    targetW = Math.max(minW, targetW);
    const targetH = targetW * ratio;

    animateViewTo(
      {
        x: cx - targetW / 2,
        y: cy - targetH / 2,
        w: targetW,
        h: targetH,
      },
      460
    );
  }, [selectedId, plan?.id, projection, isoAngle, items, fitBox, svgPt, animateViewTo]);

  const zoomAtRef = useRef(zoomAt);
  zoomAtRef.current = zoomAt;

  // Attach native non-passive wheel listener so zooming does not scroll the page
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const onWheelNative = (e) => {
      e.preventDefault();
      const p = svgPt(e.clientX, e.clientY);
      zoomAtRef.current(p.x, p.y, Math.pow(1.0015, -e.deltaY));
    };
    svg.addEventListener('wheel', onWheelNative, { passive: false });
    return () => svg.removeEventListener('wheel', onWheelNative);
  }, [svgPt]);

  const handlePointerDown = (e) => {
    stopAnimation();
    pointersRef.current[e.pointerId] = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const ids = Object.keys(pointersRef.current);
    if (ids.length === 2) {
      const a = pointersRef.current[ids[0]];
      const b = pointersRef.current[ids[1]];
      dragRef.current = null;
      pinchRef.current = {
        d: Math.hypot(a.x - b.x, a.y - b.y),
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2,
      };
      return;
    }
    const targetItem = e.target.closest('[data-svg-item-id]');
    dragRef.current = {
      cx: e.clientX,
      cy: e.clientY,
      moved: false,
      itemId: targetItem ? targetItem.getAttribute('data-svg-item-id') : null,
    };
    setPanning(true);
  };

  const handlePointerMove = (e) => {
    const prev = pointersRef.current[e.pointerId];
    if (!prev) return;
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
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    if (Math.abs(e.clientX - D.cx) + Math.abs(e.clientY - D.cy) > 5) D.moved = true;
    const u = unitsPerPx();
    setView((v) => ({ ...v, x: v.x - dx * u, y: v.y - dy * u }));
  };

  const handlePointerUp = (e) => {
    delete pointersRef.current[e.pointerId];
    if (Object.keys(pointersRef.current).length < 2) pinchRef.current = null;
    const D = dragRef.current;
    dragRef.current = null;
    setPanning(false);
    if (D && !D.moved && D.itemId && onSelectItem) {
      const found = items.find((it) => it.id === D.itemId);
      if (found) onSelectItem(found);
    }
  };

  const handleDownloadPng = async () => {
    try {
      setExporting(true);
      const baseName = plan?.name || settings.schoolName || 'แผนผังโรงเรียน';
      const fileLabel = includeDetails ? `${baseName}-รายละเอียด` : baseName;
      if (projection === 'iso') {
        const cleanIso = buildIsoScene(plan, null, isoAngle);
        await exportSvgPlanToPng(items, `${fileLabel}-2.5D`, {
          isoScene: cleanIso,
          isoAngle,
          includeDetails,
          plan,
          fallbackLogoUrl,
          dpi: 600,
        });
      } else {
        await exportSvgPlanToPng(items, fileLabel, {
          includeDetails,
          plan,
          fallbackLogoUrl,
          dpi: 600,
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = () => {
    if (projection === 'iso') {
      const cleanIso = buildIsoScene(plan, null, isoAngle);
      printSvgPlanA4(plan, fallbackLogoUrl, {
        isoScene: cleanIso,
        isoAngle,
        includeDetails,
      });
    } else {
      printSvgPlanA4(plan, fallbackLogoUrl, { includeDetails });
    }
  };

  const itemsMarkup = useMemo(
    () =>
      items
        .map((it) => {
          const tr = `translate(${it.x} ${it.y})${it.rot ? ` rotate(${it.rot} ${it.w / 2} ${it.h / 2})` : ''}`;
          const active = selectedId === it.id;
          return `<g data-svg-item-id="${it.id}" transform="${tr}" style="cursor:pointer">` +
            getItemShapeSvg(it) +
            (active
              ? `<rect x="-3" y="-3" width="${it.w + 6}" height="${it.h + 6}" fill="none" stroke="#059669" stroke-width="3" stroke-dasharray="7 4" rx="2"/>`
              : '') +
            `<rect width="${it.w}" height="${it.h}" fill="transparent"/></g>`;
        })
        .join(''),
    [items, selectedId]
  );

  const labelsMarkup = useMemo(
    () => items.map((it) => getItemLabelSvg(it)).join(''),
    [items]
  );

  const defsMarkup = useMemo(() => getSvgDefsMarkup(), []);
  const logoSrc = driveImgUrl(settings.logoUrl || fallbackLogoUrl || '');

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 sm:px-4 py-2 sm:py-2.5 bg-slate-50 border-b border-slate-200">
        <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => zoomCenter(1 / 1.25)}
            className="p-2 sm:p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            title="ย่อ"
            aria-label="ย่อแผนผัง"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-slate-700 min-w-[42px] sm:min-w-[46px] text-center">
            {zoomPct}%
          </span>
          <button
            type="button"
            onClick={() => zoomCenter(1.25)}
            className="p-2 sm:p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            title="ขยาย"
            aria-label="ขยายแผนผัง"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={fitView}
            className="p-2 sm:px-2.5 sm:py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
            title="พอดีจอ"
            aria-label="ปรับพอดีจอ"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">พอดีจอ</span>
          </button>

          {/* 2D / 2.5D Isometric Switcher */}
          <div className="inline-flex items-center p-0.5 ml-0.5 sm:ml-1 rounded-lg bg-slate-200/80 border border-slate-200">
            <button
              type="button"
              onClick={() => setProjection('2d')}
              className={`px-2 py-1.5 sm:py-1 rounded-md text-xs font-semibold flex items-center gap-1 transition cursor-pointer ${
                projection === '2d'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="มุมมอง 2 มิติ (ด้านบน)"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>2D</span>
            </button>
            <button
              type="button"
              onClick={() => setProjection('iso')}
              className={`px-2 py-1.5 sm:py-1 rounded-md text-xs font-semibold flex items-center gap-1 transition cursor-pointer ${
                projection === 'iso'
                  ? 'bg-white text-emerald-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="มุมมอง 2.5D (Isometric)"
            >
              <Box className="w-3.5 h-3.5" />
              <span>2.5D</span>
            </button>
          </div>

          {projection === 'iso' && (
            <button
              type="button"
              onClick={() => setIsoAngle((a) => (a + 90) % 360)}
              className="p-2 sm:px-2 sm:py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
              title="หมุนมุมมอง 90°"
              aria-label="หมุนมุมมอง 90 องศา"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">หมุน {isoAngle}°</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <label
            htmlFor="public-svg-export-details"
            title="ติ๊กเพื่อรวมหัวแผนที่ ตราโรงเรียน ทิศ รายละเอียด และสัญลักษณ์ • ไม่ติ๊กเพื่อส่งออกเฉพาะแผนที่"
            className="hidden sm:flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer select-none"
          >
            <input
              id="public-svg-export-details"
              type="checkbox"
              checked={includeDetails}
              onChange={(e) => setIncludeDetails(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <span>รวมรายละเอียด</span>
          </label>
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={exporting}
            title="ดาวน์โหลดภาพ PNG ความละเอียดสูง 600 DPI"
            aria-label="ดาวน์โหลด PNG"
            className="p-2 sm:px-2.5 sm:py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{exporting ? 'กำลังสร้าง...' : 'ดาวน์โหลด PNG'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            aria-label="พิมพ์ หรือ PDF"
            className="p-2 sm:px-2.5 sm:py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">พิมพ์ / PDF</span>
          </button>
        </div>
      </div>

      {/* Optional Paper Header */}
      {showPaperHeader && (settings.heading || settings.schoolName || settings.office) && (
        <div className="px-3 py-2.5 sm:px-4 sm:py-3 border-b border-slate-100 grid grid-cols-[44px_minmax(0,1fr)_56px] sm:grid-cols-[72px_minmax(0,1fr)_90px] items-center gap-2 sm:gap-3">
          <div className="w-11 h-11 sm:w-16 sm:h-16 flex items-center justify-center overflow-hidden rounded-lg">
            {logoSrc ? (
              <img src={logoSrc} alt="ตราโรงเรียน" className="max-w-full max-h-full object-contain" />
            ) : (
              <div className="w-full h-full bg-amber-100 border border-amber-300 rounded-lg flex items-center justify-center text-[10px] font-bold text-amber-900 text-center px-1">
                ตราโรงเรียน
              </div>
            )}
          </div>
          <div className="text-center leading-tight min-w-0">
            <div className="text-sm sm:text-lg font-bold text-slate-900 truncate">
              {settings.heading || 'แผนผัง'}
            </div>
            {settings.schoolName && (
              <div className="text-xs sm:text-base font-bold text-slate-800 truncate">
                {settings.schoolName}
              </div>
            )}
            {settings.office && (
              <div className="text-[11px] sm:text-sm font-semibold text-slate-600 truncate">
                {settings.office}
              </div>
            )}
          </div>
          <div className="flex items-center justify-center gap-0.5 sm:gap-1">
            <svg width="34" height="34" viewBox="-55 -55 110 110" aria-hidden="true" className="sm:w-11 sm:h-11 shrink-0">
              <g transform={`rotate(${compassAngle})`}>
                <path d="M0 -50 L34 -10 L12 -10 L12 46 L-12 46 L-12 -10 L-34 -10 Z" fill="#111" />
              </g>
            </svg>
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-800 [writing-mode:vertical-rl] rotate-180">
              {settings.compassNote || 'ทิศเหนือ'}
            </span>
          </div>
        </div>
      )}

      {/* Interactive SVG Canvas */}
      <div
        className={`relative ${
          projection === 'iso'
            ? 'bg-gradient-to-b from-sky-50/70 via-white to-emerald-50/40'
            : 'bg-white'
        } ${heightClass} flex items-center justify-center p-2`}
      >
        <svg
          ref={svgRef}
          viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
          style={{ aspectRatio: String(aspect), touchAction: 'none' }}
          className={`w-full h-auto max-h-[60dvh] sm:max-h-[600px] block select-none ${panning ? 'cursor-grabbing' : 'cursor-grab'}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="img"
          aria-label={plan?.name || 'แผนผังโรงเรียน'}
        >
          <defs dangerouslySetInnerHTML={{ __html: defsMarkup }} />
          {projection === 'iso' && isoScene ? (
            <g dangerouslySetInnerHTML={{ __html: isoScene.bodyMarkup }} />
          ) : (
            <>
              <g dangerouslySetInnerHTML={{ __html: itemsMarkup }} />
              <g pointerEvents="none" dangerouslySetInnerHTML={{ __html: labelsMarkup }} />
            </>
          )}
        </svg>
      </div>

      <div className="px-3 sm:px-4 py-1.5 text-center text-[11px] text-slate-500 border-t border-slate-100 bg-slate-50/60">
        <span className="sm:hidden">ใช้นิ้วเลื่อน/ถ่างเพื่อซูม · แตะอาคารเพื่อดูรายละเอียด</span>
        <span className="hidden sm:inline">ลากพื้นที่ว่างเพื่อเลื่อนผัง · หมุนลูกกลิ้งเมาส์หรือใช้สองนิ้วเพื่อซูม · คลิกอาคารเพื่อดูรายละเอียด</span>
      </div>

      {/* Auto-numbered Legend & Symbols Footer */}
      {(legend.length > 0 || symbolsUsed.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 px-4 py-3 border-t border-slate-200 bg-slate-50/40">
          <div className="md:col-span-7">
            <h4 className="text-xs font-bold text-slate-800 mb-1.5">รายละเอียด</h4>
            {legend.length > 0 ? (
              <ol className={`text-xs text-slate-700 space-y-0.5 ${legend.length > 10 ? 'sm:columns-2 sm:gap-4' : ''}`}>
                {legend.map((g) => (
                  <li key={g.no} className="flex gap-1.5 break-inside-avoid">
                    <button
                      type="button"
                      onClick={() => {
                        const hit = items.find((it) => String(it.no).trim() === g.no);
                        if (hit && onSelectItem) onSelectItem(hit);
                      }}
                      className="text-left hover:text-emerald-700 cursor-pointer flex gap-1.5"
                    >
                      <span className="font-bold min-w-[20px]">{g.no}.</span>
                      <span>{g.text}</span>
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-xs text-slate-400">ยังไม่มีรายการที่ใส่หมายเลข</p>
            )}
          </div>
          <div className="md:col-span-5">
            <h4 className="text-xs font-bold text-slate-800 mb-1.5">สัญลักษณ์</h4>
            <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-700">
              {symbolsUsed.map((r) => (
                <div key={r[0]} className="flex items-center gap-1.5">
                  <svg
                    width={Math.min(28, r[2])}
                    height={Math.min(22, r[3])}
                    viewBox={`-2 -2 ${r[2] + 4} ${r[3] + 4}`}
                    aria-hidden="true"
                    className="shrink-0"
                    dangerouslySetInnerHTML={{
                      __html: getItemShapeSvg({ type: r[0], w: r[2], h: r[3], color: r[1] }),
                    }}
                  />
                  <span className="truncate">{r[4]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
