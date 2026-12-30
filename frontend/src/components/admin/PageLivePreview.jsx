import React, { useEffect, useMemo, useState } from 'react';
import { Monitor, Tablet, Smartphone, X, RefreshCw, Radio } from 'lucide-react';
import BlockRenderer from '../BlockRenderer';
import {
  loadPreviewSnapshot,
  requestPreviewSnapshot,
  subscribePreviewChannel,
} from '../../utils/livePreview';
import { applySiteTemplate } from '../../utils/templates';

function formatSyncTime(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function PageLivePreview({ siteSettings }) {
  const channelId = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('channel') || '';
  }, []);

  const [snapshot, setSnapshot] = useState(() => (channelId ? loadPreviewSnapshot(channelId) : null));
  const [device, setDevice] = useState('desktop');
  const [flashSync, setFlashSync] = useState(false);

  useEffect(() => {
    if (!channelId) return undefined;

    const triggerFlash = () => {
      setFlashSync(true);
      window.setTimeout(() => setFlashSync(false), 600);
    };

    const unsubscribe = subscribePreviewChannel(channelId, {
      onUpdate: (payload) => {
        setSnapshot(payload);
        triggerFlash();
      },
    });

    // Ask any open editor tab for the latest unsaved draft immediately.
    requestPreviewSnapshot(channelId);

    return unsubscribe;
  }, [channelId]);

  const blocks = Array.isArray(snapshot?.blocks) ? snapshot.blocks : [];
  const mergedSettings = snapshot?.siteSettings
    ? { ...siteSettings, ...snapshot.siteSettings }
    : siteSettings;
  const pageTitle = snapshot?.title?.trim() || '';
  const isHomePreview = snapshot?.kind === 'home';
  const isFullBleed = Boolean(snapshot?.fullBleed || isHomePreview);
  const kindLabel =
    snapshot?.kind === 'post' ? 'ข่าวสาร' : isHomePreview ? 'หน้าแรก' : 'หน้าเพจ';

  useEffect(() => {
    if (mergedSettings?.site_template) {
      applySiteTemplate(mergedSettings.site_template, { persist: false });
    }
  }, [mergedSettings?.site_template]);

  useEffect(() => {
    if (pageTitle) {
      document.title = `ตัวอย่าง: ${pageTitle}`;
    } else {
      document.title = 'ตัวอย่างหน้าเว็บ (สด)';
    }
  }, [pageTitle]);

  const frameClass =
    device === 'mobile'
      ? 'max-w-[390px] mx-auto my-6 rounded-3xl border border-neutral-200 shadow-xl overflow-hidden bg-white'
      : device === 'tablet'
      ? 'max-w-[768px] mx-auto my-6 rounded-2xl border border-neutral-200 shadow-lg overflow-hidden bg-white'
      : 'w-full bg-white';

  return (
    <div className="min-h-screen flex flex-col bg-neutral-100">
      {/* Compact Sticky Preview Bar */}
      <header className="sticky top-0 z-50 bg-neutral-900/95 backdrop-blur-md text-white border-b border-white/10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                snapshot
                  ? flashSync
                    ? 'bg-emerald-500/30 text-emerald-200 border-emerald-400/60'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                  : 'bg-amber-500/15 text-amber-300 border-amber-400/30'
              }`}
            >
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>{snapshot ? 'ตัวอย่างสด' : 'รอข้อมูลจากหน้าแก้ไข'}</span>
            </span>

            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">
                {pageTitle ? `${kindLabel}: ${pageTitle}` : `ตัวอย่าง${kindLabel} (ยังไม่บันทึก)`}
              </div>
              {snapshot?.updatedAt && (
                <div className="text-xs text-neutral-400">
                  อัปเดตล่าสุด {formatSyncTime(snapshot.updatedAt)} • แก้ไขที่แท็บเดิมแล้วหน้านี้จะเปลี่ยนทันที
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-white/10 p-0.5 rounded-lg border border-white/10">
              {[
                { key: 'desktop', icon: Monitor, label: 'คอมพิวเตอร์' },
                { key: 'tablet', icon: Tablet, label: 'แท็บเล็ต' },
                { key: 'mobile', icon: Smartphone, label: 'มือถือ' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setDevice(item.key)}
                    title={item.label}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                      device === item.key
                        ? 'bg-white text-neutral-900 shadow-xs'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {channelId && (
              <button
                type="button"
                onClick={() => {
                  const latest = loadPreviewSnapshot(channelId);
                  if (latest) setSnapshot(latest);
                  requestPreviewSnapshot(channelId);
                }}
                title="ซิงก์ข้อมูลล่าสุด"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ซิงก์</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.close()}
              title="ปิดแท็บตัวอย่าง"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-red-500/80 text-white transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ปิด</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Live Rendered Content */}
      <main className={`flex-1 overflow-y-auto ${isFullBleed && device === 'desktop' ? 'px-0' : 'px-0 sm:px-4'}`}>
        {!snapshot ? (
          <div className="max-w-lg mx-auto my-20 p-8 rounded-2xl bg-white border border-neutral-200 shadow-sm text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <Radio className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-bold text-neutral-900">ยังไม่ได้รับข้อมูลสำหรับแสดงตัวอย่าง</h1>
            <p className="text-sm text-neutral-600 leading-relaxed">
              กรุณาเปิดหน้านี้ผ่านปุ่ม <strong>“เปิดตัวอย่างแท็บใหม่”</strong> ในหน้าแก้ไขหน้าเพจหรือข่าวสาร
              เพื่อให้ระบบส่งข้อมูลและอัปเดตให้แบบเรียลไทม์
            </p>
          </div>
        ) : (
          <div className={frameClass}>
            {pageTitle && !isHomePreview && (
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-4 border-b border-neutral-100">
                <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 leading-tight">
                  {pageTitle}
                </h1>
              </div>
            )}
            {blocks.length === 0 ? (
              <div className="py-24 text-center text-sm text-neutral-400">
                ยังไม่มีบล็อกเนื้อหาสำหรับแสดงตัวอย่าง
              </div>
            ) : (
              <div className="bg-white">
                <BlockRenderer
                  blocks={blocks}
                  siteSettings={mergedSettings}
                  fullBleed={isFullBleed}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
