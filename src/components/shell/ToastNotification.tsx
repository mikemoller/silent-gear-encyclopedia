import { useEffect, useRef, useState } from 'react';
import { useAppState } from '../../hooks/useAppState';

export function ToastNotification() {
  const {
    state: { toast },
    actions: { showToast },
  } = useAppState();
  const [paused, setPaused] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = popoverRef.current;
    if (!el) return;
    if (toast) {
      try {
        if (typeof el.showPopover === 'function' && !el.matches(':popover-open')) {
          el.showPopover();
        }
      } catch {
        // Fallback: regular fixed overlay
      }
    } else {
      try {
        if (typeof el.hidePopover === 'function' && el.matches(':popover-open')) {
          el.hidePopover();
        }
      } catch {
        // Ignore if already closed
      }
    }
  }, [toast]);

  useEffect(() => {
    if (!toast || paused) return;
    const ms = toast.onUndo ? 6000 : 2800;
    const id = window.setTimeout(() => showToast(null), ms);
    return () => window.clearTimeout(id);
  }, [toast, paused, showToast]);

  return (
    <div
      ref={popoverRef}
      popover="manual"
      className="toast-popover"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {toast ? (
        <div className="toast-bar">
          <span>{toast.message}</span>
          {toast.onUndo ? (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                setPaused(false);
                toast.onUndo?.();
              }}
            >
              {toast.undoLabel ?? 'Undo'}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
