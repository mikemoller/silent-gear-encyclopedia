import { ArrowDown, ArrowUp } from 'lucide-react';

interface SortableColumnHeaderProps<K extends string> {
  columnKey: K;
  label: string;
  activeSortKey: K;
  sortDir: 'asc' | 'desc';
  showIndicator?: boolean;
  numeric?: boolean;
  onToggleSort: (key: K) => void;
}

export function SortableColumnHeader<K extends string>({
  columnKey,
  label,
  activeSortKey,
  sortDir,
  showIndicator = true,
  numeric = false,
  onToggleSort,
}: SortableColumnHeaderProps<K>) {
  const isActive = showIndicator && activeSortKey === columnKey;

  return (
    <th
      className={numeric ? 'num-col' : undefined}
      aria-sort={isActive ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      <button
        type="button"
        className="sort-btn"
        data-active={isActive ? 'true' : undefined}
        onClick={() => onToggleSort(columnKey)}
      >
        {label}{' '}
        {isActive ? (
          sortDir === 'asc' ? (
            <ArrowUp size={12} aria-hidden="true" />
          ) : (
            <ArrowDown size={12} aria-hidden="true" />
          )
        ) : null}
      </button>
    </th>
  );
}
