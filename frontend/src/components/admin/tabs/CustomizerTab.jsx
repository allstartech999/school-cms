import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Blocks,
  Eye,
  EyeOff,
  LayoutTemplate,
  PanelRightClose,
  PanelRightOpen,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import VisualBlockEditor, { BLOCK_DEFS, getBlockSummary } from '../VisualBlockEditor';
import IntroAnimation, { INTRO_ANIMATION_STYLES, normalizeIntroAnimation } from '../../home/IntroAnimation';
import { useConfirmDialog } from '../ui/ConfirmDialog';
import { getTemplatePreset } from '../../../utils/templates';
import {
  HOMEPAGE_PRESETS,
  buildBlocksFromLegacyHomepageConfig,
  parseHomepageBlocks,
} from '../../../utils/homepageBlocks';

const BLOCK_DEF_MAP = Object.fromEntries(BLOCK_DEFS.map((d) => [d.type, d]));

export default function CustomizerTab({
  homepageConfig,
  setHomepageConfigState,
  siteSettings,
  savingHomepage,
  handleSaveHomepageConfig,
  isDirty = false,
  onReset,
  token,
  mediaList = [],
  onMediaUploaded,
  showNotification,
  linkTargets = [],
  onNavigateSchoolData,
}) {
  const { confirm, confirmDialog } = useConfirmDialog();
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [focusRequest, setFocusRequest] = useState(null);
  const [previewIntroVariant, setPreviewIntroVariant] = useState(null);
  const [previewIntroRunId, setPreviewIntroRunId] = useState(0);

  const activeTemplate = useMemo(
    () => getTemplatePreset(siteSettings?.site_template),
    [siteSettings?.site_template]
  );

  const parsedSavedBlocks = useMemo(
    () => parseHomepageBlocks(homepageConfig?.custom_blocks),
    [homepageConfig?.custom_blocks]
  );

  const isLegacyDraft =
    Boolean(homepageConfig) &&
    homepageConfig.layout_mode !== 'blocks' &&
    parsedSavedBlocks.length === 0;

  const legacyConvertedBlocks = useMemo(() => {
    if (!isLegacyDraft) return [];
    return buildBlocksFromLegacyHomepageConfig(homepageConfig, siteSettings, activeTemplate);
  }, [isLegacyDraft, homepageConfig, siteSettings, activeTemplate]);

  const activeBlocks = isLegacyDraft ? legacyConvertedBlocks : parsedSavedBlocks;
  const editorValue = useMemo(() => {
    if (!homepageConfig) return '[]';
    if (isLegacyDraft) return JSON.stringify(legacyConvertedBlocks);
    return homepageConfig.custom_blocks || '[]';
  }, [homepageConfig, isLegacyDraft, legacyConvertedBlocks]);

  const openIntroPreview = (variantId) => {
    setPreviewIntroVariant(variantId);
    setPreviewIntroRunId((n) => n + 1);
  };

  const commitBlocks = (nextBlocks) => {
    if (!homepageConfig) return;
    setHomepageConfigState({
      ...homepageConfig,
      layout_mode: 'blocks',
      custom_blocks: typeof nextBlocks === 'string' ? nextBlocks : JSON.stringify(nextBlocks),
    });
  };

  const handleMoveBlock = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= activeBlocks.length) return;
    const next = [...activeBlocks];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    commitBlocks(next);
    setFocusRequest({ index: target, nonce: Date.now(), openInspector: false });
  };

  const handleToggleBlockHidden = (idx) => {
    const next = activeBlocks.map((b, i) => {
      if (i !== idx) return b;
      const copy = { ...b };
      if (copy.hidden) delete copy.hidden;
      else copy.hidden = true;
      return copy;
    });
    commitBlocks(next);
  };

  const handleDeleteBlock = (idx) => {
    const next = activeBlocks.filter((_, i) => i !== idx);
    commitBlocks(next);
  };

  const handleApplyPreset = async (preset) => {
    if (!preset || !homepageConfig) return;
    if (activeBlocks.length > 0) {
      const ok = await confirm({
        title: `ใช้ชุดรูปแบบ “${preset.title}”?`,
        message: 'บล็อกหน้าแรกที่วางอยู่ตอนนี้จะถูกแทนที่ด้วยชุดรูปแบบที่เลือก คุณสามารถแก้ไขต่อหรือยกเลิกก่อนบันทึกได้',
        confirmLabel: 'ใช้ชุดรูปแบบนี้',
        cancelLabel: 'ยกเลิก',
        tone: preset.id === 'blank' ? 'danger' : 'primary',
      });
      if (!ok) return;
    }
    const nextBlocks = preset.buildBlocks(siteSettings);
    commitBlocks(nextBlocks);
    showNotification?.(`โหลดชุดรูปแบบ “${preset.title}” แล้ว อย่าลืมกดบันทึกหน้าแรก`);
  };

  const handleSaveClick = (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!homepageConfig) return;
    const overrideConfig = {
      ...homepageConfig,
      layout_mode: 'blocks',
      custom_blocks: editorValue,
    };
    handleSaveHomepageConfig?.(e, overrideConfig);
  };

  if (!homepageConfig) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-neutral-200/80 shadow-xs text-center text-sm text-neutral-400">
        กำลังโหลดข้อมูลหน้าแรก...
      </div>
    );
  }

  const selectedIntro = normalizeIntroAnimation(homepageConfig.intro_animation);
  const showOnce = homepageConfig.intro_once_per_session !== false;
  const visibleCount = activeBlocks.filter((b) => !b.hidden).length;

  const documentSidebar = (
    <div className="divide-y divide-neutral-200/80">
      {/* Section Outline */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-neutral-700 flex items-center gap-1.5">
            <Blocks className="w-3.5 h-3.5 text-emerald-600" />
            <span>ลำดับบล็อกหน้าแรก</span>
          </h3>
          <span className="text-[11px] font-medium text-neutral-500 tabular-nums">
            แสดง {visibleCount}/{activeBlocks.length}
          </span>
        </div>

        {activeBlocks.length === 0 ? (
          <p className="text-xs text-neutral-400 bg-white border border-dashed border-neutral-200 rounded-xl p-3 text-center">
            ยังไม่มีบล็อก กดปุ่ม “เพิ่มบล็อก” หรือเลือกชุดรูปแบบด้านล่าง
          </p>
        ) : (
          <div className="space-y-1.5">
            {activeBlocks.map((block, idx) => {
              const def = BLOCK_DEF_MAP[block.type];
              const Icon = def?.icon || Blocks;
              const summary = getBlockSummary(block);
              const isHidden = Boolean(block.hidden);
              return (
                <div
                  key={`${block.type}-${idx}`}
                  className={`flex items-center gap-1.5 p-2 rounded-xl border transition ${
                    isHidden
                      ? 'bg-amber-50/60 border-amber-200/80 opacity-75'
                      : 'bg-white border-neutral-200/90 hover:border-emerald-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setFocusRequest({ index: idx, nonce: Date.now(), openInspector: true });
                      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                        setSidebarOpen(false);
                      }
                    }}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span className="w-6 h-6 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-neutral-800 truncate flex items-center gap-1">
                        <span className="truncate">{def?.label || block.type}</span>
                        {isHidden && (
                          <span className="px-1 py-0 rounded bg-amber-100 text-amber-800 text-[10px] shrink-0">
                            ซ่อน
                          </span>
                        )}
                      </div>
                      {summary && (
                        <div className="text-[11px] text-neutral-400 truncate">{summary}</div>
                      )}
                    </div>
                  </button>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveBlock(idx, -1)}
                      title="เลื่อนขึ้น"
                      aria-label={`เลื่อนบล็อกที่ ${idx + 1} ขึ้น`}
                      className="p-1 rounded-md text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === activeBlocks.length - 1}
                      onClick={() => handleMoveBlock(idx, 1)}
                      title="เลื่อนลง"
                      aria-label={`เลื่อนบล็อกที่ ${idx + 1} ลง`}
                      className="p-1 rounded-md text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleBlockHidden(idx)}
                      title={isHidden ? 'แสดงบล็อกนี้' : 'ซ่อนบล็อกนี้ชั่วคราว'}
                      aria-label={isHidden ? `แสดงบล็อกที่ ${idx + 1}` : `ซ่อนบล็อกที่ ${idx + 1}`}
                      className={`p-1 rounded-md cursor-pointer ${
                        isHidden ? 'text-amber-700 hover:bg-amber-100' : 'text-neutral-500 hover:bg-neutral-100'
                      }`}
                    >
                      {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBlock(idx)}
                      title="ลบบล็อกนี้"
                      aria-label={`ลบบล็อกที่ ${idx + 1}`}
                      className="p-1 rounded-md text-neutral-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Presets */}
      <div className="p-4 space-y-2.5">
        <h3 className="text-xs font-bold text-neutral-700 flex items-center gap-1.5">
          <LayoutTemplate className="w-3.5 h-3.5 text-emerald-600" />
          <span>ชุดรูปแบบหน้าแรก</span>
        </h3>
        <div className="space-y-1.5">
          {HOMEPAGE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleApplyPreset(preset)}
              className="w-full text-left p-2.5 rounded-xl bg-white border border-neutral-200/90 hover:border-emerald-400 hover:bg-emerald-50/40 transition cursor-pointer"
            >
              <div className="text-xs font-bold text-neutral-800">{preset.title}</div>
              <div className="text-[11px] text-neutral-500 leading-snug mt-0.5">
                {preset.description}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Intro Animation */}
      <div className="p-4 space-y-2.5">
        <h3 className="text-xs font-bold text-neutral-700 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          <span>อนิเมชันเปิดตัวหน้าแรก</span>
        </h3>
        <select
          aria-label="เลือกรูปแบบอนิเมชันเปิดตัวหน้าแรก"
          value={selectedIntro}
          onChange={(e) =>
            setHomepageConfigState({
              ...homepageConfig,
              intro_animation: e.target.value,
            })
          }
          className="w-full py-2 px-2.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 outline-none cursor-pointer"
        >
          {INTRO_ANIMATION_STYLES.map((style) => (
            <option key={style.id} value={style.id}>
              {style.title}
            </option>
          ))}
        </select>

        {selectedIntro !== 'none' && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => openIntroPreview(selectedIntro)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>ทดลองเล่นตัวอย่าง</span>
            </button>
            <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-700">
              <input
                type="checkbox"
                checked={showOnce}
                onChange={(e) =>
                  setHomepageConfigState({
                    ...homepageConfig,
                    intro_once_per_session: e.target.checked,
                  })
                }
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
              />
              <span>แสดงเฉพาะครั้งแรกที่เข้าชม</span>
            </label>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col flex-1 min-h-0 h-[calc(100dvh-64px)] md:h-[calc(100dvh-64px)] bg-white border-t border-neutral-200/80 overflow-hidden">
      {/* Top Studio Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2.5 bg-white border-b border-neutral-200 shrink-0 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-sm sm:text-base font-bold text-neutral-900 truncate">
            จัดวางหน้าแรก
          </h1>
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
              isDirty || isLegacyDraft
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {isDirty
              ? 'ยังไม่บันทึก'
              : isLegacyDraft
              ? 'พร้อมบันทึกเป็นบล็อก'
              : 'บันทึกแล้ว'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            title={sidebarOpen ? 'ซ่อนแถบตั้งค่าหน้าแรก' : 'แสดงแถบตั้งค่าหน้าแรก'}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-medium border transition cursor-pointer ${
              sidebarOpen
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border-transparent'
            }`}
          >
            {sidebarOpen ? (
              <PanelRightClose className="w-4 h-4 shrink-0" />
            ) : (
              <PanelRightOpen className="w-4 h-4 shrink-0" />
            )}
            <span className="hidden sm:inline">ตั้งค่าหน้าแรก</span>
          </button>

          {isDirty && onReset && (
            <button
              type="button"
              onClick={onReset}
              disabled={savingHomepage}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-white hover:bg-neutral-100 text-neutral-700 border border-neutral-300 rounded-xl text-xs sm:text-sm font-medium transition cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">ยกเลิก</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveClick}
            disabled={savingHomepage}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-semibold transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4 shrink-0" />
            <span>{savingHomepage ? 'กำลังบันทึก...' : 'บันทึกหน้าแรก'}</span>
          </button>
        </div>
      </div>

      {/* Legacy Transition Strip */}
      {isLegacyDraft && (
        <div className="px-3 sm:px-5 py-2 bg-amber-50 border-b border-amber-200/80 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span>
            ระบบนำเนื้อหาหน้าแรกเดิมมาแปลงเป็นบล็อกให้แล้ว สามารถจัดลำดับ แก้ไข หรือเพิ่มบล็อกใหม่ แล้วกด{' '}
            <strong>“บันทึกหน้าแรก”</strong> เพื่อเริ่มใช้งานได้ทันที
          </span>
        </div>
      )}

      {/* Fullscreen Visual Block Studio */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <VisualBlockEditor
          value={editorValue}
          onChange={commitBlocks}
          siteSettings={siteSettings}
          token={token}
          mediaList={mediaList}
          onMediaUploaded={onMediaUploaded}
          showNotification={showNotification}
          linkTargets={linkTargets}
          previewTitle="หน้าแรก"
          previewKind="home"
          studioMode={true}
          fullBleed={true}
          focusRequest={focusRequest}
          sidebarOpen={sidebarOpen}
          onSidebarOpenChange={setSidebarOpen}
          documentTabLabel="หน้าแรก"
          documentSidebar={documentSidebar}
          onNavigateSchoolData={onNavigateSchoolData}
        />
      </div>

      {previewIntroVariant && (
        <IntroAnimation
          key={`${previewIntroVariant}-${previewIntroRunId}`}
          variant={previewIntroVariant}
          siteSettings={siteSettings}
          previewMode={true}
          onFinish={() => setPreviewIntroVariant(null)}
        />
      )}

      {confirmDialog}
    </div>
  );
}
