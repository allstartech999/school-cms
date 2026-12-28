import React, { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent, ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import { Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Italic,
  Strikethrough,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Minus,
  Link2,
  Unlink,
  Image as ImageIcon,
  FileText,
  FolderOpen,
  Trash2,
  Loader2,
  Upload,
  Check,
  X,
} from 'lucide-react';
import { uploadMedia } from '../../../api';
import { markdownToHtml, htmlToMarkdown } from './markdownCodec';

function PdfEmbedView({ node, updateAttributes, deleteNode }) {
  const title = node.attrs.title || '';
  const url = node.attrs.url || '';

  return (
    <NodeViewWrapper
      as="div"
      contentEditable={false}
      className="my-4 not-prose rounded-2xl border border-red-200 bg-red-50/70 p-3.5 flex flex-wrap items-center gap-3 shadow-2xs"
    >
      <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
        <FileText className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-[180px] space-y-1">
        <input
          type="text"
          value={title}
          onChange={(e) => updateAttributes({ title: e.target.value })}
          placeholder="ชื่อเอกสาร PDF (เช่น กำหนดการรับสมัคร)"
          className="w-full px-2 py-1 rounded-lg bg-white border border-red-200/80 text-sm font-semibold text-neutral-800 outline-none focus:border-red-400"
        />
        <p className="text-[11px] text-neutral-500 truncate font-mono px-1">{url}</p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="px-2.5 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-medium text-red-700 hover:bg-red-100 transition"
          >
            เปิดดู
          </a>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            deleteNode();
          }}
          title="ลบเอกสาร PDF"
          className="p-1.5 rounded-lg text-neutral-500 hover:text-red-600 hover:bg-red-100 cursor-pointer transition"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </NodeViewWrapper>
  );
}

const PdfEmbedNode = Node.create({
  name: 'pdfEmbed',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      url: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-url') || '',
        renderHTML: (attrs) => ({ 'data-url': attrs.url || '' }),
      },
      title: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-title') || '',
        renderHTML: (attrs) => ({ 'data-title': attrs.title || '' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-pdf-embed]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-pdf-embed': 'true' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(PdfEmbedView);
  },
});

export default function InlineRichText({
  value = '',
  onChange,
  placeholder = 'เริ่มพิมพ์เนื้อหาที่นี่... (ลากวางรูปภาพหรือ PDF ได้เลย)',
  editorContext,
  className = '',
  compact = false,
}) {
  const token = editorContext?.token;
  const onMediaUploaded = editorContext?.onMediaUploaded;
  const showNotification = editorContext?.showNotification;
  const openMediaPicker = editorContext?.openMediaPicker;
  const linkTargets = editorContext?.linkTargets || [];

  const lastEmittedMdRef = useRef(value || '');
  const imgInputRef = useRef(null);
  const pdfInputRef = useRef(null);
  const [focused, setFocused] = useState(false);
  const [uploading, setUploading] = useState(null); // 'image' | 'pdf' | null
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: false,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-emerald-700 underline underline-offset-2 hover:text-emerald-800',
        },
      }),
      Image.configure({
        HTMLAttributes: {
          class: 'rounded-2xl max-w-full h-auto my-4 shadow-sm border border-neutral-200/70',
        },
      }),
      Placeholder.configure({
        placeholder,
      }),
      PdfEmbedNode,
    ],
    content: markdownToHtml(value || ''),
    editorProps: {
      attributes: {
        class: `outline-none max-w-none prose prose-slate prose-emerald prose-headings:font-bold prose-h2:text-2xl prose-h2:mt-6 prose-h2:mb-3 prose-h3:text-xl prose-h3:mt-5 prose-h3:mb-2 prose-p:leading-relaxed prose-p:my-2.5 prose-blockquote:border-l-4 prose-blockquote:border-emerald-500 prose-blockquote:bg-emerald-50/40 prose-blockquote:py-2 prose-blockquote:px-4 prose-blockquote:rounded-r-xl prose-ul:list-disc prose-ul:pl-6 prose-ol:list-decimal prose-ol:pl-6 focus:outline-none ${
          compact ? 'min-h-[80px]' : 'min-h-[140px]'
        } ${className}`,
      },
      handleDrop: (view, event) => {
        const files = Array.from(event.dataTransfer?.files || []);
        if (files.length === 0) return false;
        const imgOrPdf = files.find(
          (f) => f.type.startsWith('image/') || f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
        );
        if (!imgOrPdf) return false;
        event.preventDefault();
        const isPdf = imgOrPdf.type === 'application/pdf' || /\.pdf$/i.test(imgOrPdf.name);
        uploadAndInsert(imgOrPdf, isPdf ? 'pdf' : 'image');
        return true;
      },
      handlePaste: (view, event) => {
        const items = Array.from(event.clipboardData?.items || []);
        const imgItem = items.find((item) => item.kind === 'file' && item.type.startsWith('image/'));
        if (!imgItem) return false;
        const file = imgItem.getAsFile();
        if (!file) return false;
        event.preventDefault();
        uploadAndInsert(file, 'image');
        return true;
      },
    },
    onFocus: () => setFocused(true),
    onBlur: () => {
      // Keep toolbar alive briefly if user clicks a toolbar button
      setTimeout(() => {
        setFocused((prev) => (linkPopoverOpen ? prev : false));
      }, 150);
    },
    onUpdate: ({ editor: ed }) => {
      const md = htmlToMarkdown(ed.getHTML());
      lastEmittedMdRef.current = md;
      onChange?.(md);
    },
  });

  // Sync external value changes (e.g., Undo/Redo or Inspector edit) without breaking caret
  useEffect(() => {
    if (!editor) return;
    const incoming = value || '';
    if (incoming !== lastEmittedMdRef.current) {
      lastEmittedMdRef.current = incoming;
      const nextHtml = markdownToHtml(incoming);
      editor.commands.setContent(nextHtml, { emitUpdate: false });
    }
  }, [value, editor]);

  const uploadAndInsert = async (file, kind = 'image') => {
    if (!file || !editor) return;
    if (!token) {
      showNotification?.('ไม่พบสิทธิ์การอัปโหลด กรุณาเข้าสู่ระบบใหม่', 'error');
      return;
    }
    setUploading(kind);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await uploadMedia(fd, token);
      const url = res?.url || res?.media?.url || '';
      if (!url) {
        showNotification?.('อัปโหลดสำเร็จแต่ไม่พบ URL ของไฟล์', 'error');
        return;
      }
      onMediaUploaded?.(res?.media || res);
      if (kind === 'pdf') {
        const cleanTitle = (file.name || '').replace(/\.pdf$/i, '');
        editor
          .chain()
          .focus()
          .insertContent({ type: 'pdfEmbed', attrs: { url, title: cleanTitle } })
          .run();
        showNotification?.('แนบเอกสาร PDF เรียบร้อยแล้ว', 'success');
      } else {
        editor.chain().focus().setImage({ src: url, alt: file.name || '' }).run();
        showNotification?.('แทรกรูปภาพเรียบร้อยแล้ว', 'success');
      }
    } catch (err) {
      showNotification?.(err?.message || 'อัปโหลดไฟล์ไม่สำเร็จ', 'error');
    } finally {
      setUploading(null);
    }
  };

  const applyLink = () => {
    if (!editor) return;
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run();
    }
    setLinkPopoverOpen(false);
    setLinkUrl('');
  };

  if (!editor) return null;

  const toolBtn = (active, onClick, title, children, disabled = false) => (
    <button
      type="button"
      disabled={disabled}
      onMouseDown={(e) => {
        e.preventDefault(); // Keep focus & selection inside editor
      }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      title={title}
      className={`inline-flex items-center justify-center h-7 min-w-7 px-1.5 rounded-lg text-xs font-semibold transition cursor-pointer disabled:opacity-40 ${
        active
          ? 'bg-emerald-600 text-white shadow-2xs'
          : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900'
      }`}
    >
      {children}
    </button>
  );

  const isToolbarVisible = focused || linkPopoverOpen || editor.isFocused;

  return (
    <div
      className="relative group/richtext"
      onClick={(e) => e.stopPropagation()}
    >
      <input
        ref={imgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          uploadAndInsert(f, 'image');
        }}
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          uploadAndInsert(f, 'pdf');
        }}
      />

      {/* Contextual Single Formatting Toolbar */}
      <div
        className={`sticky top-[57px] z-20 mb-2 flex flex-wrap items-center gap-0.5 px-2 py-1 rounded-xl bg-white/95 backdrop-blur-xs border border-neutral-200/90 shadow-sm transition-all ${
          isToolbarVisible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 -translate-y-1 pointer-events-none group-hover/richtext:opacity-90 group-hover/richtext:translate-y-0 group-hover/richtext:pointer-events-auto'
        }`}
      >
        {toolBtn(editor.isActive('bold'), () => editor.chain().focus().toggleBold().run(), 'ตัวหนา (Ctrl+B)', <Bold className="w-3.5 h-3.5" />)}
        {toolBtn(editor.isActive('italic'), () => editor.chain().focus().toggleItalic().run(), 'ตัวเอียง (Ctrl+I)', <Italic className="w-3.5 h-3.5" />)}
        {toolBtn(editor.isActive('strike'), () => editor.chain().focus().toggleStrike().run(), 'ขีดฆ่า', <Strikethrough className="w-3.5 h-3.5" />)}

        <div className="w-px h-4 bg-neutral-200 mx-1" />

        {toolBtn(editor.isActive('heading', { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run(), 'หัวข้อใหญ่ (H2)', <Heading2 className="w-3.5 h-3.5" />)}
        {toolBtn(editor.isActive('heading', { level: 3 }), () => editor.chain().focus().toggleHeading({ level: 3 }).run(), 'หัวข้อย่อย (H3)', <Heading3 className="w-3.5 h-3.5" />)}

        <div className="w-px h-4 bg-neutral-200 mx-1" />

        {toolBtn(editor.isActive('bulletList'), () => editor.chain().focus().toggleBulletList().run(), 'รายการแบบจุด', <List className="w-3.5 h-3.5" />)}
        {toolBtn(editor.isActive('orderedList'), () => editor.chain().focus().toggleOrderedList().run(), 'รายการแบบตัวเลข', <ListOrdered className="w-3.5 h-3.5" />)}
        {toolBtn(editor.isActive('blockquote'), () => editor.chain().focus().toggleBlockquote().run(), 'ข้อความอ้างอิง', <Quote className="w-3.5 h-3.5" />)}
        {toolBtn(false, () => editor.chain().focus().setHorizontalRule().run(), 'เส้นคั่น', <Minus className="w-3.5 h-3.5" />)}

        <div className="w-px h-4 bg-neutral-200 mx-1" />

        {toolBtn(
          editor.isActive('link') || linkPopoverOpen,
          () => {
            const current = editor.getAttributes('link')?.href || '';
            setLinkUrl(current);
            setLinkPopoverOpen((prev) => !prev);
          },
          'แทรกลิงก์',
          <Link2 className="w-3.5 h-3.5" />
        )}
        {editor.isActive('link') &&
          toolBtn(false, () => editor.chain().focus().unsetLink().run(), 'นำลิงก์ออก', <Unlink className="w-3.5 h-3.5" />)}

        <div className="w-px h-4 bg-neutral-200 mx-1" />

        {toolBtn(
          false,
          () => imgInputRef.current?.click(),
          'อัปโหลดรูปภาพ',
          uploading === 'image' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />,
          uploading === 'image'
        )}
        {openMediaPicker &&
          toolBtn(
            false,
            () => {
              openMediaPicker((pickedUrl) => {
                if (pickedUrl) {
                  editor.chain().focus().setImage({ src: pickedUrl }).run();
                }
              });
            },
            'เลือกจากคลังภาพ',
            <FolderOpen className="w-3.5 h-3.5" />
          )}
        {toolBtn(
          false,
          () => pdfInputRef.current?.click(),
          'แนบเอกสาร PDF',
          uploading === 'pdf' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5 text-red-600" />,
          uploading === 'pdf'
        )}

        {/* Inline Link Popover */}
        {linkPopoverOpen && (
          <div className="w-full flex flex-wrap items-center gap-1.5 mt-1 pt-1.5 border-t border-neutral-100">
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  applyLink();
                }
                if (e.key === 'Escape') {
                  setLinkPopoverOpen(false);
                }
              }}
              placeholder="วาง URL เช่น https://... หรือ /pages/..."
              autoFocus
              className="flex-1 min-w-[180px] px-2.5 py-1 rounded-lg bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-emerald-500"
            />
            {linkTargets.length > 0 && (
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) setLinkUrl(e.target.value);
                }}
                className="px-2 py-1 rounded-lg bg-neutral-50 border border-neutral-200 text-xs outline-none cursor-pointer max-w-[160px]"
              >
                <option value="">เลือกหน้าในเว็บ...</option>
                {linkTargets.map((t, i) => (
                  <option key={i} value={t.url}>
                    {t.label}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={applyLink}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" /> ตกลง
            </button>
            <button
              type="button"
              onClick={() => setLinkPopoverOpen(false)}
              className="p-1 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Actual WYSIWYG Editing Surface */}
      <div className="rounded-xl px-1 py-1 hover:bg-emerald-50/15 focus-within:bg-transparent transition-colors tiptap-visual-editor">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
