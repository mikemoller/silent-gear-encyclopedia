import { createContext, use } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { X } from 'lucide-react';
import { useNativeDialog } from '../../hooks/useNativeDialog';

interface ModalDialogContextValue {
  onClose: () => void;
}

const ModalDialogContext = createContext<ModalDialogContextValue | null>(null);

interface ModalDialogRootProps {
  open: boolean;
  onClose: () => void;
  onOpen?: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  style?: CSSProperties;
  onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void;
  children: ReactNode;
}

function ModalDialogRoot({
  open,
  onClose,
  onOpen,
  ariaLabel,
  ariaLabelledBy,
  style,
  onKeyDown,
  children,
}: ModalDialogRootProps) {
  const { dialogRef, handleCancel, handleBackdropClick } = useNativeDialog({
    open,
    onClose,
    onOpen,
  });

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      style={style}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      <ModalDialogContext value={{ onClose }}>
        <div className="dialog-inner" onKeyDown={onKeyDown}>
          {children}
        </div>
      </ModalDialogContext>
    </dialog>
  );
}

interface ModalDialogHeaderProps {
  closeLabel: string;
  children: ReactNode;
}

function ModalDialogHeader({ closeLabel, children }: ModalDialogHeaderProps) {
  const ctx = use(ModalDialogContext);
  return (
    <div className="dialog-head">
      {children}
      <button
        type="button"
        className="btn btn-ghost btn-icon btn-sm"
        onClick={ctx?.onClose}
        aria-label={closeLabel}
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

interface ModalDialogBodyProps {
  style?: CSSProperties;
  children: ReactNode;
}

function ModalDialogBody({ style, children }: ModalDialogBodyProps) {
  return (
    <div className="dialog-body" style={style}>
      {children}
    </div>
  );
}

interface ModalDialogFooterProps {
  children: ReactNode;
}

function ModalDialogFooter({ children }: ModalDialogFooterProps) {
  return <div className="dialog-foot">{children}</div>;
}

export const ModalDialog = {
  Root: ModalDialogRoot,
  Header: ModalDialogHeader,
  Body: ModalDialogBody,
  Footer: ModalDialogFooter,
};
