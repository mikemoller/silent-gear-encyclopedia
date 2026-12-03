import type { ReactNode } from 'react';

interface WorkspaceHeaderProps {
  headingId: string;
  title: string;
  subtitle: string;
  children?: ReactNode;
}

export function WorkspaceHeader({
  headingId,
  title,
  subtitle,
  children,
}: WorkspaceHeaderProps) {
  return (
    <div className="workspace-header">
      <div className="workspace-title-block">
        <h1 id={headingId}>{title}</h1>
        <p className="workspace-subtitle">{subtitle}</p>
      </div>
      {children ? <div className="workspace-controls">{children}</div> : null}
    </div>
  );
}
