import { useDeferredValue, useMemo, useState } from 'react';
import { PART_TYPE_LABELS } from '../../engine/catalog/partTypeLabels';
import type { MaterialDef, PartTypeId, TraitDef } from '../../types/gear';
import { cleanTraitDescription } from '../../utils/cleanTraitDescription';
import { formatInt } from '../../utils/formatInt';
import { EmptyState } from '../ui/EmptyState';
import { MaterialSwatch } from '../ui/MaterialSwatch';
import { SearchInput } from '../ui/SearchInput';

interface TraitSourceEntry {
  material: MaterialDef;
  partType: PartTypeId;
  level: number;
}

interface TraitsIndexViewProps {
  traits: TraitDef[];
  traitMap: Map<string, TraitDef>;
  materials: MaterialDef[];
  selectedTraitId: string | null;
  onSelectTrait: (id: string | null) => void;
  onInspectMaterial: (materialId: string) => void;
}

export function TraitsIndexView({
  traits,
  traitMap,
  materials,
  selectedTraitId,
  onSelectTrait,
  onInspectMaterial,
}: TraitsIndexViewProps) {
  const [traitQuery, setTraitQuery] = useState('');
  const deferredTraitQuery = useDeferredValue(traitQuery);

  // Pre-sort source entries once inside useMemo (never mutate in render)
  const traitSourcesMap = useMemo(() => {
    const map = new Map<string, TraitSourceEntry[]>();
    for (const m of materials) {
      if (m.isVariant || m.source === 'alloy') continue;
      for (const [pt, pd] of Object.entries(m.parts)) {
        for (const tref of pd.traits) {
          let list = map.get(tref.trait);
          if (!list) {
            list = [];
            map.set(tref.trait, list);
          }
          list.push({
            material: m,
            partType: pt as PartTypeId,
            level: tref.level,
          });
        }
      }
    }
    for (const list of map.values()) {
      list.sort((a, b) => b.level - a.level);
    }
    return map;
  }, [materials]);

  const filteredTraits = useMemo(() => {
    const q = deferredTraitQuery.trim().toLowerCase();
    return traits
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
      )
      .toSorted((a, b) => {
        const aHas = (traitSourcesMap.get(a.id)?.length ?? 0) > 0 ? 0 : 1;
        const bHas = (traitSourcesMap.get(b.id)?.length ?? 0) > 0 ? 0 : 1;
        if (aHas !== bHas) return aHas - bHas;
        return a.name.localeCompare(b.name);
      });
  }, [traits, deferredTraitQuery, traitSourcesMap]);

  const selectedTrait =
    (selectedTraitId ? traitMap.get(selectedTraitId) : null) ?? filteredTraits[0] ?? null;

  const selectedSources = selectedTrait ? (traitSourcesMap.get(selectedTrait.id) ?? []) : [];

  return (
    <div>
      <div className="codex-toolbar">
        <SearchInput
          value={traitQuery}
          onChange={setTraitQuery}
          placeholder="Search traits by name or effect (Malleable, Flame Ward, Bastion)…"
          ariaLabel="Search traits"
        />
        <span className="num meta-text">{formatInt(filteredTraits.length)} traits</span>
      </div>

      <div className="traits-grid">
        <div className="trait-list-panel traits-pane-scroll">
          {filteredTraits.length === 0 ? (
            <EmptyState message={`No traits match “${traitQuery}”.`}>
              <button type="button" className="btn btn-sm" onClick={() => setTraitQuery('')}>
                Clear search
              </button>
            </EmptyState>
          ) : (
            filteredTraits.map((t) => {
              const sourcesCount = traitSourcesMap.get(t.id)?.length ?? 0;
              return (
                <button
                  key={t.id}
                  type="button"
                  className="trait-row-btn"
                  data-selected={selectedTrait?.id === t.id}
                  onClick={() => onSelectTrait(t.id)}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>{t.name}</div>
                    <p className="secondary-text" style={{ marginTop: 2 }}>
                      {cleanTraitDescription(t.description)}
                    </p>
                  </div>
                  <div className="stack-xs" style={{ alignItems: 'flex-end', flexShrink: 0 }}>
                    <span className="chip num">Max {t.maxLevel}</span>
                    <span className="meta-text num">
                      {sourcesCount} {sourcesCount === 1 ? 'source' : 'sources'}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <aside aria-label="Trait details and material sources">
          {selectedTrait ? (
            <div className="panel panel-tight traits-pane-scroll stack-md">
              <div className="row-between">
                <h2 style={{ fontSize: 'var(--text-lg)' }}>{selectedTrait.name}</h2>
                <span className="chip chip-neutral-strong num">
                  Max level {selectedTrait.maxLevel}
                </span>
              </div>

              <p style={{ color: 'var(--ink-primary)', lineHeight: 1.55 }}>
                {cleanTraitDescription(selectedTrait.description)}
              </p>

              {selectedTrait.extraInfo.length > 0 ? (
                <div className="well stack-xs">
                  {selectedTrait.extraInfo.map((line, i) => (
                    <div key={i} className="secondary-text">
                      {line}
                    </div>
                  ))}
                </div>
              ) : null}

              <div
                className="stack-sm"
                style={{
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: 'var(--space-3)',
                }}
              >
                <h3 style={{ fontSize: 'var(--text-sm)' }}>
                  Materials granting {selectedTrait.name}
                </h3>
                {selectedSources.length === 0 ? (
                  <p className="secondary-text">
                    Granted by a specialty upgrade, part, or modpack material rather than base
                    materials in this pack.
                  </p>
                ) : (
                  <div className="stack-xs">
                    {selectedSources.map((src, idx) => (
                      <button
                        key={`${src.material.id}-${src.partType}-${idx}`}
                        type="button"
                        className="btn btn-sm"
                        style={{ justifyContent: 'space-between' }}
                        onClick={() => onInspectMaterial(src.material.id)}
                      >
                        <span className="row-wrap">
                          <MaterialSwatch color={src.material.color} />
                          <span>{src.material.name}</span>
                        </span>
                        <span className="num meta-text">
                          {PART_TYPE_LABELS[src.partType]?.short ?? src.partType} · Lv.{src.level}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
