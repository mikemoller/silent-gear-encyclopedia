export function WorkspaceFallback() {
  return (
    <div className="panel empty-state" role="status" aria-live="polite">
      <p className="meta-text">Loading workspace…</p>
    </div>
  );
}
