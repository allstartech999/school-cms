import React, { useRef, useState } from 'react';
import { RotateCcw, ZoomIn, ZoomOut, Eye, Box } from 'lucide-react';
import { getCategoryMeta } from '../../utils/campusMap';

function shadeHex(hex, amount = -20) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return '#cbd5e1';
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (full.length !== 6) return hex;
  const num = parseInt(full, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}

function BuildingPrism({ building, isSelected, onSelect, rotZ }) {
  const m = building.mesh3d || {};
  const cat = getCategoryMeta(building.category);
  const w = Math.max(24, Number(m.w) || 100);
  const d = Math.max(20, Number(m.d) || 50);
  const floors = Math.max(0, Math.min(10, Number(m.floors) || 0));
  const type = m.type || 'building';
  const x = Number(m.x) || 0;
  const z = Number(m.z) || 0;
  const rotY = Number(m.rotY) || 0;

  const baseColor = m.color || '#f8fafc';
  const roofColor = m.roofColor || cat.roof;
  const wallHeight =
    type === 'field' || type === 'garden'
      ? 2
      : type === 'flagpole'
      ? 8
      : Math.max(18, floors * 18 + 8);

  const frontBg = shadeHex(baseColor, -10);
  const backBg = shadeHex(baseColor, -26);
  const leftBg = shadeHex(baseColor, -20);
  const rightBg = shadeHex(baseColor, -34);

  const windowPattern =
    type === 'building' && floors > 0
      ? {
          backgroundImage:
            'repeating-linear-gradient(to right, rgba(30,64,175,0.22) 0 10px, transparent 10px 20px)',
          backgroundSize: '20px 8px',
        }
      : {};

  const handleClick = (e) => {
    e.stopPropagation();
    onSelect?.(building);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect?.(building);
        }
      }}
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: `${w}px`,
        height: `${d}px`,
        transform: `translate(-50%, -50%) translate3d(${x}px, ${z}px, 0px) rotateZ(${rotY}deg)`,
        transformStyle: 'preserve-3d',
        cursor: 'pointer',
      }}
      className="group outline-none"
      title={`${building.code}: ${building.name}`}
    >
      {/* Ground shadow */}
      <div
        style={{
          position: 'absolute',
          inset: '-4px',
          transform: 'translateZ(-1px)',
          borderRadius: type === 'field' || type === 'garden' ? '10px' : '6px',
          background: isSelected ? `${cat.color}55` : 'rgba(15, 23, 42, 0.18)',
          boxShadow: isSelected ? `0 0 0 3px ${cat.color}` : '0 4px 12px rgba(15, 23, 42, 0.18)',
          transition: 'all 180ms ease',
        }}
      />

      {/* Base / Ground surface for field or garden */}
      {type === 'field' ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: 'translateZ(2px)',
            background: baseColor,
            borderRadius: '8px',
            border: '2px solid rgba(255,255,255,0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: '88%',
              height: '80%',
              border: '2px solid rgba(255,255,255,0.8)',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: 0,
                bottom: 0,
                width: '2px',
                background: 'rgba(255,255,255,0.8)',
                transform: 'translateX(-50%)',
              }}
            />
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '9999px',
                border: '2px solid rgba(255,255,255,0.8)',
              }}
            />
          </div>
        </div>
      ) : type === 'garden' ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: 'translateZ(2px)',
            background: baseColor,
            borderRadius: '12px',
            border: '2px solid rgba(21,128,61,0.3)',
            transformStyle: 'preserve-3d',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: '18%',
              top: '25%',
              width: '18px',
              height: '18px',
              borderRadius: '9999px',
              background: '#15803d',
              transform: 'translateZ(10px)',
              boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: '20%',
              bottom: '22%',
              width: '22px',
              height: '22px',
              borderRadius: '9999px',
              background: '#166534',
              transform: 'translateZ(14px)',
              boxShadow: '0 4px 8px rgba(0,0,0,0.22)',
            }}
          />
        </div>
      ) : (
        <>
          {/* Front wall (+d/2) */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              bottom: 0,
              width: `${w}px`,
              height: `${wallHeight}px`,
              backgroundColor: frontBg,
              ...windowPattern,
              border: '1px solid rgba(15,23,42,0.12)',
              transformOrigin: 'bottom center',
              transform: `rotateX(-90deg)`,
            }}
          />
          {/* Back wall (-d/2) */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: `${w}px`,
              height: `${wallHeight}px`,
              backgroundColor: backBg,
              ...windowPattern,
              border: '1px solid rgba(15,23,42,0.12)',
              transformOrigin: 'top center',
              transform: `rotateX(90deg)`,
            }}
          />
          {/* Left wall (-w/2) */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: `${wallHeight}px`,
              height: `${d}px`,
              backgroundColor: leftBg,
              border: '1px solid rgba(15,23,42,0.12)',
              transformOrigin: 'left center',
              transform: `rotateY(-90deg)`,
            }}
          />
          {/* Right wall (+w/2) */}
          <div
            style={{
              position: 'absolute',
              right: 0,
              top: 0,
              width: `${wallHeight}px`,
              height: `${d}px`,
              backgroundColor: rightBg,
              border: '1px solid rgba(15,23,42,0.12)',
              transformOrigin: 'right center',
              transform: `rotateY(90deg)`,
            }}
          />
          {/* Roof */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: roofColor,
              backgroundImage:
                type === 'hall'
                  ? 'linear-gradient(to bottom, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.02) 50%, rgba(0,0,0,0.18) 100%)'
                  : 'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(0,0,0,0.12) 100%)',
              border: isSelected ? '2px solid #ffffff' : '1px solid rgba(255,255,255,0.35)',
              borderRadius: '3px',
              transform: `translateZ(${wallHeight}px)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '10px',
              letterSpacing: '0.02em',
              textShadow: '0 1px 2px rgba(0,0,0,0.45)',
              transformStyle: 'preserve-3d',
            }}
          >
            {type === 'flagpole' ? (
              <div
                style={{
                  position: 'relative',
                  width: '4px',
                  height: '4px',
                  transformStyle: 'preserve-3d',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    bottom: 0,
                    width: '4px',
                    height: '64px',
                    background: '#e2e8f0',
                    transformOrigin: 'bottom center',
                    transform: 'rotateX(-90deg)',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: '2px',
                      left: '4px',
                      width: '20px',
                      height: '13px',
                      background: 'linear-gradient(to bottom, #dc2626 0 20%, #fff 20% 40%, #1d4ed8 40% 60%, #fff 60% 80%, #dc2626 80% 100%)',
                      border: '1px solid rgba(0,0,0,0.1)',
                    }}
                  />
                </div>
              </div>
            ) : (
              <span
                style={{
                  transform: `rotateZ(${-rotY - rotZ}deg)`,
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none',
                  opacity: isSelected ? 1 : 0.9,
                  background: 'rgba(15,23,42,0.45)',
                  padding: '2px 6px',
                  borderRadius: '9999px',
                  backdropFilter: 'blur(2px)',
                }}
              >
                {building.code}
              </span>
            )}
          </div>
        </>
      )}

      {/* Floating badge above selected or hovered building */}
      {(type === 'field' || type === 'garden' || type === 'flagpole' || isSelected) && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: `translate(-50%, -50%) translateZ(${wallHeight + (type === 'flagpole' ? 68 : 24)}px) rotateZ(${-rotY - rotZ}deg) rotateX(-45deg)`,
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-bold shadow-md border"
            style={{
              backgroundColor: isSelected ? cat.color : 'rgba(255,255,255,0.95)',
              color: isSelected ? '#ffffff' : '#0f172a',
              borderColor: isSelected ? '#ffffff' : 'rgba(15,23,42,0.15)',
            }}
          >
            {building.code}
          </span>
        </div>
      )}
    </div>
  );
}

export default function CampusMap3DScene({
  buildings = [],
  gridSize = { width: 640, height: 460 },
  selectedId = null,
  onSelectBuilding,
  heightClass = 'h-[420px] sm:h-[500px]',
  showGrid = true,
}) {
  const [rotX, setRotX] = useState(54);
  const [rotZ, setRotZ] = useState(-32);
  const [zoom, setZoom] = useState(0.95);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origRotX: 54, origRotZ: -32 });

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origRotX: rotX,
      origRotZ: rotZ,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setRotZ(dragRef.current.origRotZ + dx * 0.45);
    setRotX(Math.max(0, Math.min(72, dragRef.current.origRotX - dy * 0.35)));
  };

  const handlePointerUp = (e) => {
    dragRef.current.active = false;
    setIsDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const handleWheel = (e) => {
    e.preventDefault();
    setZoom((prev) => Math.max(0.45, Math.min(1.8, Number((prev - e.deltaY * 0.0008).toFixed(2)))));
  };

  const resetCamera = () => {
    setRotX(54);
    setRotZ(-32);
    setZoom(0.95);
  };

  const setTopDown = () => {
    setRotX(0);
    setRotZ(0);
    setZoom(0.85);
  };

  const gw = Number(gridSize?.width) || 640;
  const gh = Number(gridSize?.height) || 460;

  return (
    <div
      className={`relative w-full ${heightClass} rounded-2xl overflow-hidden bg-gradient-to-b from-sky-50 via-slate-50 to-emerald-50/40 border border-slate-200 select-none touch-none cursor-grab active:cursor-grabbing`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
    >
      {/* Controls Overlay */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-xl p-1 shadow-sm">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))));
          }}
          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
          title="ซูมเข้า"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))));
          }}
          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
          title="ซูมออก"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <div className="w-px h-4 bg-slate-200" />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (rotX < 10) {
              resetCamera();
            } else {
              setTopDown();
            }
          }}
          className="px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-1 transition cursor-pointer"
          title="สลับมุมมอง 3D / มุมบน"
        >
          {rotX < 10 ? <Box className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          <span>{rotX < 10 ? '3D' : '2D'}</span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            resetCamera();
          }}
          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
          title="รีเซ็ตมุมกล้อง"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Hint */}
      <div className="absolute bottom-3 left-3 z-20 pointer-events-none px-2.5 py-1 rounded-full bg-white/85 backdrop-blur-sm border border-slate-200 text-[11px] text-slate-600 font-medium shadow-xs">
        ลากเพื่อหมุน 360° • เลื่อนลูกกลิ้งเพื่อซูม • คลิกที่อาคารเพื่อดูรายละเอียด
      </div>

      {/* 3D Viewport */}
      <div
        className="w-full h-full flex items-center justify-center"
        style={{ perspective: '1200px' }}
      >
        <div
          style={{
            position: 'relative',
            width: `${gw}px`,
            height: `${gh}px`,
            transformStyle: 'preserve-3d',
            transform: `scale(${zoom}) rotateX(${rotX}deg) rotateZ(${rotZ}deg)`,
            transition: isDragging ? 'none' : 'transform 220ms ease-out',
          }}
        >
          {/* Campus Ground Plate */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '20px',
              backgroundColor: '#ecfdf5',
              backgroundImage: showGrid
                ? 'linear-gradient(to right, rgba(16,185,129,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,185,129,0.14) 1px, transparent 1px)'
                : 'none',
              backgroundSize: '40px 40px',
              border: '3px solid #a7f3d0',
              boxShadow: '0 28px 60px rgba(15, 23, 42, 0.16), inset 0 0 0 1px rgba(255,255,255,0.6)',
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Subtle main walkway cross */}
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '6%',
                bottom: '6%',
                width: '28px',
                transform: 'translateX(-50%) translateZ(1px)',
                background: 'rgba(203, 213, 225, 0.55)',
                borderRadius: '8px',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '54%',
                left: '6%',
                right: '6%',
                height: '22px',
                transform: 'translateY(-50%) translateZ(1px)',
                background: 'rgba(203, 213, 225, 0.5)',
                borderRadius: '8px',
              }}
            />

            {/* Buildings */}
            {buildings.map((b) => (
              <BuildingPrism
                key={b.id}
                building={b}
                isSelected={selectedId === b.id}
                onSelect={onSelectBuilding}
                rotZ={rotZ}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
