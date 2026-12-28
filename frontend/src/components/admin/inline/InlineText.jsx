import React, { useEffect, useRef } from 'react';

/**
 * InlineText
 * Public mode (`!editable`): renders plain element with zero overhead.
 * Edit mode (`editable`): renders contentEditable element with subtle hover/focus
 * outline and caret-safe syncing.
 */
export default function InlineText({
  editable = false,
  value = '',
  onChange,
  as: Tag = 'span',
  className = '',
  placeholder = 'คลิกเพื่อพิมพ์...',
  multiline = false,
  stopClick = true,
  hideWhenEmpty = false,
}) {
  const ref = useRef(null);
  const strValue = value == null ? '' : String(value);

  useEffect(() => {
    if (!editable || !ref.current) return;
    // Never overwrite textContent while the user is actively typing in this element
    if (document.activeElement === ref.current) return;
    if (ref.current.textContent !== strValue) {
      ref.current.textContent = strValue;
    }
  }, [editable, strValue]);

  if (!editable) {
    if (hideWhenEmpty && !strValue) return null;
    return <Tag className={className}>{strValue}</Tag>;
  }

  return (
    <Tag
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-multiline={multiline || undefined}
      data-placeholder={placeholder}
      spellCheck={false}
      onInput={(e) => {
        const next = e.currentTarget.textContent || '';
        onChange?.(next);
      }}
      onBlur={(e) => {
        const next = e.currentTarget.textContent || '';
        if (next !== strValue) {
          onChange?.(next);
        }
      }}
      onKeyDown={(e) => {
        if (!multiline && e.key === 'Enter') {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      onPaste={(e) => {
        e.preventDefault();
        const text = e.clipboardData.getData('text/plain') || '';
        const cleaned = multiline ? text : text.replace(/\r?\n/g, ' ');
        if (document.queryCommandSupported?.('insertText')) {
          document.execCommand('insertText', false, cleaned);
        } else {
          const sel = window.getSelection();
          if (sel && sel.rangeCount > 0) {
            const range = sel.getRangeAt(0);
            range.deleteContents();
            range.insertNode(document.createTextNode(cleaned));
            range.collapse(false);
          }
        }
      }}
      onClick={(e) => {
        if (stopClick) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      className={`${className} inline-editable-text outline-none hover:outline-dashed hover:outline-1 hover:outline-emerald-400/80 focus:outline-2 focus:outline-emerald-500 rounded-[4px] cursor-text transition-[outline-color] empty:before:content-[attr(data-placeholder)] empty:before:opacity-45 empty:before:pointer-events-none`}
    />
  );
}
