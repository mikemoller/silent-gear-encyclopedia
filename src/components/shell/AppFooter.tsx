import { useAppState } from '../../hooks/useAppState';

export function AppFooter() {
  const {
    state: { activePreset },
  } = useAppState();

  return (
    <footer className="app-footer">
      <div className="footer-inner">
        <span>
          Silent Gear Encyclopedia &amp; Forge Simulator · Unofficial community tool for Minecraft
          1.21.1 (Silent Gear 4.x).
        </span>
        <span>
          Data &amp; stat formulas derived from{' '}
          <a
            href="https://github.com/SilentChaos512/Silent-Gear"
            target="_blank"
            rel="noreferrer"
          >
            SilentChaos512/Silent-Gear
          </a>{' '}
          (MIT License, © SilentChaos512).
          {activePreset.attribution ? ` ${activePreset.attribution}` : ''}
        </span>
      </div>
    </footer>
  );
}
