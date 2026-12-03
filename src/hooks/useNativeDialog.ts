import { useEffect, useRef } from 'react';
import type { MouseEvent, RefObject, SyntheticEvent } from 'react';

interface UseNativeDialogOptions {
  open: boolean;
  onClose: () => void;
  onOpen?: () => void;
}

export function useNativeDialog({ open, onClose, onOpen }: UseNativeDialogOptions): {
  dialogRef: RefObject<HTMLDialogElement | null>;
  handleCancel: (e: SyntheticEvent<HTMLDialogElement>) => void;
  handleBackdropClick: (e: MouseEvent<HTMLDialogElement>) => void;
} {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg || !open) return;

    const opener = document.activeElement as HTMLElement | null;
    if (!dlg.open) dlg.showModal();
    onOpenRef.current?.();

    return () => {
      if (dlg.open) dlg.close();
      opener?.focus();
    };
  }, [open]);

  const handleCancel = (e: SyntheticEvent<HTMLDialogElement>) => {
    e.preventDefault();
    onClose();
  };

  const handleBackdropClick = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) onClose();
  };

  return { dialogRef, handleCancel, handleBackdropClick };
}
