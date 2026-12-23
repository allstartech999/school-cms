import React, { useCallback, useRef, useState } from 'react';
import { AlertTriangle, HelpCircle } from 'lucide-react';
import Modal from './Modal';

export function ConfirmDialog({
  open,
  title = 'ยืนยันการดำเนินการ',
  message,
  confirmLabel = 'ยืนยัน',
  cancelLabel = 'ยกเลิก',
  tone = 'primary', // 'primary' | 'danger'
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  const isDanger = tone === 'danger';

  return (
    <Modal
      open={open}
      onClose={onCancel}
      maxWidthClass="max-w-md"
      closeOnBackdrop={true}
      ariaLabel={title}
      zIndexClass="z-[70]"
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            isDanger
              ? 'bg-red-50 text-red-600 border border-red-200'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          {isDanger ? <AlertTriangle className="w-5 h-5" /> : <HelpCircle className="w-5 h-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold text-neutral-900">{title}</h3>
          <p className="text-sm text-neutral-600 mt-1.5 whitespace-pre-line leading-relaxed">
            {message}
          </p>
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 mt-6 pt-4 border-t border-neutral-100">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-sm font-medium transition cursor-pointer focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:outline-none"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`px-5 py-2.5 rounded-xl text-white text-sm font-semibold transition shadow-sm cursor-pointer focus-visible:ring-2 focus-visible:outline-none ${
            isDanger
              ? 'bg-red-600 hover:bg-red-700 focus-visible:ring-red-400'
              : 'bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-400'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function useConfirmDialog() {
  const [state, setState] = useState({
    open: false,
    title: 'ยืนยันการดำเนินการ',
    message: '',
    confirmLabel: 'ยืนยัน',
    cancelLabel: 'ยกเลิก',
    tone: 'primary',
  });
  const resolverRef = useRef(null);

  const confirm = useCallback((options) => {
    const normalized =
      typeof options === 'string'
        ? { message: options }
        : (options || {});

    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setState({
        open: true,
        title: normalized.title || 'ยืนยันการดำเนินการ',
        message: normalized.message || '',
        confirmLabel: normalized.confirmLabel || 'ยืนยัน',
        cancelLabel: normalized.cancelLabel || 'ยกเลิก',
        tone: normalized.tone || 'primary',
      });
    });
  }, []);

  const handleConfirm = useCallback(() => {
    setState((prev) => ({ ...prev, open: false }));
    if (resolverRef.current) {
      resolverRef.current(true);
      resolverRef.current = null;
    }
  }, []);

  const handleCancel = useCallback(() => {
    setState((prev) => ({ ...prev, open: false }));
    if (resolverRef.current) {
      resolverRef.current(false);
      resolverRef.current = null;
    }
  }, []);

  const dialog = (
    <ConfirmDialog
      open={state.open}
      title={state.title}
      message={state.message}
      confirmLabel={state.confirmLabel}
      cancelLabel={state.cancelLabel}
      tone={state.tone}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    />
  );

  return { confirm, confirmDialog: dialog };
}
