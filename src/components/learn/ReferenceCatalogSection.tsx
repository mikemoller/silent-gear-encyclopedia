import { useDeferredValue, useMemo, useState } from 'react';
import { REFERENCE_CATALOG } from '../../data/referenceCatalog';
import { EmptyState } from '../ui/EmptyState';
import { SearchInput } from '../ui/SearchInput';

const REFERENCE_CATEGORIES = [
  'All',
  'Station',
  'Upgrade',
  'Catalyst',
  'Repair Kit',
  'Blueprint',
  'Material',
] as const;

export function ReferenceCatalogSection() {
  const [refQuery, setRefQuery] = useState('');
  const deferredRefQuery = useDeferredValue(refQuery);
  const [refCategory, setRefCategory] = useState<string>('All');

  const filteredReference = useMemo(() => {
    const q = deferredRefQuery.trim().toLowerCase();
    return REFERENCE_CATALOG.filter((item) => {
      if (refCategory !== 'All' && item.category !== refCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.details.toLowerCase().includes(q)
      );
    });
  }, [deferredRefQuery, refCategory]);

  return (
    <section id="reference-index" className="guide-section">
      <h2>Stations, Blueprints, Catalysts &amp; Upgrades Index</h2>
      <p>
        Filter Silent Gear stations, upgrades, catalysts, and repair kits by category or search by
        name and function.
      </p>

      <div className="codex-toolbar">
        <SearchInput
          value={refQuery}
          onChange={setRefQuery}
          placeholder="Filter stations, upgrades, catalysts, repair kits…"
          ariaLabel="Filter item reference index"
        />

        <div className="gear-pill-row" role="group" aria-label="Reference categories">
          {REFERENCE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className="gear-pill"
              aria-pressed={refCategory === cat}
              onClick={() => setRefCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Item / block</th>
              <th>Category</th>
              <th>Function &amp; notes</th>
            </tr>
          </thead>
          <tbody>
            {filteredReference.length === 0 ? (
              <tr>
                <td colSpan={3}>
                  <EmptyState
                    message={`No reference entries match “${refQuery}”.`}
                    style={{ paddingBlock: 'var(--space-5)' }}
                  >
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        setRefQuery('');
                        setRefCategory('All');
                      }}
                    >
                      Clear filters
                    </button>
                  </EmptyState>
                </td>
              </tr>
            ) : (
              filteredReference.map((entry) => (
                <tr key={entry.name}>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <strong>{entry.name}</strong>
                  </td>
                  <td>
                    <span className="chip">{entry.category}</span>
                  </td>
                  <td>
                    <div>{entry.summary}</div>
                    <div className="meta-text" style={{ marginTop: 2 }}>
                      {entry.details}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
