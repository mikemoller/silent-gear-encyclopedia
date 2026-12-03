import type { CSSProperties, ReactNode } from 'react';

interface EmptyStateProps {
  message: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export function EmptyState({ message, style, children }: EmptyStateProps) {
  return (
    <div className="empty-state" style={style}>
      <p>{message}</p>
      {children}
    </div>
  );
}
