"use client";

import { useEffect, type ReactNode } from "react";

type Props = {
  open: boolean;
  title: string;
  description?: string;
  onClose?: () => void;
  /** When true, hide the close control (e.g. forced password change). */
  locked?: boolean;
  children: ReactNode;
};

export function Modal({ open, title, description, onClose, locked, children }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !locked) onClose?.();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, locked, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 bg-sidebar/55 backdrop-blur-[2px] transition-opacity"
        onClick={() => {
          if (!locked) onClose?.();
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="relative z-10 max-h-[90vh] w-full max-w-md animate-fade-up overflow-y-auto rounded-2xl border border-sand bg-surface p-6 shadow-2xl sm:p-8"
      >
        {!locked && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-md px-2 py-1 text-sm text-muted hover:bg-canvas hover:text-navy"
          >
            Close
          </button>
        )}
        <h2 id="modal-title" className="pr-12 font-display text-2xl font-semibold text-navy">
          {title}
        </h2>
        {description && <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
