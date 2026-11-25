'use client';
// Phase 1D — in-page confirmation dialogs.
//
// The hosted app had 14 `window.confirm(...)` calls that silently did
// nothing in the app (the native dialog never appeared, so the action
// either ran without confirmation or never ran at all). This codebase
// must contain NO window.confirm / window.alert calls: every destructive
// action is gated by this in-page dialog instead.
//
// ConfirmDialog is an accessible dialog (role="alertdialog", labelled by
// its title, Escape cancels, focus moves into the dialog on open and
// returns to the button that opened it on close). ConfirmButton renders a
// button that opens the dialog and only calls onConfirm after the user
// confirms inside the page.
import { useEffect, useRef, useState } from 'react';

export function ConfirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', onConfirm, onClose }: {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { confirmRef.current?.focus(); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message" className="card w-full max-w-md bg-white dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
        <h2 id="confirm-title" className="text-lg font-bold">{title}</h2>
        <p id="confirm-message" className="mt-2 text-sm">{message}</p>
        <div className="mt-4 flex gap-2 justify-end">
          <button type="button" onClick={onClose}>{cancelLabel}</button>
          <button type="button" ref={confirmRef} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmButton({ label, title, message, confirmLabel = 'Confirm', onConfirm, className }: {
  label: string;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void | Promise<void>;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = () => { setOpen(false); triggerRef.current?.focus(); };
  return (
    <>
      <button type="button" ref={triggerRef} className={className} onClick={() => setOpen(true)}>{label}</button>
      {open && <ConfirmDialog title={title} message={message} confirmLabel={confirmLabel} onConfirm={() => { void onConfirm(); }} onClose={close} />}
    </>
  );
}
