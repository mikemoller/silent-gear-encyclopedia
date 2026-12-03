import { Anvil, BookOpen, Layers, Moon, Search, Sparkles, Sun } from 'lucide-react';
import { MODPACK_PRESETS } from '../../data/modpackPresets';
import { useAppState } from '../../hooks/useAppState';
import type { WorkspaceTab } from '../../types/navigation';
import type { ModpackPresetId } from '../../types/presets';
import { workspaceLoaders } from '../../utils/workspaceLoaders';

const TABS: readonly {
  id: WorkspaceTab;
  label: string;
  mobileLabel: string;
  icon: typeof Anvil;
}[] = [
  { id: 'forge', label: 'Forge Simulator', mobileLabel: 'Forge', icon: Anvil },
  { id: 'learn', label: 'Learn', mobileLabel: 'Learn', icon: BookOpen },
  { id: 'materials', label: 'Materials', mobileLabel: 'Materials', icon: Layers },
  { id: 'traits', label: 'Traits & Tools', mobileLabel: 'Traits', icon: Sparkles },
];

const IS_MAC = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform);
const SEARCH_SHORTCUT_LABEL = IS_MAC ? '⌘\u00A0K' : 'Ctrl\u00A0K';

const BRAND_MARK_SVG = (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path
      d="M10 2L17 6V14L10 18L3 14V6L10 2Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M10 6V14M6.5 8L13.5 12"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export function TopBar() {
  const {
    state: { activeTab, presetId, theme },
    actions: { navigateTab, selectPreset, toggleTheme, setPaletteOpen },
  } = useAppState();

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a
          href="#main-content"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            navigateTab('forge');
          }}
        >
          <span className="brand-mark" aria-hidden="true">
            {BRAND_MARK_SVG}
          </span>
          <span>
            Silent Gear <span className="brand-subtitle">1.21.1</span>
          </span>
        </a>

        <nav className="nav-tabs desktop-only" aria-label="Primary workspaces">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className="nav-tab"
              aria-current={activeTab === id ? 'page' : undefined}
              onClick={() => navigateTab(id)}
              onMouseEnter={() => workspaceLoaders.preloadWorkspace(id)}
              onFocus={() => workspaceLoaders.preloadWorkspace(id)}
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
              aria-label="Active pack"
              value={presetId}
              onChange={(e) => selectPreset(e.target.value as ModpackPresetId)}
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
            onClick={() => setPaletteOpen(true)}
            onMouseEnter={() => void workspaceLoaders.loadCommandPalette()}
            aria-label="Open quick search"
          >
            <span className="search-trigger-left">
              <Search size={15} strokeWidth={1.75} aria-hidden="true" />
              <span className="search-trigger-text">Search…</span>
            </span>
            <kbd className="kbd">{SEARCH_SHORTCUT_LABEL}</kbd>
          </button>

          <button
            type="button"
            className="btn btn-icon"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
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
        {TABS.map(({ id, mobileLabel, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className="nav-tab"
            aria-current={activeTab === id ? 'page' : undefined}
            onClick={() => navigateTab(id)}
            onTouchStart={() => workspaceLoaders.preloadWorkspace(id)}
          >
            <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>{mobileLabel}</span>
          </button>
        ))}
      </nav>
    </header>
  );
}
