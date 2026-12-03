import { useEffect, useRef, useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import { useAppState } from '../../hooks/useAppState';
import { copyTextToClipboard } from '../../utils/copyTextToClipboard';
import { ModalDialog } from '../ui/ModalDialog';

export function ShareLinkDialog() {
  const {
    state: { shareDialog },
    actions: { closeShareDialog, showToast },
  } = useAppState();
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  if (!shareDialog) return null;

  const handleOpen = () => {
    setCopied(false);
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
  };

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(shareDialog.url);
    if (ok) {
      setCopied(true);
      showToast({ message: 'Shareable build link copied' });
      closeTimerRef.current = window.setTimeout(closeShareDialog, 700);
    } else {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  };

  return (
    <ModalDialog.Root
      open
      onClose={closeShareDialog}
      onOpen={handleOpen}
      ariaLabelledBy="share-link-dialog-title"
      style={{ maxWidth: 560 }}
    >
      <ModalDialog.Header closeLabel="Close share link dialog">
        <div className="row-wrap">
          <Link2 size={18} aria-hidden="true" />
          <h2 id="share-link-dialog-title" style={{ fontSize: 'var(--text-lg)' }}>
            Shareable build link
          </h2>
        </div>
      </ModalDialog.Header>

      <ModalDialog.Body style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <p className="secondary-text">
          Copy this link to share <strong>{shareDialog.label}</strong> with its active pack
          settings:
        </p>
        <input
          ref={inputRef}
          type="text"
          readOnly
          className="field-input mono"
          aria-label="Shareable build URL"
          value={shareDialog.url}
          onFocus={(e) => e.currentTarget.select()}
        />
      </ModalDialog.Body>

      <ModalDialog.Footer>
        <button type="button" className="btn" onClick={closeShareDialog}>
          Close
        </button>
        <button type="button" className="btn btn-primary" onClick={handleCopy}>
          {copied ? (
            <Check size={15} aria-hidden="true" />
          ) : (
            <Link2 size={15} aria-hidden="true" />
          )}
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </ModalDialog.Footer>
    </ModalDialog.Root>
  );
}
