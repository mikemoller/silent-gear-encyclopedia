import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  Anvil,
  BookOpen,
  FlaskConical,
  Layers,
  Package,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { MODPACK_PRESETS, type ModpackPresetId } from '../data/presets';
import { GEAR_TYPES } from '../engine/data';
import type { MaterialDef, TraitDef } from '../engine/types';

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  meta: string;
  color?: string;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  materials: MaterialDef[];
  traits: TraitDef[];
  onSelectMaterial: (id: string) => void;
  onSelectTrait: (id: string) => void;
  onSelectGearType: (gearTypeId: string) => void;
  onNavigateLearn: (sectionId: string) => void;
  onSelectPreset: (presetId: ModpackPresetId) => void;
  onOpenAlloyWorkbench: () => void;
}

const GUIDE_SECTIONS = [
  { id: 'getting-started', label: 'Getting Started & Blueprints', meta: 'Learn' },
  { id: 'part-types', label: 'Part Types & Upgrades', meta: 'Learn' },
  { id: 'stations', label: 'Crafting Stations', meta: 'Learn' },
  { id: 'alloying-synergy', label: 'Alloying & Synergy (1.21.1)', meta: 'Learn' },
  { id: 'grading', label: 'Material Grading & Catalysts', meta: 'Learn' },
  { id: 'starlight', label: 'Starlight Charging & 7×7 Multiblock', meta: 'Learn' },
  { id: 'repairs', label: 'Repair Kits & Salvaging', meta: 'Learn' },
  { id: 'progression', label: 'Progression Roadmap', meta: 'Learn' },
  { id: 'reference-index', label: 'Item & Blueprint Index', meta: 'Learn' },
];

const FEATURED_GEAR_IDS = new Set([
  'pickaxe',
  'katana',
  'paxel',
  'sword',
  'bow',
  'chestplate',
]);

export function CommandPalette({
  open,
  onClose,
  materials,
  traits,
  onSelectMaterial,
  onSelectTrait,
  onSelectGearType,
  onNavigateLearn,
  onSelectPreset,
  onOpenAlloyWorkbench,
}: CommandPaletteProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      openerRef.current = document.activeElement as HTMLElement | null;
      if (!dlg.open) dlg.showModal();
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (dlg.open) {
      dlg.close();
      openerRef.current?.focus();
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = deferredQuery.trim().toLowerCase();
    const match = (s: string) => !q || s.toLowerCase().includes(q);
    const results: PaletteItem[] = [];

    // Actions & Packs
    if (match('alloy workbench mixer create custom alloy')) {
      results.push({
        id: 'act-alloy',
        group: 'Actions',
        label: 'Open Alloy Workbench',
        meta: '2–4 materials',
        onSelect: () => {
          onClose();
          onOpenAlloyWorkbench();
        },
      });
    }
    for (const p of MODPACK_PRESETS) {
      if (match(`pack preset ${p.name} ${p.description}`)) {
        results.push({
          id: `preset-${p.id}`,
          group: 'Packs',
          label: `Switch pack: ${p.shortName}`,
          meta: p.mcVersion,
          onSelect: () => {
            onSelectPreset(p.id);
            onClose();
          },
        });
      }
    }

    // Gear Types (cap to 6 featured when query is empty so Materials/Traits/Guides appear immediately)
    const gearPool = q ? GEAR_TYPES : GEAR_TYPES.filter((g) => FEATURED_GEAR_IDS.has(g.id));
    let gearCount = 0;
    for (const g of gearPool) {
      if (match(`${g.name} ${g.category} ${g.description}`)) {
        results.push({
          id: `gear-${g.id}`,
          group: 'Forge Gear Types',
          label: g.name,
          meta: `${g.category} · ${g.mainMaterialCount} main`,
          onSelect: () => {
            onSelectGearType(g.id);
            onClose();
          },
        });
        if (++gearCount >= (q ? 14 : 6)) break;
      }
    }

    // Materials (skip color subvariants unless query is typed)
    const matList = q ? materials : materials.filter((m) => !m.isVariant);
    let matCount = 0;
    for (const m of matList) {
      if (match(`${m.name} ${m.id} ${m.categories.join(' ')} ${m.ingredient}`)) {
        results.push({
          id: `mat-${m.id}`,
          group: 'Materials',
          label: m.name,
          meta: m.categories.slice(0, 2).join(', ') || m.source,
          color: m.color,
          onSelect: () => {
            onSelectMaterial(m.id);
            onClose();
          },
        });
        if (++matCount >= (q ? 16 : 8)) break;
      }
    }

    // Traits
    let traitCount = 0;
    for (const t of traits) {
      if (match(`${t.name} ${t.id} ${t.description}`)) {
        results.push({
          id: `trait-${t.id}`,
          group: 'Traits',
          label: t.name,
          meta: `Max Lv.${t.maxLevel}`,
          onSelect: () => {
            onSelectTrait(t.id);
            onClose();
          },
        });
        if (++traitCount >= (q ? 12 : 6)) break;
      }
    }

    // Learn Guide
    let learnCount = 0;
    for (const sec of GUIDE_SECTIONS) {
      if (match(`${sec.label} guide learn encyclopedia`)) {
        results.push({
          id: `learn-${sec.id}`,
          group: 'Encyclopedia',
          label: sec.label,
          meta: sec.meta,
          onSelect: () => {
            onNavigateLearn(sec.id);
            onClose();
          },
        });
        if (++learnCount >= (q ? 9 : 4)) break;
      }
    }

    return results;
  }, [
    deferredQuery,
    materials,
    traits,
    onClose,
    onOpenAlloyWorkbench,
    onSelectPreset,
    onSelectGearType,
    onSelectMaterial,
    onSelectTrait,
    onNavigateLearn,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [deferredQuery]);

  // Keep active keyboard item scrolled into view
  useEffect(() => {
    const el = itemRefs.current[activeIndex];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, items.length]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      items[activeIndex].onSelect();
    }
  };

  // Group preserving order
  const grouped = useMemo(() => {
    const out: { group: string; entries: { item: PaletteItem; flatIndex: number }[] }[] = [];
    const map = new Map<string, { item: PaletteItem; flatIndex: number }[]>();
    items.forEach((item, idx) => {
      if (!map.has(item.group)) {
        const arr: { item: PaletteItem; flatIndex: number }[] = [];
        map.set(item.group, arr);
        out.push({ group: item.group, entries: arr });
      }
      map.get(item.group)!.push({ item, flatIndex: idx });
    });
    return out;
  }, [items]);

  const activeItemId = items[activeIndex] ? `palette-opt-${items[activeIndex].id}` : undefined;

  const groupIcon = (group: string) => {
    switch (group) {
      case 'Materials':
        return <Layers size={14} aria-hidden="true" />;
      case 'Traits':
        return <Sparkles size={14} aria-hidden="true" />;
      case 'Forge Gear Types':
        return <Anvil size={14} aria-hidden="true" />;
      case 'Encyclopedia':
        return <BookOpen size={14} aria-hidden="true" />;
      case 'Packs':
        return <Package size={14} aria-hidden="true" />;
      default:
        return <FlaskConical size={14} aria-hidden="true" />;
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-label="Quick search and commands"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-inner" onKeyDown={handleKeyDown}>
        <div className="palette-input-row">
          <Search size={18} className="meta-text" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            role="combobox"
            aria-expanded={open}
            aria-controls="command-palette-listbox"
            aria-activedescendant={activeItemId}
            aria-autocomplete="list"
            className="palette-input"
            placeholder="Search materials, traits, gear, or guides…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search encyclopedia and simulator"
          />
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            onClick={onClose}
            aria-label="Close search"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div
          id="command-palette-listbox"
          className="palette-results"
          role="listbox"
          aria-label="Search results"
        >
          {items.length === 0 ? (
            <div className="empty-state">
              <p>No matches for “{query}”.</p>
              <span className="meta-text">
                Try a material (Crimson Steel, Unobtainium), a trait (Malleable, Flame Ward), or a
                gear type (Katana, Paxel).
              </span>
            </div>
          ) : (
            grouped.map((g) => (
              <div key={g.group}>
                <div className="palette-group-label">{g.group}</div>
                {g.entries.map(({ item, flatIndex }) => (
                  <button
                    key={item.id}
                    id={`palette-opt-${item.id}`}
                    ref={(el) => {
                      itemRefs.current[flatIndex] = el;
                    }}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={flatIndex === activeIndex}
                    data-active={flatIndex === activeIndex}
                    className="palette-item"
                    onMouseEnter={() => setActiveIndex(flatIndex)}
                    onClick={item.onSelect}
                  >
                    <span className="row-wrap">
                      {item.color ? (
                        <span className="swatch" style={{ backgroundColor: item.color }} />
                      ) : (
                        <span className="meta-text" style={{ display: 'inline-flex' }}>
                          {groupIcon(item.group)}
                        </span>
                      )}
                      <span>{item.label}</span>
                    </span>
                    <span className="palette-item-meta">{item.meta}</span>
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </dialog>
  );
}
