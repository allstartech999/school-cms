import React, { useState } from 'react';
import { ExternalLink, ZoomIn, X, FileText } from 'lucide-react';
import PdfViewerBlock from './PdfViewerBlock';

/**
 * PostContent Component
 * Renders Markdown-formatted news content including embedded images, photo galleries, headings, lists, and links.
 */
export default function PostContent({ content }) {
  const [activeZoomImg, setActiveZoomImg] = useState(null);

  if (!content) return null;

  // Split into lines and group into structured blocks
  const lines = content.split('\n');
  const rawBlocks = [];
  let currentParagraph = [];

  const flushParagraph = () => {
    if (currentParagraph.length > 0) {
      const text = currentParagraph.join('\n').trim();
      if (text) {
        rawBlocks.push({ type: 'paragraph', text });
      }
      currentParagraph = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // PDF Embed block: @[pdf:Title](url) or ![pdf:Title](url) or @[pdf](url)
    const explicitPdfMatch = trimmed.match(/^[@!]\[pdf(?::(.*?))?\]\((.*?)\)$/i);
    if (explicitPdfMatch) {
      flushParagraph();
      rawBlocks.push({
        type: 'pdf',
        title: explicitPdfMatch[1] ? explicitPdfMatch[1].trim() : '',
        url: explicitPdfMatch[2].trim()
      });
      continue;
    }

    // Standalone PDF link on its own line: [Title](...pdf) or [Title.pdf](url)
    const standalonePdfLink = trimmed.match(/^\[(.*?)\]\((.*?\.pdf(?:\?[^)]*)?)\)$/i) || 
                              trimmed.match(/^\[(.*?\.pdf)\]\((.*?)\)$/i);
    if (standalonePdfLink) {
      flushParagraph();
      rawBlocks.push({
        type: 'pdf',
        title: standalonePdfLink[1].trim(),
        url: standalonePdfLink[2].trim()
      });
      continue;
    }

    // Raw standalone PDF URL on its own line: https://...something.pdf or /uploads/...something.pdf
    const rawPdfUrlMatch = trimmed.match(/^(https?:\/\/[^\s]+?\.pdf(?:\?[^\s]*)?|\/uploads\/[^\s]+?\.pdf(?:\?[^\s]*)?)$/i);
    if (rawPdfUrlMatch) {
      flushParagraph();
      rawBlocks.push({
        type: 'pdf',
        title: '',
        url: rawPdfUrlMatch[1].trim()
      });
      continue;
    }

    // Markdown Image: ![alt](url)
    const imgMatch = trimmed.match(/^!\[(.*?)\]\((.*?)\)$/);
    if (imgMatch) {
      flushParagraph();
      rawBlocks.push({ type: 'image', alt: imgMatch[1], url: imgMatch[2] });
    } else if (trimmed.startsWith('### ')) {
      flushParagraph();
      rawBlocks.push({ type: 'h3', text: trimmed.replace(/^###\s+/, '') });
    } else if (trimmed.startsWith('## ')) {
      flushParagraph();
      rawBlocks.push({ type: 'h2', text: trimmed.replace(/^##\s+/, '') });
    } else if (trimmed.startsWith('# ')) {
      flushParagraph();
      rawBlocks.push({ type: 'h1', text: trimmed.replace(/^#\s+/, '') });
    } else if (trimmed === '---') {
      flushParagraph();
      rawBlocks.push({ type: 'hr' });
    } else if (trimmed.startsWith('> ')) {
      flushParagraph();
      const quoteText = trimmed.slice(2);
      const prev = rawBlocks[rawBlocks.length - 1];
      if (prev && prev.type === 'blockquote') {
        prev.text += '\n' + quoteText;
      } else {
        rawBlocks.push({ type: 'blockquote', text: quoteText });
      }
    } else if (trimmed === '>') {
      flushParagraph();
      const prev = rawBlocks[rawBlocks.length - 1];
      if (prev && prev.type === 'blockquote') {
        prev.text += '\n';
      } else {
        rawBlocks.push({ type: 'blockquote', text: '' });
      }
    } else if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
      flushParagraph();
      rawBlocks.push({ type: 'bullet', text: trimmed.replace(/^[\*\-]\s+/, '') });
    } else if (/^\d+\.\s+/.test(trimmed)) {
      flushParagraph();
      const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
      rawBlocks.push({ type: 'numbered', num: numMatch[1], text: numMatch[2] });
    } else if (trimmed === '') {
      flushParagraph();
    } else {
      currentParagraph.push(line);
    }
  }
  flushParagraph();

  // Group consecutive images into a single gallery block for better layout
  const blocks = [];
  let currentImageGroup = [];

  const flushImageGroup = () => {
    if (currentImageGroup.length > 0) {
      blocks.push({
        type: 'gallery',
        images: [...currentImageGroup]
      });
      currentImageGroup = [];
    }
  };

  for (const block of rawBlocks) {
    if (block.type === 'image') {
      currentImageGroup.push(block);
    } else {
      flushImageGroup();
      blocks.push(block);
    }
  }
  flushImageGroup();

  // Helper to render inline markdown (links, bold, italic, strikethrough)
  const renderInline = (str) => {
    if (!str) return null;
    const tokens = [];
    let remaining = str;
    let keyIdx = 0;

    const regex = /(\[[^\]\n]+\]\([^)\n]+\)|\*\*[^*\n]+?\*\*|~~[^~\n]+?~~|\*(?!\s)[^*\n]+?(?<!\s)\*)/;
    while (remaining) {
      const match = remaining.match(regex);
      if (!match) {
        tokens.push(remaining);
        break;
      }
      const matchIdx = match.index;
      if (matchIdx > 0) {
        tokens.push(remaining.slice(0, matchIdx));
      }
      const tokenStr = match[0];
      if (tokenStr.startsWith('[')) {
        const linkM = tokenStr.match(/^\[(.*?)\]\((.*?)\)$/);
        if (linkM) {
          const isPdf = /\.pdf(?:\?.*)?$/i.test(linkM[2]) || /\.pdf$/i.test(linkM[1]);
          const href = linkM[2].trim();
          // Sanitize href to prevent javascript: or data: XSS
          const isSafeUrl = /^(https?:\/\/|\/|mailto:|tel:)/i.test(href);
          const safeHref = isSafeUrl ? href : '#';
          tokens.push(
            <a 
              key={`link-${keyIdx++}`} 
              href={safeHref} 
              target="_blank" 
              rel="noopener noreferrer" 
              className={isPdf
                ? "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-medium transition border border-red-200/60 text-xs sm:text-sm mx-1 align-baseline shadow-2xs max-w-full wrap-anywhere"
                : "text-emerald-700 hover:text-emerald-800 underline font-medium inline-flex items-center gap-1 transition max-w-full wrap-anywhere"
              }
            >
              {isPdf && <FileText className="w-3.5 h-3.5 text-red-600 shrink-0" />}
              <span>{linkM[1]}</span>
              <ExternalLink className="w-3.5 h-3.5 inline-block opacity-75 shrink-0" />
            </a>
          );
        }
      } else if (tokenStr.startsWith('**')) {
        const boldText = tokenStr.slice(2, -2);
        tokens.push(
          <strong key={`bold-${keyIdx++}`} className="font-semibold text-neutral-900">
            {renderInline(boldText)}
          </strong>
        );
      } else if (tokenStr.startsWith('~~')) {
        const strikeText = tokenStr.slice(2, -2);
        tokens.push(
          <del key={`strike-${keyIdx++}`} className="line-through text-neutral-500">
            {renderInline(strikeText)}
          </del>
        );
      } else if (tokenStr.startsWith('*')) {
        const italicText = tokenStr.slice(1, -1);
        tokens.push(
          <em key={`italic-${keyIdx++}`} className="italic text-neutral-800">
            {renderInline(italicText)}
          </em>
        );
      }
      remaining = remaining.slice(matchIdx + tokenStr.length);
    }
    return tokens;
  };

  return (
    <div className="min-w-0 max-w-full space-y-5 text-neutral-700 text-sm sm:text-base leading-relaxed sm:leading-loose wrap-anywhere">
      {blocks.map((block, idx) => {
        // Image Gallery (1 or multiple consecutive images)
        if (block.type === 'gallery') {
          const imgCount = block.images.length;
          const gridCols = imgCount === 1 
            ? 'grid-cols-1' 
            : imgCount === 2 
              ? 'grid-cols-1 sm:grid-cols-2' 
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

          return (
            <div key={`gallery-${idx}`} className={`grid ${gridCols} gap-4 my-6`}>
              {block.images.map((imgItem, imgIdx) => (
                <div 
                  key={imgIdx} 
                  className="group relative rounded-2xl overflow-hidden border border-neutral-200/90 bg-neutral-100 shadow-xs hover:shadow-md transition duration-300"
                >
                  <div 
                    className={`cursor-pointer overflow-hidden ${imgCount === 1 ? 'max-h-[520px]' : 'aspect-4/3'}`}
                    onClick={() => setActiveZoomImg(imgItem)}
                  >
                    <img 
                      src={imgItem.url} 
                      alt={imgItem.alt || 'ภาพประกอบข่าว'} 
                      loading="lazy"
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-500"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.style.display = 'none';
                      }}
                    />
                    <div className="absolute inset-0 bg-neutral-950/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                      <span className="p-2.5 rounded-full bg-white/90 text-neutral-800 shadow-md transform translate-y-2 group-hover:translate-y-0 transition">
                        <ZoomIn className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                  {imgItem.alt && (
                    <div className="p-3 text-xs text-neutral-600 bg-white/95 border-t border-neutral-100 font-medium">
                      {imgItem.alt}
                    </div>
                  )}
                </div>
              ))}
            </div>
          );
        }

        // Embedded PDF Block
        if (block.type === 'pdf') {
          return (
            <PdfViewerBlock
              key={`pdf-${idx}`}
              url={block.url}
              title={block.title}
            />
          );
        }

        // Headings (distinct semantic hierarchy)
        if (block.type === 'h1') {
          return (
            <h2 key={idx} className="text-xl sm:text-2xl font-extrabold text-neutral-950 pt-4 pb-1.5 border-b border-neutral-200 flex items-center gap-2.5">
              <span className="w-1.5 h-6 bg-emerald-600 rounded-full inline-block shrink-0" />
              <span>{renderInline(block.text)}</span>
            </h2>
          );
        }

        if (block.type === 'h2') {
          return (
            <h3 key={idx} className="text-lg sm:text-xl font-bold text-neutral-950 pt-3 pb-1 border-b border-neutral-100 flex items-center gap-2.5">
              <span className="w-1.5 h-5 bg-emerald-600 rounded-full inline-block shrink-0" />
              <span>{renderInline(block.text)}</span>
            </h3>
          );
        }

        if (block.type === 'h3') {
          return (
            <h4 key={idx} className="text-base sm:text-lg font-bold text-neutral-900 pt-2 flex items-center gap-2">
              <span className="w-1 h-4 bg-emerald-500 rounded-full inline-block shrink-0" />
              <span>{renderInline(block.text)}</span>
            </h4>
          );
        }

        // Blockquote
        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={idx}
              className="border-l-4 border-emerald-500 bg-emerald-50/50 pl-4 pr-3 py-3 rounded-r-xl text-neutral-700 italic whitespace-pre-line"
            >
              {renderInline(block.text)}
            </blockquote>
          );
        }

        // Bullet items
        if (block.type === 'bullet') {
          return (
            <div key={idx} className="flex items-start gap-2.5 ml-2 sm:ml-4">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2.5 shrink-0" />
              <div className="text-neutral-800">{renderInline(block.text)}</div>
            </div>
          );
        }

        // Numbered items
        if (block.type === 'numbered') {
          return (
            <div key={idx} className="flex items-start gap-2.5 ml-2 sm:ml-4">
              <span className="font-semibold text-emerald-700 min-w-5">{block.num}.</span>
              <div className="text-neutral-800">{renderInline(block.text)}</div>
            </div>
          );
        }

        // Horizontal Rule
        if (block.type === 'hr') {
          return <hr key={idx} className="border-t border-neutral-200/80 my-6" />;
        }

        // Regular Paragraph
        return (
          <p key={idx} className="whitespace-pre-line text-neutral-800 leading-relaxed sm:leading-loose">
            {renderInline(block.text)}
          </p>
        );
      })}

      {/* Lightbox / Zoom Modal */}
      {activeZoomImg && (
        <div 
          className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveZoomImg(null)}
        >
          <div className="relative max-w-5xl max-h-[92vh] overflow-hidden rounded-2xl bg-white shadow-2xl">
            <button 
              onClick={() => setActiveZoomImg(null)}
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-neutral-900/80 hover:bg-neutral-900 text-white flex items-center justify-center transition cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <img 
              src={activeZoomImg.url} 
              alt={activeZoomImg.alt} 
              className="w-full h-auto max-h-[85vh] object-contain mx-auto"
            />
            {activeZoomImg.alt && (
              <div className="p-3 text-center text-sm font-medium text-neutral-700 bg-neutral-50 border-t border-neutral-200">
                {activeZoomImg.alt}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
