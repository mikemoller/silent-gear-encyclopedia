import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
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
import { useAppState } from '../../hooks/useAppState';
import type { PaletteItem } from '../../types/ui';
import { EmptyState } from '../ui/EmptyState';
import { MaterialSwatch } from '../ui/MaterialSwatch';
import { ModalDialog } from '../ui/ModalDialog';
import { buildPaletteItems } from './buildPaletteItems';

function renderGroupIcon(group: string) {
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
}

export function CommandPalette() {
  const {
    state: { paletteOpen, materials, allTraits },
    actions: {
      setPaletteOpen,
      inspectMaterial,
      inspectTrait,
      jumpToForge,
      navigateLearn,
      selectPreset,
      setAlloyModalOpen,
    },
  } = useAppState();

  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [activeIndex, setActiveIndex] = useState(0);

  const handleClose = useCallback(() => setPaletteOpen(false), [setPaletteOpen]);
  const handleOpenAlloy = useCallback(() => setAlloyModalOpen(true), [setAlloyModalOpen]);

  const items = useMemo<PaletteItem[]>(
    () =>
      buildPaletteItems({
        query: deferredQuery,
        materials,
        traits: allTraits,
        onClose: handleClose,
        onOpenAlloyWorkbench: handleOpenAlloy,
        onSelectPreset: selectPreset,
        onSelectGearType: jumpToForge,
        onSelectMaterial: inspectMaterial,
        onSelectTrait: inspectTrait,
        onNavigateLearn: navigateLearn,
      }),
    [
      deferredQuery,
      materials,
      allTraits,
      handleClose,
      handleOpenAlloy,
      selectPreset,
      jumpToForge,
      inspectMaterial,
      inspectTrait,
      navigateLearn,
    ]
  );

  const safeActiveIndex = items.length > 0 ? Math.min(activeIndex, items.length - 1) : 0;

  // Keep active keyboard item scrolled into view
  useEffect(() => {
    const el = itemRefs.current[safeActiveIndex];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [safeActiveIndex, items.length]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[safeActiveIndex]) {
      e.preventDefault();
      items[safeActiveIndex].onSelect();
    }
  };

  const grouped = useMemo(() => {
    const out: { group: string; entries: { item: PaletteItem; flatIndex: number }[] }[] = [];
    const map = new Map<string, { item: PaletteItem; flatIndex: number }[]>();
    items.forEach((item, idx) => {
      let arr = map.get(item.group);
      if (!arr) {
        arr = [];
        map.set(item.group, arr);
        out.push({ group: item.group, entries: arr });
      }
      arr.push({ item, flatIndex: idx });
    });
    return out;
  }, [items]);

  const activeItemId = items[safeActiveIndex]
    ? `palette-opt-${items[safeActiveIndex].id}`
    : undefined;

  return (
    <ModalDialog.Root
      open={paletteOpen}
      onClose={handleClose}
      onOpen={() => {
        setQuery('');
        setActiveIndex(0);
        window.requestAnimationFrame(() => inputRef.current?.focus());
      }}
      ariaLabel="Quick search and commands"
      onKeyDown={handleKeyDown}
    >
      <div className="palette-input-row">
        <Search size={18} className="meta-text" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          enterKeyHint="search"
          role="combobox"
          aria-expanded={paletteOpen}
          aria-controls="command-palette-listbox"
          aria-activedescendant={activeItemId}
          aria-autocomplete="list"
          className="palette-input"
          placeholder="Search materials, traits, gear, or guides…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          aria-label="Search encyclopedia and simulator"
        />
        <button
          type="button"
          className="btn btn-ghost btn-icon btn-sm"
          onClick={handleClose}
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
          <EmptyState message={`No matches for “${query}”.`}>
            <span className="meta-text">
              Try a material (Crimson Steel, Unobtainium), a trait (Malleable, Flame Ward), or a
              gear type (Katana, Paxel).
            </span>
          </EmptyState>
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
                  aria-selected={flatIndex === safeActiveIndex}
                  data-active={flatIndex === safeActiveIndex}
                  className="palette-item"
                  onMouseEnter={() => setActiveIndex(flatIndex)}
                  onClick={item.onSelect}
                >
                  <span className="row-wrap">
                    {item.color ? (
                      <MaterialSwatch color={item.color} />
                    ) : (
                      <span className="meta-text" style={{ display: 'inline-flex' }}>
                        {renderGroupIcon(item.group)}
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
    </ModalDialog.Root>
  );
}
