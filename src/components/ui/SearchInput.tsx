import type { Ref } from 'react';
import { Search } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  ref?: Ref<HTMLInputElement>;
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
  ref,
}: SearchInputProps) {
  return (
    <div className="codex-search">
      <Search size={15} className="codex-search-icon" aria-hidden="true" />
      <input
        ref={ref}
        type="search"
        enterKeyHint="search"
        className="field-input"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
      />
    </div>
  );
}
