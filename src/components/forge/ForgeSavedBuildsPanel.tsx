import { memo } from 'react';
import { Link2, Trash2 } from 'lucide-react';
import { GEAR_TYPE_BY_ID } from '../../engine/catalog/gearTypeById';
import type { GearBuild } from '../../types/gear';

interface ForgeSavedBuildsPanelProps {
  savedBuilds: GearBuild[];
  onLoadBuild: (build: GearBuild) => void;
  onCompareBuild: (build: GearBuild) => void;
  onCopyShareLink: (build: GearBuild) => Promise<boolean>;
  onDeleteBuild: (id: string) => void;
}

export const ForgeSavedBuildsPanel = memo(function ForgeSavedBuildsPanel({
  savedBuilds,
  onLoadBuild,
  onCompareBuild,
  onCopyShareLink,
  onDeleteBuild,
}: ForgeSavedBuildsPanelProps) {
  if (savedBuilds.length === 0) return null;

  return (
    <div className="panel panel-tight">
      <div className="panel-header" style={{ marginBottom: 'var(--space-2)' }}>
        <h3 className="panel-title">Saved builds ({savedBuilds.length})</h3>
      </div>
      <div className="stat-rows">
        {savedBuilds.map((sb) => (
          <div key={sb.id} className="stat-row">
            <button
              type="button"
              className="row-select-btn"
              style={{
                flex: 1,
                minWidth: 0,
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 1,
              }}
              onClick={() => onLoadBuild(structuredClone(sb))}
            >
              <span className="mat-name">{sb.name}</span>
              <span className="mat-sub">
                {GEAR_TYPE_BY_ID.get(sb.gearTypeId)?.name ?? sb.gearTypeId}
              </span>
            </button>
            <div className="row-wrap" style={{ flexShrink: 0 }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onCompareBuild(structuredClone(sb))}
              >
                Compare
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-icon btn-sm"
                aria-label={`Copy shareable link for ${sb.name}`}
                title="Copy shareable link"
                onClick={() => void onCopyShareLink(sb)}
              >
                <Link2 size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-icon btn-sm"
                aria-label={`Remove saved build ${sb.name}`}
                onClick={() => onDeleteBuild(sb.id)}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});
