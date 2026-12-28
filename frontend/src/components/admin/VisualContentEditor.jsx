import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Type,
  Heading2,
  Heading3,
  Image as ImageIcon,
  FileText,
  List,
  ListOrdered,
  Minus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Copy,
  Bold,
  Italic,
  Strikethrough,
  Quote,
  Link2,
  Eye,
  Code2,
  LayoutList,
  Upload,
  Loader2,
  FolderOpen,
  X,
  Search,
  Undo2,
  Redo2,
  GripVertical,
} from 'lucide-react';
import { uploadMedia } from '../../api';
import PostContent from '../PostContent';

/**
 * Parse PostContent-compatible Markdown into editable GUI blocks.
 * Keeps full round-trip compatibility with MCP tools (create_school_post / update_school_post).
 */
export function parseMarkdownToBlocks(markdown = '') {
  if (!markdown || !markdown.trim()) return [];
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let paraLines = [];

  const flushParagraph = () => {
    if (paraLines.length > 0) {
      const text = paraLines.join('\n').trim();
      if (text) {
        blocks.push({ id: makeBlockId(), type: 'paragraph', text });
      }
      paraLines = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // PDF embed: @[pdf:Title](url) or ![pdf:Title](url)
    const explicitPdf = trimmed.match(/^[@!]\[pdf(?::(.*?))?\]\((.*?)\)$/i);
    if (explicitPdf) {
      flushParagraph();
      blocks.push({
        id: makeBlockId(),
        type: 'pdf',
        title: (explicitPdf[1] || '').trim(),
        url: (explicitPdf[2] || '').trim(),
      });
      continue;
    }

    // Standalone PDF link
    const standalonePdf =
      trimmed.match(/^\[(.*?)\]\((.*?\.pdf(?:\?[^)]*)?)\)$/i) ||
      trimmed.match(/^\[(.*?\.pdf)\]\((.*?)\)$/i);
    if (standalonePdf) {
      flushParagraph();
      blocks.push({
        id: makeBlockId(),
        type: 'pdf',
        title: standalonePdf[1].trim(),
        url: standalonePdf[2].trim(),
      });
      continue;
    }

    // Raw PDF URL
    const rawPdf = trimmed.match(
      /^(https?:\/\/[^\s]+?\.pdf(?:\?[^\s]*)?|\/uploads\/[^\s]+?\.pdf(?:\?[^\s]*)?)$/i
    );
    if (rawPdf) {
      flushParagraph();
      blocks.push({
        id: makeBlockId(),
        type: 'pdf',
        title: '',
        url: rawPdf[1].trim(),
      });
      continue;
    }

    // Markdown image
    const imgMatch = trimmed.match(/^!\[(.*?)\]\((.*?)\)$/);
    if (imgMatch) {
      flushParagraph();
      blocks.push({
        id: makeBlockId(),
        type: 'image',
        alt: imgMatch[1] || '',
        url: imgMatch[2] || '',
      });
      continue;
    }

    if (trimmed.startsWith('### ')) {
      flushParagraph();
      blocks.push({ id: makeBlockId(), type: 'h3', text: trimmed.slice(4) });
    } else if (trimmed.startsWith('## ')) {
      flushParagraph();
      blocks.push({ id: makeBlockId(), type: 'h2', text: trimmed.slice(3) });
    } else if (trimmed.startsWith('# ')) {
      flushParagraph();
      blocks.push({ id: makeBlockId(), type: 'h2', text: trimmed.slice(2) });
    } else if (trimmed === '---') {
      flushParagraph();
      blocks.push({ id: makeBlockId(), type: 'hr' });
    } else if (trimmed.startsWith('> ')) {
      flushParagraph();
      const quoteText = trimmed.slice(2);
      const prev = blocks[blocks.length - 1];
      if (prev && prev.type === 'blockquote') {
        prev.text += '\n' + quoteText;
      } else {
        blocks.push({ id: makeBlockId(), type: 'blockquote', text: quoteText });
      }
    } else if (trimmed === '>') {
      flushParagraph();
      const prev = blocks[blocks.length - 1];
      if (prev && prev.type === 'blockquote') {
        prev.text += '\n';
      } else {
        blocks.push({ id: makeBlockId(), type: 'blockquote', text: '' });
      }
    } else if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
      flushParagraph();
      const itemText = trimmed.slice(2);
      const prev = blocks[blocks.length - 1];
      if (prev && prev.type === 'bullet_list') {
        prev.items.push(itemText);
      } else {
        blocks.push({ id: makeBlockId(), type: 'bullet_list', items: [itemText] });
      }
    } else if (/^\d+\.\s+/.test(trimmed)) {
      flushParagraph();
      const itemText = trimmed.replace(/^\d+\.\s+/, '');
      const prev = blocks[blocks.length - 1];
      if (prev && prev.type === 'numbered_list') {
        prev.items.push(itemText);
      } else {
        blocks.push({ id: makeBlockId(), type: 'numbered_list', items: [itemText] });
      }
    } else if (trimmed === '') {
      flushParagraph();
    } else {
      paraLines.push(line);
    }
  }
  flushParagraph();
  return blocks;
}

/**
 * Serialize GUI blocks back into PostContent-compatible Markdown.
 */
export function serializeBlocksToMarkdown(blocks = []) {
  return blocks
    .map((block) => {
      switch (block.type) {
        case 'h2':
          return `## ${block.text || ''}`.trimEnd();
        case 'h3':
          return `### ${block.text || ''}`.trimEnd();
        case 'paragraph':
          return (block.text || '').trim();
        case 'blockquote':
          return (block.text || '')
            .split('\n')
            .map((line) => `> ${line}`)
            .join('\n');
        case 'image':
          return block.url ? `![${block.alt || ''}](${block.url})` : '';
        case 'pdf':
          return block.url ? `@[pdf:${block.title || 'เอกสารแนบ'}](${block.url})` : '';
        case 'bullet_list':
          return (block.items || [])
            .filter((item) => item !== undefined && item !== null)
            .map((item) => `- ${item}`)
            .join('\n');
        case 'numbered_list':
          return (block.items || [])
            .filter((item) => item !== undefined && item !== null)
            .map((item, idx) => `${idx + 1}. ${item}`)
            .join('\n');
        case 'hr':
          return '---';
        default:
          return '';
      }
    })
    .filter((chunk) => chunk !== '')
    .join('\n\n');
}

let idCounter = 1;
function makeBlockId() {
  return `blk_${Date.now()}_${idCounter++}`;
}

const BLOCK_CATALOG = [
  { type: 'paragraph', label: 'ย่อหน้า', icon: Type, defaultData: { text: '' } },
  { type: 'h2', label: 'หัวข้อใหญ่ (H2)', icon: Heading2, defaultData: { text: '' } },
  { type: 'h3', label: 'หัวข้อย่อย (H3)', icon: Heading3, defaultData: { text: '' } },
  { type: 'blockquote', label: 'ข้อความอ้างอิง', icon: Quote, defaultData: { text: '' } },
  { type: 'image', label: 'รูปภาพ', icon: ImageIcon, defaultData: { url: '', alt: '' } },
  { type: 'pdf', label: 'เอกสาร PDF', icon: FileText, defaultData: { url: '', title: '' } },
  { type: 'bullet_list', label: 'รายการ (Bullet)', icon: List, defaultData: { items: [''] } },
  { type: 'numbered_list', label: 'รายการ (ตัวเลข)', icon: ListOrdered, defaultData: { items: [''] } },
  { type: 'hr', label: 'เส้นคั่น', icon: Minus, defaultData: {} },
];

const BLOCK_META = Object.fromEntries(BLOCK_CATALOG.map((b) => [b.type, b]));

export default function VisualContentEditor({
  value = '',
  onChange,
  token,
  mediaList = [],
  onMediaUploaded,
  showNotification,
  linkTargets = [],
  placeholder = 'กดปุ่ม "+ เพิ่มบล็อก" หรือเริ่มพิมพ์เนื้อหาได้ที่นี่...',
  embedded = false,
}) {
  const [mode, setMode] = useState('visual'); // 'visual' | 'preview' | 'code'
  const [blocks, setBlocks] = useState(() => parseMarkdownToBlocks(value));
  const [lastSyncedMarkdown, setLastSyncedMarkdown] = useState(value);
  const [inserterOpen, setInserterOpen] = useState(false);
  const [uploadingBlockId, setUploadingBlockId] = useState(null);
  const [pickerBlockId, setPickerBlockId] = useState(null);
  const [pickerMode, setPickerMode] = useState('image'); // 'image' | 'pdf'
  const [pickerSearch, setPickerSearch] = useState('');
  const [linkSearch, setLinkSearch] = useState('');
  const [dragBlockIdx, setDragBlockIdx] = useState(null);
  const [dragOverBlockIdx, setDragOverBlockIdx] = useState(null);
  const quickImgRef = useRef(null);
  const quickPdfRef = useRef(null);
  const [uploadingQuick, setUploadingQuick] = useState(null); // 'image' | 'pdf' | null
  const [activeListItem, setActiveListItem] = useState({}); // { [blockId]: itemIdx }
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [linkModal, setLinkModal] = useState(null);
  // linkModal: { kind: 'text'|'list', blockId, itemIdx?, start, end, label, url, el }

  // Sync from parent when switching post/page or external edits
  if (value !== lastSyncedMarkdown) {
    setLastSyncedMarkdown(value);
    setBlocks(parseMarkdownToBlocks(value));
    setPast([]);
    setFuture([]);
  }

  const commitBlocks = (nextBlocks) => {
    const prevMd = lastSyncedMarkdown || '';
    const md = serializeBlocksToMarkdown(nextBlocks);
    if (md !== prevMd) {
      setPast((prev) => [...prev.slice(-49), prevMd]);
      setFuture([]);
    }
    setBlocks(nextBlocks);
    setLastSyncedMarkdown(md);
    onChange?.(md);
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const prevMd = past[past.length - 1];
    setPast((prev) => prev.slice(0, -1));
    setFuture((prev) => [lastSyncedMarkdown || '', ...prev.slice(0, 49)]);
    setLastSyncedMarkdown(prevMd);
    setBlocks(parseMarkdownToBlocks(prevMd));
    onChange?.(prevMd);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const nextMd = future[0];
    setFuture((prev) => prev.slice(1));
    setPast((prev) => [...prev.slice(-49), lastSyncedMarkdown || '']);
    setLastSyncedMarkdown(nextMd);
    setBlocks(parseMarkdownToBlocks(nextMd));
    onChange?.(nextMd);
  };

  const addBlock = (type, extra = {}) => {
    const def = BLOCK_META[type];
    const newBlock = {
      id: makeBlockId(),
      type,
      ...JSON.parse(JSON.stringify(def?.defaultData || {})),
      ...extra,
    };
    commitBlocks([...blocks, newBlock]);
    setInserterOpen(false);
  };

  const updateBlock = (id, patch) => {
    commitBlocks(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const removeBlock = (id) => {
    commitBlocks(blocks.filter((b) => b.id !== id));
  };

  const duplicateBlock = (index) => {
    const target = blocks[index];
    if (!target) return;
    const copy = { ...JSON.parse(JSON.stringify(target)), id: makeBlockId() };
    const next = [...blocks];
    next.splice(index + 1, 0, copy);
    commitBlocks(next);
  };

  const moveBlock = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= blocks.length) return;
    const next = [...blocks];
    const [item] = next.splice(index, 1);
    next.splice(targetIndex, 0, item);
    commitBlocks(next);
  };

  const reorderSubBlock = (fromIdx, toIdx) => {
    if (fromIdx === null || toIdx === null || fromIdx === toIdx) return;
    if (fromIdx < 0 || fromIdx >= blocks.length || toIdx < 0 || toIdx >= blocks.length) return;
    const next = [...blocks];
    const [item] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, item);
    commitBlocks(next);
  };

  const TEXT_CONVERTIBLE_TYPES = ['paragraph', 'h2', 'h3', 'blockquote', 'bullet_list', 'numbered_list'];

  const convertBlockType = (blockId, nextType) => {
    const next = blocks.map((b) => {
      if (b.id !== blockId || b.type === nextType) return b;
      const isFromList = b.type === 'bullet_list' || b.type === 'numbered_list';
      const isToList = nextType === 'bullet_list' || nextType === 'numbered_list';
      if (isFromList && isToList) {
        return { ...b, type: nextType };
      }
      if (isToList) {
        const lines = (b.text || '').split('\n').map((s) => s.trim());
        const items = lines.filter(Boolean);
        return { id: b.id, type: nextType, items: items.length > 0 ? items : [''] };
      }
      if (isFromList) {
        const text = (b.items || []).filter(Boolean).join('\n');
        return { id: b.id, type: nextType, text };
      }
      return { id: b.id, type: nextType, text: b.text || '' };
    });
    commitBlocks(next);
  };

  const wrapSelection = (blockId, fieldValue, textareaEl, prefix, suffix) => {
    if (!textareaEl) return;
    const start = textareaEl.selectionStart ?? fieldValue.length;
    const end = textareaEl.selectionEnd ?? fieldValue.length;
    const selected = fieldValue.slice(start, end) || 'ข้อความ';
    const nextVal =
      fieldValue.slice(0, start) + prefix + selected + suffix + fieldValue.slice(end);
    updateBlock(blockId, { text: nextVal });
    requestAnimationFrame(() => {
      textareaEl.focus();
      textareaEl.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  };

  const handleInsertLink = (blockId, fieldValue, textareaEl) => {
    if (!textareaEl) return;
    const start = textareaEl.selectionStart ?? fieldValue.length;
    const end = textareaEl.selectionEnd ?? fieldValue.length;
    const selectedText = fieldValue.slice(start, end);
    setLinkModal({
      kind: 'text',
      blockId,
      start,
      end,
      label: selectedText || '',
      url: 'https://',
      el: textareaEl,
    });
  };

  const wrapListItemSelection = (block, itemIdx, inputEl, prefix, suffix) => {
    if (!inputEl) return;
    const items = [...(block.items || [])];
    const fieldValue = items[itemIdx] || '';
    const start = inputEl.selectionStart ?? fieldValue.length;
    const end = inputEl.selectionEnd ?? fieldValue.length;
    const selected = fieldValue.slice(start, end) || 'ข้อความ';
    items[itemIdx] =
      fieldValue.slice(0, start) + prefix + selected + suffix + fieldValue.slice(end);
    updateBlock(block.id, { items });
    requestAnimationFrame(() => {
      inputEl.focus();
      inputEl.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  };

  const handleInsertListItemLink = (block, itemIdx, inputEl) => {
    if (!inputEl) return;
    const items = [...(block.items || [])];
    const fieldValue = items[itemIdx] || '';
    const start = inputEl.selectionStart ?? fieldValue.length;
    const end = inputEl.selectionEnd ?? fieldValue.length;
    const selectedText = fieldValue.slice(start, end);
    setLinkModal({
      kind: 'list',
      blockId: block.id,
      itemIdx,
      start,
      end,
      label: selectedText || '',
      url: 'https://',
      el: inputEl,
    });
  };

  const applyLinkModal = () => {
    if (!linkModal) return;
    const cleanUrl = (linkModal.url || '').trim();
    if (!cleanUrl || cleanUrl === 'https://' || cleanUrl === 'http://') return;
    const label = (linkModal.label || '').trim() || cleanUrl;
    const markdownLink = `[${label}](${cleanUrl})`;
    if (linkModal.kind === 'list') {
      const targetBlock = blocks.find((b) => b.id === linkModal.blockId);
      if (targetBlock) {
        const items = [...(targetBlock.items || [])];
        const fieldValue = items[linkModal.itemIdx] || '';
        items[linkModal.itemIdx] =
          fieldValue.slice(0, linkModal.start) + markdownLink + fieldValue.slice(linkModal.end);
        updateBlock(targetBlock.id, { items });
      }
    } else {
      const targetBlock = blocks.find((b) => b.id === linkModal.blockId);
      if (targetBlock) {
        const fieldValue = targetBlock.text || '';
        const nextVal =
          fieldValue.slice(0, linkModal.start) + markdownLink + fieldValue.slice(linkModal.end);
        updateBlock(targetBlock.id, { text: nextVal });
      }
    }
    const focusEl = linkModal.el;
    setLinkModal(null);
    if (focusEl) {
      requestAnimationFrame(() => focusEl.focus());
    }
  };

  const handleUploadFile = async (file, type, targetBlockId = null) => {
    if (!file) return;
    if (targetBlockId) {
      setUploadingBlockId(targetBlockId);
    } else {
      setUploadingQuick(type);
    }
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await uploadMedia(fd, token);
      if (!res?.url) throw new Error('ไม่ได้รับ URL ไฟล์จากเซิร์ฟเวอร์');
      onMediaUploaded?.(res);
      if (type === 'pdf') {
        const cleanTitle = (file.name || 'เอกสารแนบ').replace(/\.pdf$/i, '');
        if (targetBlockId) {
          updateBlock(targetBlockId, { url: res.url, title: cleanTitle });
        } else {
          addBlock('pdf', { url: res.url, title: cleanTitle });
        }
        showNotification?.('อัปโหลดและแทรกเอกสาร PDF สำเร็จ');
      } else {
        const alt = (file.name || '').replace(/\.[^.]+$/, '');
        if (targetBlockId) {
          updateBlock(targetBlockId, { url: res.url, alt });
        } else {
          addBlock('image', { url: res.url, alt });
        }
        showNotification?.('อัปโหลดและแทรกรูปภาพสำเร็จ');
      }
    } catch (err) {
      console.error('Upload error:', err);
      showNotification?.(err.message || 'อัปโหลดไฟล์ไม่สำเร็จ', 'error');
    } finally {
      setUploadingBlockId(null);
      setUploadingQuick(null);
    }
  };

  const filteredMedia = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return (Array.isArray(mediaList) ? mediaList : []).filter((m) => {
      const mime = (m?.mime_type || '').toLowerCase();
      const url = (m?.url || '').toLowerCase();
      const isPdf = mime.includes('pdf') || url.endsWith('.pdf');
      if (pickerMode === 'pdf' && !isPdf) return false;
      if (pickerMode === 'image' && isPdf) return false;
      if (!q) return true;
      return (
        (m?.original_name || '').toLowerCase().includes(q) ||
        (m?.alt_text || '').toLowerCase().includes(q) ||
        url.includes(q)
      );
    });
  }, [mediaList, pickerMode, pickerSearch]);

  const handleModeSwitch = (nextMode) => {
    if (nextMode === 'visual' && mode === 'code') {
      setBlocks(parseMarkdownToBlocks(value));
    }
    setMode(nextMode);
  };

  const handleDropFiles = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    const files = Array.from(e.dataTransfer?.files || []);
    if (files.length === 0) return;
    for (const file of files) {
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
      const isImage = (file.type || '').startsWith('image/');
      if (isPdf) {
        await handleUploadFile(file, 'pdf');
      } else if (isImage) {
        await handleUploadFile(file, 'image');
      }
    }
  };

  const handlePasteMedia = async (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imgItem = items.find((item) => item.kind === 'file' && item.type.startsWith('image/'));
    if (!imgItem) return;
    const file = imgItem.getAsFile();
    if (!file) return;
    e.preventDefault();
    await handleUploadFile(file, 'image');
  };

  return (
    <div
      className={
        embedded
          ? 'relative bg-transparent overflow-hidden'
          : 'relative border border-neutral-200 rounded-2xl bg-neutral-50/60 overflow-hidden'
      }
      onDragOver={(e) => {
        if (Array.from(e.dataTransfer?.types || []).includes('Files')) {
          e.preventDefault();
          e.stopPropagation();
          setIsDraggingOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsDraggingOver(false);
        }
      }}
      onDrop={handleDropFiles}
      onPaste={handlePasteMedia}
    >
      {isDraggingOver && (
        <div className="absolute inset-0 z-30 bg-emerald-600/15 backdrop-blur-[1px] border-2 border-dashed border-emerald-500 rounded-2xl flex flex-col items-center justify-center pointer-events-none">
          <Upload className="w-8 h-8 text-emerald-700 mb-1.5" />
          <p className="text-xs sm:text-sm font-bold text-emerald-800">
            ปล่อยไฟล์รูปภาพหรือ PDF เพื่ออัปโหลดและแทรก
          </p>
        </div>
      )}
      {/* Hidden quick upload inputs */}
      <input
        type="file"
        ref={quickImgRef}
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          handleUploadFile(f, 'image');
        }}
      />
      <input
        type="file"
        ref={quickPdfRef}
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          handleUploadFile(f, 'pdf');
        }}
      />

      {/* Top Toolbar */}
      <div
        className={
          embedded
            ? 'flex flex-wrap items-center justify-between gap-1.5 px-2 py-1.5 bg-neutral-50/70 border border-neutral-200/70 rounded-xl mb-2'
            : 'flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white border-b border-neutral-200'
        }
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Quick Add Block */}
          <button
            type="button"
            onClick={() => {
              if (mode !== 'visual') setMode('visual');
              setInserterOpen((prev) => !prev);
            }}
            className={
              embedded
                ? 'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-white hover:bg-emerald-50 text-neutral-700 hover:text-emerald-700 border border-neutral-200 hover:border-emerald-300 transition cursor-pointer'
                : 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer shadow-2xs'
            }
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{embedded ? 'เพิ่มย่อหน้า/หัวข้อ' : 'เพิ่มบล็อก'}</span>
          </button>

          <button
            type="button"
            disabled={uploadingQuick === 'image'}
            onClick={() => {
              if (mode !== 'visual') setMode('visual');
              quickImgRef.current?.click();
            }}
            className={
              embedded
                ? 'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-white text-neutral-600 hover:bg-emerald-50 hover:text-emerald-700 border border-neutral-200 hover:border-emerald-200 transition cursor-pointer disabled:opacity-50'
                : 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/80 transition cursor-pointer disabled:opacity-50'
            }
          >
            {uploadingQuick === 'image' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ImageIcon className="w-3.5 h-3.5" />
            )}
            <span>{embedded ? 'รูป' : 'แทรกรูป'}</span>
          </button>

          <button
            type="button"
            disabled={uploadingQuick === 'pdf'}
            onClick={() => {
              if (mode !== 'visual') setMode('visual');
              quickPdfRef.current?.click();
            }}
            className={
              embedded
                ? 'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-white text-neutral-600 hover:bg-red-50 hover:text-red-700 border border-neutral-200 hover:border-red-200 transition cursor-pointer disabled:opacity-50'
                : 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-700 hover:bg-red-100 border border-red-200/80 transition cursor-pointer disabled:opacity-50'
            }
          >
            {uploadingQuick === 'pdf' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileText className="w-3.5 h-3.5" />
            )}
            <span>{embedded ? 'PDF' : 'แนบ PDF'}</span>
          </button>

          {!embedded && (
            <>
              <div className="h-5 w-px bg-neutral-200 mx-0.5 hidden sm:block" />

              <button
                type="button"
                disabled={past.length === 0}
                onClick={handleUndo}
                title="ย้อนกลับ (Undo)"
                className="inline-flex items-center justify-center p-1.5 rounded-lg text-neutral-600 hover:bg-neutral-100 border border-neutral-200/80 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={future.length === 0}
                onClick={handleRedo}
                title="ทำซ้ำ (Redo)"
                className="inline-flex items-center justify-center p-1.5 rounded-lg text-neutral-600 hover:bg-neutral-100 border border-neutral-200/80 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>

        {/* Mode Switcher */}
        {embedded ? (
          <button
            type="button"
            onClick={() => handleModeSwitch(mode === 'code' ? 'visual' : 'code')}
            title={mode === 'code' ? 'กลับไปแก้ไขแบบบล็อก' : 'สลับไปแก้ไข Markdown'}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${
              mode === 'code'
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold'
                : 'bg-white text-neutral-500 hover:text-neutral-800 border-neutral-200 hover:bg-neutral-50'
            }`}
          >
            {mode === 'code' ? <LayoutList className="w-3 h-3" /> : <Code2 className="w-3 h-3" />}
            <span>{mode === 'code' ? 'แก้ไขแบบปกติ' : 'Markdown'}</span>
          </button>
        ) : (
          <div className="flex items-center bg-neutral-100 p-0.5 rounded-lg border border-neutral-200 text-[11px]">
            <button
              type="button"
              onClick={() => handleModeSwitch('visual')}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium transition cursor-pointer ${
                mode === 'visual'
                  ? 'bg-white text-neutral-900 shadow-2xs font-semibold'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <LayoutList className="w-3 h-3" />
              <span>แก้ไข</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('preview')}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium transition cursor-pointer ${
                mode === 'preview'
                  ? 'bg-white text-emerald-700 shadow-2xs font-semibold'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>ตัวอย่าง</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('code')}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium transition cursor-pointer ${
                mode === 'code'
                  ? 'bg-white text-indigo-700 shadow-2xs font-semibold'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <Code2 className="w-3 h-3" />
              <span>Markdown</span>
            </button>
          </div>
        )}
      </div>

      {/* Block Inserter Palette */}
      {mode === 'visual' && inserterOpen && (
        <div className="p-3 bg-white border-b border-neutral-200 animate-in fade-in duration-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wide">
              เลือกประเภทบล็อกที่ต้องการแทรก
            </span>
            <button
              type="button"
              onClick={() => setInserterOpen(false)}
              className="text-neutral-400 hover:text-neutral-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {BLOCK_CATALOG.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => addBlock(item.type)}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800 text-xs font-medium text-neutral-700 transition cursor-pointer text-left"
                >
                  <Icon className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Body */}
      {mode === 'visual' && (
        <div className={embedded ? 'py-1 space-y-2 min-h-[120px]' : 'p-3 space-y-2.5 min-h-[160px]'}>
          {blocks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center bg-white rounded-xl border border-dashed border-neutral-300 px-4">
              <LayoutList className="w-8 h-8 text-neutral-300 mb-2" />
              <p className="text-xs font-medium text-neutral-600 mb-1">{placeholder}</p>
              <p className="text-[11px] text-neutral-400 mb-4">
                เพิ่มย่อหน้า หัวข้อ รายการ ลิงก์ ตัวหนา รูปภาพ หรือเอกสาร PDF ได้เลย
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => addBlock('paragraph')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Type className="w-3.5 h-3.5" /> เริ่มด้วยย่อหน้า
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('h2')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-neutral-50 text-neutral-700 border border-neutral-200 text-xs font-semibold cursor-pointer"
                >
                  <Heading2 className="w-3.5 h-3.5" /> หัวข้อใหญ่
                </button>
                <button
                  type="button"
                  onClick={() => quickImgRef.current?.click()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-neutral-50 text-neutral-700 border border-neutral-200 text-xs font-semibold cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" /> แทรกรูปภาพ
                </button>
              </div>
            </div>
          ) : (
            <>
              {blocks.map((block, index) => {
                const meta = BLOCK_META[block.type] || { label: block.type, icon: Type };
                const Icon = meta.icon;
                const isConvertible = TEXT_CONVERTIBLE_TYPES.includes(block.type);
                return (
                  <div
                    key={block.id}
                    onDragOver={(e) => {
                      if (dragBlockIdx !== null && dragBlockIdx !== index) {
                        e.preventDefault();
                        setDragOverBlockIdx(index);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverBlockIdx === index) setDragOverBlockIdx(null);
                    }}
                    onDrop={(e) => {
                      if (dragBlockIdx !== null) {
                        e.preventDefault();
                        e.stopPropagation();
                        reorderSubBlock(dragBlockIdx, index);
                      }
                      setDragBlockIdx(null);
                      setDragOverBlockIdx(null);
                    }}
                    className={`group bg-white rounded-xl border transition overflow-hidden ${
                      dragOverBlockIdx === index
                        ? 'border-emerald-500 ring-2 ring-emerald-300'
                        : embedded
                        ? 'border-neutral-200/70 hover:border-emerald-300 focus-within:border-emerald-400 focus-within:ring-1 focus-within:ring-emerald-200'
                        : 'border-neutral-200 hover:border-emerald-300 shadow-2xs'
                    } ${dragBlockIdx === index ? 'opacity-60' : ''}`}
                  >
                    {/* Block Header Bar */}
                    <div
                      className={`flex items-center justify-between gap-2 px-2.5 py-1 border-b ${
                        embedded
                          ? 'bg-transparent border-neutral-100/80 group-hover:bg-neutral-50/70 group-focus-within:bg-neutral-50/80 transition-colors'
                          : 'bg-neutral-50/80 border-neutral-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600 min-w-0">
                        <span
                          draggable
                          onDragStart={(e) => {
                            e.stopPropagation();
                            setDragBlockIdx(index);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', String(index));
                          }}
                          onDragEnd={() => {
                            setDragBlockIdx(null);
                            setDragOverBlockIdx(null);
                          }}
                          title="ลากเพื่อจัดลำดับ"
                          className="p-0.5 text-neutral-300 hover:text-neutral-600 cursor-grab active:cursor-grabbing shrink-0"
                        >
                          <GripVertical className="w-3.5 h-3.5" />
                        </span>
                        <Icon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        {isConvertible ? (
                          <select
                            value={block.type}
                            onChange={(e) => convertBlockType(block.id, e.target.value)}
                            title="เปลี่ยนประเภทบล็อก"
                            className="bg-transparent hover:bg-neutral-200/60 rounded px-1 py-0.5 text-[11px] font-semibold text-neutral-700 outline-none cursor-pointer"
                          >
                            <option value="paragraph">ย่อหน้า</option>
                            <option value="h2">หัวข้อใหญ่ (H2)</option>
                            <option value="h3">หัวข้อย่อย (H3)</option>
                            <option value="blockquote">ข้อความอ้างอิง</option>
                            <option value="bullet_list">รายการ (Bullet)</option>
                            <option value="numbered_list">รายการ (ตัวเลข)</option>
                          </select>
                        ) : (
                          <span>{meta.label}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveBlock(index, -1)}
                          title="เลื่อนขึ้น"
                          className="p-1 rounded hover:bg-neutral-200/70 text-neutral-500 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === blocks.length - 1}
                          onClick={() => moveBlock(index, 1)}
                          title="เลื่อนลง"
                          className="p-1 rounded hover:bg-neutral-200/70 text-neutral-500 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateBlock(index)}
                          title="ทำซ้ำ"
                          className="p-1 rounded hover:bg-neutral-200/70 text-neutral-500 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeBlock(block.id)}
                          title="ลบบล็อก"
                          className="p-1 rounded hover:bg-red-50 text-neutral-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Block Content Editor */}
                    <div className="p-3">
                      {(block.type === 'paragraph' || block.type === 'blockquote') && (
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                const ta = e.currentTarget
                                  .closest('.space-y-1\\.5')
                                  ?.querySelector('textarea');
                                wrapSelection(block.id, block.text || '', ta, '**', '**');
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[11px] font-semibold cursor-pointer"
                              title="ตัวหนา (Bold)"
                            >
                              <Bold className="w-3 h-3" /> หนา
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                const ta = e.currentTarget
                                  .closest('.space-y-1\\.5')
                                  ?.querySelector('textarea');
                                wrapSelection(block.id, block.text || '', ta, '*', '*');
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[11px] font-semibold cursor-pointer"
                              title="ตัวเอียง (Italic)"
                            >
                              <Italic className="w-3 h-3" /> เอียง
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                const ta = e.currentTarget
                                  .closest('.space-y-1\\.5')
                                  ?.querySelector('textarea');
                                wrapSelection(block.id, block.text || '', ta, '~~', '~~');
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[11px] font-semibold cursor-pointer"
                              title="ขีดฆ่า (Strikethrough)"
                            >
                              <Strikethrough className="w-3 h-3" /> ขีดฆ่า
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                const ta = e.currentTarget
                                  .closest('.space-y-1\\.5')
                                  ?.querySelector('textarea');
                                handleInsertLink(block.id, block.text || '', ta);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[11px] font-semibold cursor-pointer"
                              title="แทรกลิงก์ (Link)"
                            >
                              <Link2 className="w-3 h-3" /> ลิงก์
                            </button>
                          </div>
                          <textarea
                            rows={block.type === 'blockquote' ? 2 : 3}
                            value={block.text || ''}
                            onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                            onKeyDown={(e) => {
                              if ((e.ctrlKey || e.metaKey) && !e.shiftKey) {
                                const key = e.key.toLowerCase();
                                if (key === 'b') {
                                  e.preventDefault();
                                  wrapSelection(block.id, block.text || '', e.currentTarget, '**', '**');
                                } else if (key === 'i') {
                                  e.preventDefault();
                                  wrapSelection(block.id, block.text || '', e.currentTarget, '*', '*');
                                } else if (key === 'k') {
                                  e.preventDefault();
                                  handleInsertLink(block.id, block.text || '', e.currentTarget);
                                }
                              }
                            }}
                            placeholder={
                              block.type === 'blockquote'
                                ? 'พิมพ์ข้อความอ้างอิงหรือคำคม...'
                                : 'พิมพ์เนื้อหาย่อหน้านี้... (Ctrl+B หนา, Ctrl+I เอียง, Ctrl+K ลิงก์)'
                            }
                            className={`w-full py-2 px-3 rounded-lg border text-xs sm:text-sm outline-none leading-relaxed ${
                              block.type === 'blockquote'
                                ? 'bg-emerald-50/40 border-l-4 border-l-emerald-500 border-emerald-200 italic focus:bg-white focus:border-emerald-500'
                                : 'bg-neutral-50 border-neutral-200 focus:bg-white focus:border-emerald-500'
                            }`}
                          />
                        </div>
                      )}

                      {(block.type === 'h2' || block.type === 'h3') && (
                        <input
                          type="text"
                          value={block.text || ''}
                          onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                          placeholder={
                            block.type === 'h2' ? 'พิมพ์หัวข้อใหญ่...' : 'พิมพ์หัวข้อย่อย...'
                          }
                          className={`w-full py-2 px-3 bg-neutral-50 rounded-lg border border-neutral-200 focus:bg-white focus:border-emerald-500 outline-none font-bold ${
                            block.type === 'h2' ? 'text-base' : 'text-sm'
                          }`}
                        />
                      )}

                      {block.type === 'image' && (
                        <div className="flex flex-col sm:flex-row gap-3 items-start">
                          <div className="w-full sm:w-32 h-24 rounded-lg bg-neutral-100 border border-neutral-200 overflow-hidden flex items-center justify-center shrink-0">
                            {block.url ? (
                              <img
                                src={block.url}
                                alt={block.alt || ''}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <ImageIcon className="w-6 h-6 text-neutral-300" />
                            )}
                          </div>
                          <div className="flex-1 w-full space-y-2">
                            <input
                              type="text"
                              value={block.url || ''}
                              onChange={(e) => updateBlock(block.id, { url: e.target.value })}
                              placeholder="URL รูปภาพ หรือกดอัปโหลด/เลือกจากคลัง"
                              className="w-full py-1.5 px-2.5 bg-neutral-50 rounded-lg border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none font-mono"
                            />
                            <input
                              type="text"
                              value={block.alt || ''}
                              onChange={(e) => updateBlock(block.id, { alt: e.target.value })}
                              placeholder="คำบรรยายใต้ภาพ (Caption / Alt text)"
                              className="w-full py-1.5 px-2.5 bg-neutral-50 rounded-lg border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                            />
                            <div className="flex flex-wrap gap-1.5">
                              <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer">
                                {uploadingBlockId === block.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Upload className="w-3 h-3" />
                                )}
                                <span>อัปโหลดรูป</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    e.target.value = '';
                                    handleUploadFile(f, 'image', block.id);
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  setPickerMode('image');
                                  setPickerSearch('');
                                  setPickerBlockId(block.id);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[11px] font-semibold cursor-pointer"
                              >
                                <FolderOpen className="w-3 h-3" /> เลือกจากคลังสื่อ
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {block.type === 'pdf' && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={block.title || ''}
                              onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                              placeholder="ชื่อเอกสาร PDF (เช่น กำหนดการรับสมัคร)"
                              className="w-full py-1.5 px-2.5 bg-neutral-50 rounded-lg border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                            />
                            <input
                              type="text"
                              value={block.url || ''}
                              onChange={(e) => updateBlock(block.id, { url: e.target.value })}
                              placeholder="URL ไฟล์ PDF (/uploads/...pdf)"
                              className="w-full py-1.5 px-2.5 bg-neutral-50 rounded-lg border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none font-mono"
                            />
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold cursor-pointer">
                              {uploadingBlockId === block.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Upload className="w-3 h-3" />
                              )}
                              <span>อัปโหลด PDF</span>
                              <input
                                type="file"
                                accept=".pdf,application/pdf"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  e.target.value = '';
                                  handleUploadFile(f, 'pdf', block.id);
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setPickerMode('pdf');
                                setPickerSearch('');
                                setPickerBlockId(block.id);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[11px] font-semibold cursor-pointer"
                            >
                              <FolderOpen className="w-3 h-3" /> เลือกจากคลังสื่อ
                            </button>
                          </div>
                        </div>
                      )}

                      {(block.type === 'bullet_list' || block.type === 'numbered_list') && (
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1 pb-0.5">
                            {[
                              { label: 'หนา', icon: Bold, prefix: '**', suffix: '**', title: 'ตัวหนา (Bold)' },
                              { label: 'เอียง', icon: Italic, prefix: '*', suffix: '*', title: 'ตัวเอียง (Italic)' },
                              { label: 'ขีดฆ่า', icon: Strikethrough, prefix: '~~', suffix: '~~', title: 'ขีดฆ่า (Strikethrough)' },
                            ].map((fmt) => {
                              const FmtIcon = fmt.icon;
                              return (
                                <button
                                  key={fmt.label}
                                  type="button"
                                  onClick={(e) => {
                                    const container = e.currentTarget.closest('.space-y-1\\.5');
                                    const targetIdx = Math.min(
                                      activeListItem[block.id] ?? 0,
                                      Math.max((block.items || []).length - 1, 0)
                                    );
                                    const inputEl = container?.querySelector(
                                      `[data-list-item="${block.id}-${targetIdx}"]`
                                    );
                                    wrapListItemSelection(block, targetIdx, inputEl, fmt.prefix, fmt.suffix);
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[11px] font-semibold cursor-pointer"
                                  title={fmt.title}
                                >
                                  <FmtIcon className="w-3 h-3" /> {fmt.label}
                                </button>
                              );
                            })}
                            <button
                              type="button"
                              onClick={(e) => {
                                const container = e.currentTarget.closest('.space-y-1\\.5');
                                const targetIdx = Math.min(
                                  activeListItem[block.id] ?? 0,
                                  Math.max((block.items || []).length - 1, 0)
                                );
                                const inputEl = container?.querySelector(
                                  `[data-list-item="${block.id}-${targetIdx}"]`
                                );
                                handleInsertListItemLink(block, targetIdx, inputEl);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[11px] font-semibold cursor-pointer"
                              title="แทรกลิงก์ (Link)"
                            >
                              <Link2 className="w-3 h-3" /> ลิงก์
                            </button>
                            <span className="text-[10px] text-neutral-400 ml-1">
                              กด Enter เพื่อเพิ่มข้อถัดไป
                            </span>
                          </div>
                          {(block.items || []).map((item, itemIdx) => (
                            <div key={itemIdx} className="flex items-center gap-2">
                              <span className="w-5 text-center text-xs font-bold text-emerald-700 shrink-0">
                                {block.type === 'numbered_list' ? `${itemIdx + 1}.` : '•'}
                              </span>
                              <input
                                type="text"
                                data-list-item={`${block.id}-${itemIdx}`}
                                value={item}
                                onFocus={() =>
                                  setActiveListItem((prev) => ({ ...prev, [block.id]: itemIdx }))
                                }
                                onChange={(e) => {
                                  const nextItems = [...(block.items || [])];
                                  nextItems[itemIdx] = e.target.value;
                                  updateBlock(block.id, { items: nextItems });
                                }}
                                onKeyDown={(e) => {
                                  if ((e.ctrlKey || e.metaKey) && !e.shiftKey) {
                                    const key = e.key.toLowerCase();
                                    if (key === 'b') {
                                      e.preventDefault();
                                      wrapListItemSelection(block, itemIdx, e.currentTarget, '**', '**');
                                      return;
                                    } else if (key === 'i') {
                                      e.preventDefault();
                                      wrapListItemSelection(block, itemIdx, e.currentTarget, '*', '*');
                                      return;
                                    } else if (key === 'k') {
                                      e.preventDefault();
                                      handleInsertListItemLink(block, itemIdx, e.currentTarget);
                                      return;
                                    }
                                  }
                                  if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    const nextItems = [...(block.items || [])];
                                    const nextIdx = itemIdx + 1;
                                    nextItems.splice(nextIdx, 0, '');
                                    updateBlock(block.id, { items: nextItems });
                                    setActiveListItem((prev) => ({ ...prev, [block.id]: nextIdx }));
                                    const container = e.currentTarget.closest('.space-y-1\\.5');
                                    requestAnimationFrame(() => {
                                      container
                                        ?.querySelector(`[data-list-item="${block.id}-${nextIdx}"]`)
                                        ?.focus();
                                    });
                                  }
                                }}
                                placeholder={`รายการที่ ${itemIdx + 1}`}
                                className="flex-1 py-1.5 px-2.5 bg-neutral-50 rounded-lg border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const nextItems = (block.items || []).filter(
                                    (_, i) => i !== itemIdx
                                  );
                                  updateBlock(block.id, {
                                    items: nextItems.length ? nextItems : [''],
                                  });
                                }}
                                className="p-1 text-neutral-400 hover:text-red-600 cursor-pointer"
                                title="ลบข้อนี้"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateBlock(block.id, { items: [...(block.items || []), ''] })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer mt-1"
                          >
                            <Plus className="w-3 h-3" /> เพิ่มรายการ
                          </button>
                        </div>
                      )}

                      {block.type === 'hr' && (
                        <div className="py-2">
                          <hr className="border-t-2 border-dashed border-neutral-300" />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Add another block button at bottom */}
              <button
                type="button"
                onClick={() => setInserterOpen(true)}
                className="w-full py-2.5 rounded-xl border border-dashed border-neutral-300 hover:border-emerald-400 hover:bg-emerald-50/50 text-xs font-semibold text-neutral-500 hover:text-emerald-700 flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" /> เพิ่มบล็อกเนื้อหาใหม่
              </button>
            </>
          )}
        </div>
      )}

      {mode === 'preview' && (
        <div className="p-4 bg-white min-h-[160px]">
          {value ? (
            <PostContent content={value} />
          ) : (
            <div className="text-center py-12 text-neutral-400 text-xs">
              ยังไม่มีเนื้อหาสำหรับแสดงตัวอย่าง
            </div>
          )}
        </div>
      )}

      {mode === 'code' && (
        <div className="p-3 bg-white">
          <textarea
            rows={12}
            value={value}
            onChange={(e) => {
              const md = e.target.value;
              setLastSyncedMarkdown(md);
              setBlocks(parseMarkdownToBlocks(md));
              onChange?.(md);
            }}
            placeholder="เขียนเนื้อหาในรูปแบบ Markdown..."
            className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-indigo-500 outline-none leading-relaxed font-mono"
          />
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-neutral-400">
            <span>
              รองรับ <code>## หัวข้อ</code>, <code>**หนา**</code>, <code>*เอียง*</code>,{' '}
              <code>~~ขีดฆ่า~~</code>, <code>&gt; อ้างอิง</code>, <code>![คำบรรยาย](url)</code>,{' '}
              <code>@[pdf:ชื่อ](url)</code>
            </span>
            <span>{value?.length || 0} ตัวอักษร</span>
          </div>
        </div>
      )}

      {/* Footer status bar */}
      {!embedded && (
        <div className="px-3 py-1.5 bg-neutral-100/70 border-t border-neutral-200 flex items-center justify-between text-[11px] text-neutral-500">
          <span>{blocks.length} บล็อกเนื้อหา</span>
          <span>{value?.length || 0} ตัวอักษร</span>
        </div>
      )}

      {/* Insert Link Modal */}
      {linkModal && (
        <div
          className="fixed inset-0 z-80 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLinkModal(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-neutral-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-100">
              <h4 className="text-sm font-bold text-neutral-900 inline-flex items-center gap-1.5">
                <Link2 className="w-4 h-4 text-emerald-600" />
                <span>แทรกลิงก์</span>
              </h4>
              <button
                type="button"
                onClick={() => setLinkModal(null)}
                className="w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  ข้อความที่แสดง
                </label>
                <input
                  type="text"
                  value={linkModal.label}
                  onChange={(e) => setLinkModal((prev) => ({ ...prev, label: e.target.value }))}
                  placeholder="เช่น ดาวน์โหลดเอกสาร หรือ คลิกที่นี่"
                  className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  ลิงก์ (URL)
                </label>
                <input
                  type="text"
                  autoFocus
                  value={linkModal.url}
                  onChange={(e) => setLinkModal((prev) => ({ ...prev, url: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      applyLinkModal();
                    }
                  }}
                  placeholder="https://example.com หรือ /pages/about"
                  className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs font-mono focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>
              {Array.isArray(linkTargets) && linkTargets.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-neutral-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-neutral-600">
                      หรือเลือกหน้า/ข่าวในโรงเรียน
                    </span>
                    <input
                      type="text"
                      value={linkSearch}
                      onChange={(e) => setLinkSearch(e.target.value)}
                      placeholder="ค้นหา..."
                      className="w-32 py-1 px-2 bg-neutral-50 rounded-lg border border-neutral-200 text-[11px] outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="max-h-32 overflow-y-auto space-y-1 pr-0.5">
                    {linkTargets
                      .filter((t) => {
                        const q = linkSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          (t.label || '').toLowerCase().includes(q) ||
                          (t.url || '').toLowerCase().includes(q)
                        );
                      })
                      .slice(0, 20)
                      .map((t, i) => (
                        <button
                          key={`${t.url}-${i}`}
                          type="button"
                          onClick={() =>
                            setLinkModal((prev) => ({
                              ...prev,
                              url: t.url,
                              label: prev.label || t.label,
                            }))
                          }
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-neutral-50 hover:bg-emerald-50 border border-neutral-200/70 hover:border-emerald-300 text-left text-[11px] transition cursor-pointer"
                        >
                          <span className="truncate font-medium text-neutral-800">{t.label}</span>
                          <span className="text-[10px] text-emerald-700 shrink-0">{t.group}</span>
                        </button>
                      ))}
                  </div>
                </div>
              )}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLinkModal(null)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={applyLinkModal}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  แทรกลิงก์
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Media Library Picker Modal */}
      {pickerBlockId && (
        <div
          className="fixed inset-0 z-70 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPickerBlockId(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] flex flex-col shadow-2xl border border-neutral-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-100">
              <h4 className="text-sm font-bold text-neutral-900">
                {pickerMode === 'pdf' ? 'เลือกเอกสาร PDF จากคลังสื่อ' : 'เลือกรูปภาพจากคลังสื่อ'}
              </h4>
              <button
                type="button"
                onClick={() => setPickerBlockId(null)}
                className="w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-4 py-2.5 border-b border-neutral-100">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="ค้นหาชื่อไฟล์..."
                  className="w-full pl-8 pr-3 py-1.5 bg-neutral-50 rounded-lg border border-neutral-200 text-xs outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <div className="p-4 overflow-y-auto flex-1">
              {filteredMedia.length === 0 ? (
                <div className="text-center py-10 text-xs text-neutral-400">
                  ไม่พบไฟล์ในคลังสื่อ
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {filteredMedia.map((m) => (
                    <button
                      key={m.id || m.url}
                      type="button"
                      onClick={() => {
                        if (pickerMode === 'pdf') {
                          updateBlock(pickerBlockId, {
                            url: m.url,
                            title: (m.original_name || m.alt_text || 'เอกสาร PDF').replace(
                              /\.pdf$/i,
                              ''
                            ),
                          });
                        } else {
                          updateBlock(pickerBlockId, {
                            url: m.url,
                            alt: m.alt_text || m.original_name || '',
                          });
                        }
                        setPickerBlockId(null);
                      }}
                      className="group text-left rounded-xl border border-neutral-200 hover:border-emerald-400 overflow-hidden bg-neutral-50 hover:bg-emerald-50 transition cursor-pointer"
                    >
                      {pickerMode === 'pdf' ? (
                        <div className="h-20 flex items-center justify-center bg-red-50">
                          <FileText className="w-8 h-8 text-red-500" />
                        </div>
                      ) : (
                        <div className="h-20 overflow-hidden bg-neutral-100">
                          <img
                            src={m.url}
                            alt={m.alt_text || ''}
                            className="w-full h-full object-cover group-hover:scale-105 transition"
                          />
                        </div>
                      )}
                      <div className="p-2 text-[11px] font-medium text-neutral-700 truncate">
                        {m.original_name || m.alt_text || m.url}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
