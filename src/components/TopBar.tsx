import {
  Anvil,
  BookOpen,
  Layers,
  Moon,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react';
import { MODPACK_PRESETS, type ModpackPresetId } from '../data/presets';
import type { WorkspaceTab } from '../engine/urlState';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  presetId: ModpackPresetId;
  onPresetChange: (preset: ModpackPresetId) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
}

const TABS: { id: WorkspaceTab; label: string; icon: typeof Anvil }[] = [
  { id: 'forge', label: 'Forge Simulator', icon: Anvil },
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'materials', label: 'Materials', icon: Layers },
  { id: 'traits', label: 'Traits & Tools', icon: Sparkles },
];

export function TopBar({
  activeTab,
  onTabChange,
  presetId,
  onPresetChange,
  theme,
  onToggleTheme,
  onOpenSearch,
}: TopBarProps) {
  const isMac =
    typeof navigator !== 'undefined' && /mac/i.test(navigator.platform);

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a
          href="#main-content"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            onTabChange('forge');
          }}
        >
          <span className="brand-mark" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M8 1.5L13.5 4.75V11.25L8 14.5L2.5 11.25V4.75L8 1.5Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="M8 5V11M5.2 6.6L10.8 9.4"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span>
            Silent Gear{' '}
            <span className="brand-subtitle" style={{ color: 'var(--ink-muted)', fontWeight: 400 }}>
              1.21.1
            </span>
          </span>
        </a>

        <nav className="nav-tabs desktop-only" aria-label="Primary workspaces">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className="nav-tab"
              aria-current={activeTab === id ? 'page' : undefined}
              onClick={() => onTabChange(id)}
            >
              <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="topbar-actions">
          <label className="preset-picker" htmlFor="modpack-preset-select">
            <span className="preset-picker-label">Pack</span>
            <select
              id="modpack-preset-select"
              aria-label="Modpack preset"
              value={presetId}
              onChange={(e) => onPresetChange(e.target.value as ModpackPresetId)}
            >
              {MODPACK_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.shortName}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="btn search-trigger"
            onClick={onOpenSearch}
            aria-label="Open quick search"
          >
            <span className="search-trigger-left">
              <Search size={15} strokeWidth={1.75} aria-hidden="true" />
              <span className="search-trigger-text">Search…</span>
            </span>
            <kbd className="kbd">{isMac ? '⌘\u00A0K' : 'Ctrl\u00A0K'}</kbd>
          </button>

          <button
            type="button"
            className="btn btn-icon"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          >
            {theme === 'dark' ? (
              <Sun size={16} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Moon size={16} strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <nav className="mobile-nav" aria-label="Primary workspaces mobile">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className="nav-tab"
            aria-current={activeTab === id ? 'page' : undefined}
            onClick={() => onTabChange(id)}
          >
            <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </header>
  );
}
