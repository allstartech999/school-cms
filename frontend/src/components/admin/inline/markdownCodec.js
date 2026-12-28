/**
 * Bidirectional codec between PostContent.jsx-compatible Markdown and TipTap HTML.
 * Keeps full compatibility with public PostContent rendering and MCP tools.
 */

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttr(str = '') {
  return escapeHtml(str).replace(/"/g, '&quot;');
}

function inlineMarkdownToHtml(raw = '') {
  if (!raw) return '';
  let out = escapeHtml(raw);
  // Links: [text](url)
  out = out.replace(/\[([^\]\n]+)\]\(([^)\n]+)\)/g, (_, text, url) => {
    const safeUrl = url.replace(/"/g, '&quot;');
    return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  });
  // Bold: **text**
  out = out.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
  // Strike: ~~text~~
  out = out.replace(/~~([^~\n]+?)~~/g, '<s>$1</s>');
  // Italic: *text*
  out = out.replace(/\*(?!\s)([^*\n]+?)(?<!\s)\*/g, '<em>$1</em>');
  return out;
}

export function markdownToHtml(markdown = '') {
  if (!markdown || !String(markdown).trim()) return '';
  const lines = String(markdown).replace(/\r\n/g, '\n').split('\n');
  const htmlParts = [];
  let paraLines = [];
  let listType = null; // 'ul' | 'ol' | null
  let listItems = [];
  let quoteLines = [];

  const flushParagraph = () => {
    if (paraLines.length > 0) {
      const joined = paraLines.map((l) => inlineMarkdownToHtml(l)).join('<br>');
      htmlParts.push(`<p>${joined}</p>`);
      paraLines = [];
    }
  };

  const flushList = () => {
    if (listType && listItems.length > 0) {
      const itemsHtml = listItems.map((it) => `<li><p>${inlineMarkdownToHtml(it)}</p></li>`).join('');
      htmlParts.push(`<${listType}>${itemsHtml}</${listType}>`);
      listType = null;
      listItems = [];
    }
  };

  const flushQuote = () => {
    if (quoteLines.length > 0) {
      const joined = quoteLines.map((l) => inlineMarkdownToHtml(l)).join('<br>');
      htmlParts.push(`<blockquote><p>${joined}</p></blockquote>`);
      quoteLines = [];
    }
  };

  const flushAll = () => {
    flushParagraph();
    flushList();
    flushQuote();
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed === '') {
      flushAll();
      continue;
    }

    // Explicit PDF embed: @[pdf:Title](url) or ![pdf:Title](url)
    const explicitPdf = trimmed.match(/^[@!]\[pdf(?::(.*?))?\]\((.*?)\)$/i);
    if (explicitPdf) {
      flushAll();
      const title = (explicitPdf[1] || '').trim();
      const url = (explicitPdf[2] || '').trim();
      htmlParts.push(`<div data-pdf-embed="true" data-title="${escapeAttr(title)}" data-url="${escapeAttr(url)}"></div>`);
      continue;
    }

    // Standalone PDF link
    const standalonePdf =
      trimmed.match(/^\[(.*?)\]\((.*?\.pdf(?:\?[^)]*)?)\)$/i) ||
      trimmed.match(/^\[(.*?\.pdf)\]\((.*?)\)$/i);
    if (standalonePdf) {
      flushAll();
      const title = (standalonePdf[1] || '').trim();
      const url = (standalonePdf[2] || '').trim();
      htmlParts.push(`<div data-pdf-embed="true" data-title="${escapeAttr(title)}" data-url="${escapeAttr(url)}"></div>`);
      continue;
    }

    // Raw PDF URL
    const rawPdf = trimmed.match(
      /^(https?:\/\/[^\s]+?\.pdf(?:\?[^\s]*)?|\/uploads\/[^\s]+?\.pdf(?:\?[^\s]*)?)$/i
    );
    if (rawPdf) {
      flushAll();
      const url = rawPdf[1].trim();
      htmlParts.push(`<div data-pdf-embed="true" data-title="" data-url="${escapeAttr(url)}"></div>`);
      continue;
    }

    // Image: ![alt](url)
    const imgMatch = trimmed.match(/^!\[(.*?)\]\((.*?)\)$/);
    if (imgMatch) {
      flushAll();
      htmlParts.push(`<img src="${escapeAttr(imgMatch[2].trim())}" alt="${escapeAttr(imgMatch[1] || '')}" />`);
      continue;
    }

    // Horizontal rule
    if (trimmed === '---') {
      flushAll();
      htmlParts.push('<hr />');
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      flushAll();
      htmlParts.push(`<h3>${inlineMarkdownToHtml(trimmed.slice(4))}</h3>`);
      continue;
    }
    if (trimmed.startsWith('## ')) {
      flushAll();
      htmlParts.push(`<h2>${inlineMarkdownToHtml(trimmed.slice(3))}</h2>`);
      continue;
    }
    if (trimmed.startsWith('# ')) {
      flushAll();
      htmlParts.push(`<h2>${inlineMarkdownToHtml(trimmed.slice(2))}</h2>`);
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      flushParagraph();
      flushList();
      quoteLines.push(trimmed.slice(2));
      continue;
    }
    if (trimmed === '>') {
      flushParagraph();
      flushList();
      quoteLines.push('');
      continue;
    }

    // Unordered list
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      flushParagraph();
      flushQuote();
      if (listType !== 'ul') flushList();
      listType = 'ul';
      listItems.push(trimmed.slice(2));
      continue;
    }

    // Ordered list
    const numMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    if (numMatch) {
      flushParagraph();
      flushQuote();
      if (listType !== 'ol') flushList();
      listType = 'ol';
      listItems.push(numMatch[1]);
      continue;
    }

    // Normal paragraph line
    flushList();
    flushQuote();
    paraLines.push(line);
  }

  flushAll();
  return htmlParts.join('');
}

function serializeInlineNode(node) {
  if (!node) return '';
  if (node.nodeType === 3) {
    return node.nodeValue || '';
  }
  if (node.nodeType !== 1) return '';
  const tag = node.tagName.toLowerCase();
  if (tag === 'br') return '\n';

  const inner = Array.from(node.childNodes).map(serializeInlineNode).join('');
  if (tag === 'strong' || tag === 'b') return inner ? `**${inner}**` : '';
  if (tag === 'em' || tag === 'i') return inner ? `*${inner}*` : '';
  if (tag === 's' || tag === 'strike' || tag === 'del') return inner ? `~~${inner}~~` : '';
  if (tag === 'a') {
    const href = node.getAttribute('href') || '#';
    return inner ? `[${inner}](${href})` : href;
  }
  if (tag === 'img') {
    const src = node.getAttribute('src') || '';
    const alt = node.getAttribute('alt') || '';
    return src ? `![${alt}](${src})` : '';
  }
  return inner;
}

function serializeBlockNode(node) {
  if (!node) return '';
  if (node.nodeType === 3) {
    return (node.nodeValue || '').trim();
  }
  if (node.nodeType !== 1) return '';
  const tag = node.tagName.toLowerCase();

  // Custom PDF embed node
  if (node.hasAttribute('data-pdf-embed')) {
    const url = (node.getAttribute('data-url') || '').trim();
    const title = (node.getAttribute('data-title') || '').trim();
    if (!url) return '';
    return title ? `@[pdf:${title}](${url})` : `@[pdf](${url})`;
  }

  if (tag === 'hr') return '---';

  if (tag === 'img') {
    const src = node.getAttribute('src') || '';
    const alt = node.getAttribute('alt') || '';
    return src ? `![${alt}](${src})` : '';
  }

  if (tag === 'h1' || tag === 'h2') {
    const text = Array.from(node.childNodes).map(serializeInlineNode).join('').trim();
    return text ? `## ${text}` : '';
  }

  if (tag === 'h3' || tag === 'h4') {
    const text = Array.from(node.childNodes).map(serializeInlineNode).join('').trim();
    return text ? `### ${text}` : '';
  }

  if (tag === 'blockquote') {
    const lines = [];
    for (const child of node.childNodes) {
      const txt = serializeBlockNode(child);
      if (txt) {
        txt.split('\n').forEach((l) => lines.push(`> ${l}`));
      }
    }
    return lines.join('\n');
  }

  if (tag === 'ul') {
    const items = [];
    for (const li of node.children) {
      if (li.tagName.toLowerCase() === 'li') {
        const text = Array.from(li.childNodes)
          .map((c) =>
            c.nodeType === 1 && c.tagName.toLowerCase() === 'p'
              ? Array.from(c.childNodes).map(serializeInlineNode).join('')
              : serializeInlineNode(c)
          )
          .join('')
          .trim();
        if (text) items.push(`- ${text}`);
      }
    }
    return items.join('\n');
  }

  if (tag === 'ol') {
    const items = [];
    let num = 1;
    for (const li of node.children) {
      if (li.tagName.toLowerCase() === 'li') {
        const text = Array.from(li.childNodes)
          .map((c) =>
            c.nodeType === 1 && c.tagName.toLowerCase() === 'p'
              ? Array.from(c.childNodes).map(serializeInlineNode).join('')
              : serializeInlineNode(c)
          )
          .join('')
          .trim();
        if (text) {
          items.push(`${num}. ${text}`);
          num += 1;
        }
      }
    }
    return items.join('\n');
  }

  if (tag === 'p') {
    // Handle standalone image inside a paragraph (TipTap wraps images sometimes)
    const inline = Array.from(node.childNodes).map(serializeInlineNode).join('');
    return inline.trim();
  }

  if (tag === 'div') {
    return Array.from(node.childNodes).map(serializeBlockNode).filter(Boolean).join('\n\n');
  }

  return Array.from(node.childNodes).map(serializeInlineNode).join('').trim();
}

export function htmlToMarkdown(html = '') {
  if (!html || !String(html).trim()) return '';
  if (typeof DOMParser === 'undefined') return '';
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const blocks = [];
  for (const child of doc.body.childNodes) {
    const md = serializeBlockNode(child);
    if (md) blocks.push(md);
  }
  return blocks.join('\n\n');
}
