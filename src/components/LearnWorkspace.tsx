import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  PROGRESSION_TIERS,
  REFERENCE_CATALOG,
  STATIONS,
} from '../data/encyclopedia';
import type { ModpackPreset } from '../data/presets';
import {
  GRADER_CATALYSTS,
  GRADE_BONUS_PERCENT,
  GRADES,
  PART_TYPE_LABELS,
  REPAIR_KIT_TIERS,
  STARLIGHT_TIERS,
} from '../engine/data';
import { formatInt, formatPercent } from '../engine/format';

interface LearnWorkspaceProps {
  initialSection?: string;
  onSectionChange?: (sectionId: string) => void;
  activePreset: ModpackPreset;
  onJumpToForge: (gearTypeId?: string) => void;
  onJumpToTools: (subTab?: 'traits' | 'grader' | 'starlight' | 'repair') => void;
}

const TOC_ITEMS = [
  { id: 'getting-started', label: 'Getting Started' },
  { id: 'part-types', label: 'Parts & Upgrades' },
  { id: 'stations', label: 'Crafting Stations' },
  { id: 'alloying-synergy', label: 'Alloying & Synergy' },
  { id: 'grading', label: 'Material Grading' },
  { id: 'starlight', label: 'Starlight Charging' },
  { id: 'repairs', label: 'Repair Kits & Salvaging' },
  { id: 'progression', label: 'Progression Roadmap' },
  { id: 'reference-index', label: 'Item & Blueprint Index' },
];

export function LearnWorkspace({
  initialSection,
  onSectionChange,
  activePreset,
  onJumpToForge,
  onJumpToTools,
}: LearnWorkspaceProps) {
  const [activeSection, setActiveSection] = useState(initialSection ?? 'getting-started');
  const [chargerTier, setChargerTier] = useState<1 | 2 | 3>(3);
  const [refQuery, setRefQuery] = useState('');
  const deferredRefQuery = useDeferredValue(refQuery);
  const [refCategory, setRefCategory] = useState<string>('All');

  useEffect(() => {
    if (initialSection) {
      setActiveSection(initialSection);
      const el = document.getElementById(initialSection);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [initialSection]);

  // Live scroll-spy so left TOC tracks the visible chapter
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const sections = TOC_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const nextId = visible[0].target.id;
          setActiveSection(nextId);
        }
      },
      { rootMargin: '-12% 0px -65% 0px', threshold: 0 }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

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

  const activeChargerMeta = STARLIGHT_TIERS.find((t) => t.tier === chargerTier)!;

  return (
    <section aria-labelledby="learn-heading">
      <div className="workspace-header">
        <div className="workspace-title-block">
          <h1 id="learn-heading">Learn Silent Gear</h1>
          <p className="workspace-subtitle">
            Silent Gear 1.21.1 handbook covering blueprints, alloying, grading, starlight charging,
            and repair kits.
          </p>
        </div>
        <div className="workspace-controls">
          <button type="button" className="btn" onClick={() => onJumpToTools('grader')}>
            Grader odds calculator
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onJumpToForge()}>
            Open Forge Simulator
          </button>
        </div>
      </div>

      <div className="learn-layout">
        <nav className="learn-toc" aria-label="Encyclopedia chapters">
          {TOC_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="toc-link"
              aria-current={activeSection === item.id ? 'true' : undefined}
              onClick={(e) => {
                e.preventDefault();
                setActiveSection(item.id);
                onSectionChange?.(item.id);
                document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <article className="learn-article">
          {/* 1. Getting Started */}
          <section id="getting-started" className="guide-section">
            <h2>Getting Started &amp; Blueprints</h2>
            <p>
              Silent Gear replaces fixed vanilla crafting recipes with reusable{' '}
              <strong>Blueprints</strong>. Pair a Pickaxe Blueprint with 3 ingots or gems to craft a
              Pickaxe Head, combine a Rod Blueprint with sticks or ingots to make a Tool Rod, and
              assemble them together in any crafting grid.
            </p>
            <p>
              Early in a world, carve disposable <strong>Template Boards</strong> using a Crude
              Knife and Stone Anvil. As soon as you have Paper and Blue Dye, upgrade to{' '}
              <strong>Blueprint Paper</strong>. Blueprints are never consumed and store inside a
              single <strong>Blueprint Book</strong> (sneak-scroll to switch patterns).
            </p>

            <div className="stack-sm">
              <div className="meta-text" style={{ fontWeight: 600 }}>
                Crafting order (preserves Grades and Starlight Charge)
              </div>
              <ol className="pipeline-list">
                <li>Alloy materials first</li>
                <li>Grade in Material Grader</li>
                <li>Starcharge in Starlight Charger</li>
                <li>Craft parts &amp; assemble</li>
                <li>Add Tip, Grip &amp; Coating</li>
              </ol>
            </div>
          </section>

          {/* 2. Part Types & Upgrades */}
          <section id="part-types" className="guide-section">
            <h2>Part Types &amp; Modular Upgrades</h2>
            <p>
              Every Silent Gear item combines required core parts (such as Main + Rod for tools or
              Main + Rod + Cord for bows) with optional upgrade slots. Removable upgrades (Tips,
              Coatings, Grips, Bindings, Linings, and Jewelry Settings) can be extracted later with
              a <strong>Gear Mod Kit</strong>.
            </p>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Part slot</th>
                    <th>Role &amp; stat impact</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(PART_TYPE_LABELS).map(([key, info]) => (
                    <tr key={key}>
                      <td>
                        <strong>{info.label}</strong>
                      </td>
                      <td className="secondary-text">{info.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 3. Crafting Stations */}
          <section id="stations" className="guide-section">
            <h2>Crafting Stations</h2>
            <p>
              Progression centers around specialized benches for alloying, grading, starlight
              infusion, and salvaging old gear.
            </p>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Station</th>
                    <th>Purpose</th>
                    <th>Key mechanic</th>
                  </tr>
                </thead>
                <tbody>
                  {STATIONS.map((s) => (
                    <tr key={s.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <strong>{s.name}</strong>
                      </td>
                      <td className="secondary-text">{s.purpose}</td>
                      <td className="secondary-text">{s.keyMechanic}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 4. Alloying & Synergy */}
          <section id="alloying-synergy" className="guide-section">
            <h2>Alloying &amp; Synergy (1.21.1)</h2>
            <p>
              In Silent Gear 1.21.1, <strong>Synergy</strong> applies when you fuse 2–4 materials
              into a <strong>Compound Material</strong> inside a Metal Alloyer, Recrystallizer,
              Refabricator, Super Alloyer, or Crude Mixer. Compounding strips enhancements from its
              inputs, so always alloy <em>before</em> grading or starcharging.
            </p>
            <div className="well stack-sm">
              <div style={{ fontWeight: 600 }}>
                Exact 1.21.1 Synergy Formula (<code className="mono">SynergyUtils.java</code>)
              </div>
              <div className="mono secondary-text" style={{ fontSize: 'var(--text-xs)' }}>
                base = 1.1 × (unique / (unique + 1.1)) + 1 / 2.1
              </div>
              <p className="secondary-text" style={{ fontSize: 'var(--text-sm)' }}>
                <strong>Bonuses:</strong> More unique materials raise base synergy (2 unique ≈ 119%,
                3 unique ≈ 128%, 4 unique ≈ 134%), plus <code className="mono">+1.5%</code> per
                shared category scaled by uniqueness.
              </p>
              <p className="secondary-text" style={{ fontSize: 'var(--text-sm)' }}>
                <strong>Penalties:</strong> Ingredients sharing zero categories take{' '}
                <code className="mono">−20%</code> synergy. Rarity spread subtracts{' '}
                <code className="mono">0.1%</code> per point of rarity gap from the first
                ingredient. A <strong>Crude Mixer</strong> applies an additional{' '}
                <code className="mono">−20%</code> penalty.
              </p>
            </div>
            <div>
              <button type="button" className="btn btn-sm" onClick={() => onJumpToTools('repair')}>
                Test combinations in Synergy Sandbox
              </button>
            </div>
          </section>

          {/* 5. Material Grading */}
          <section id="grading" className="guide-section">
            <h2>Material Grading &amp; Catalysts</h2>
            <p>
              The <strong>Material Grader</strong> consumes catalyst dust to roll a permanent letter
              grade on any raw material or alloy. Grades follow a Gaussian curve centered on the
              catalyst&apos;s median grade (std dev <code className="mono">1.5</code>) and{' '}
              <strong>never downgrade</strong> an already graded item.
            </p>

            <div className="two-col">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Grade</th>
                      <th className="num-col">Stat bonus</th>
                    </tr>
                  </thead>
                  <tbody>
                    {GRADES.filter((g) => g !== 'NONE').map((g) => (
                      <tr key={g}>
                        <td className="num" style={{ fontWeight: 600 }}>
                          {g}
                        </td>
                        <td className="num num-col">+{GRADE_BONUS_PERCENT[g]}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Catalyst</th>
                      <th className="num-col">Median grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {GRADER_CATALYSTS.filter((c) => c.tier >= 1 && c.tier <= 3).map((c) => (
                      <tr key={c.tier}>
                        <td>
                          <strong>{c.items}</strong>
                          <div className="meta-text">Tier {c.tier}</div>
                        </td>
                        <td className="num num-col" style={{ fontWeight: 600 }}>
                          {c.median}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <button type="button" className="btn btn-sm" onClick={() => onJumpToTools('grader')}>
                Open Grader Odds Calculator
              </button>
            </div>
          </section>

          {/* 6. Starlight Charging */}
          <section id="starlight" className="guide-section">
            <h2>Starlight Charging &amp; 7×7 Pillar Multiblock</h2>
            <p>
              The <strong>Starlight Charger</strong> collects moonlight at night under an open sky
              and infuses materials with <strong>Starcharged I, II, or III</strong>. Scaling depends
              on <code className="mono">charging_value</code>: durability multiplies by{' '}
              <code className="mono">1.25^(tier × cv)</code>, melee damage adds{' '}
              <code className="mono">+(tier × cv)</code>, harvest speed adds{' '}
              <code className="mono">+1.5 × tier² × cv</code>, and armor/toughness each add{' '}
              <code className="mono">+2 × tier × cv</code>.
            </p>

            <div className="panel panel-tight stack-md">
              <div className="panel-header" style={{ marginBottom: 0 }}>
                <h3 className="panel-title">Top-down 7×7 layout (4 corner pillars at ±3, ±3)</h3>
                <div className="segmented" role="group" aria-label="Starlight Charger Tier">
                  {([1, 2, 3] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      className="segmented-item"
                      aria-pressed={chargerTier === t}
                      onClick={() => setChargerTier(t)}
                    >
                      Tier {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="multiblock-wrap">
                <div
                  className="multiblock-grid"
                  role="img"
                  aria-label="7 by 7 Starlight Charger multiblock with charger in center and 4 corner pillars 3 blocks tall"
                >
                  {Array.from({ length: 49 }, (_, idx) => {
                    const row = Math.floor(idx / 7);
                    const col = idx % 7;
                    const isCenter = row === 3 && col === 3;
                    const isCorner = (row === 0 || row === 6) && (col === 0 || col === 6);
                    return (
                      <div
                        key={idx}
                        className={`mb-cell ${
                          isCenter ? 'mb-cell-charger' : isCorner ? 'mb-cell-pillar' : ''
                        }`}
                        title={
                          isCenter
                            ? 'Starlight Charger (open to night sky)'
                            : isCorner
                              ? `3-block pillar topped with ${activeChargerMeta.pillarCap}`
                              : 'Open floor / air'
                        }
                      >
                        {isCenter ? 'SC' : isCorner ? `T${chargerTier}` : ''}
                      </div>
                    );
                  })}
                </div>

                <div className="stack-sm" style={{ flex: '1 1 240px' }}>
                  <div>
                    <div className="meta-text">Corner pillar cap (3 blocks tall, Y + 2)</div>
                    <strong>{activeChargerMeta.pillarCap}</strong>
                  </div>
                  <div>
                    <div className="meta-text">Required catalyst dust</div>
                    <strong>{activeChargerMeta.catalyst.replace(/\s*\(#.*\)/, '')}</strong>
                  </div>
                  <div>
                    <div className="meta-text">Drain rate &amp; duration</div>
                    <span className="num">
                      {formatInt(activeChargerMeta.drainPerTick)} starlight/tick · 5 × rarity ticks
                      (open night sky)
                    </span>
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onJumpToTools('starlight')}
                    >
                      Simulate Starlight stat gains
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 7. Repair Kits & Salvaging */}
          <section id="repairs" className="guide-section">
            <h2>Repair Kits &amp; Salvaging</h2>
            <p>
              Silent Gear tools never vanish permanently when broken. Instead they drop to 1
              durability and slow down until repaired. Fill any <strong>Repair Kit</strong> with
              matching-tier materials in a crafting grid, then combine it with your damaged item (or
              use an Anvil for a flat <strong className="num">+10%</strong> efficiency bonus).
            </p>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Repair kit</th>
                    <th className="num-col">Capacity</th>
                    <th className="num-col">Quick eff.</th>
                    <th className="num-col">Anvil eff.</th>
                    <th>Key ingredients</th>
                  </tr>
                </thead>
                <tbody>
                  {REPAIR_KIT_TIERS.map((k) => (
                    <tr key={k.id}>
                      <td>
                        <strong>{k.name}</strong>
                      </td>
                      <td className="num num-col">{formatInt(k.capacity)}</td>
                      <td className="num num-col">{formatPercent(k.efficiency, 0)}</td>
                      <td className="num num-col">{formatPercent(k.efficiency + 0.1, 0)}</td>
                      <td className="secondary-text">{k.recipeSummary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 8. Progression Roadmap */}
          <section id="progression" className="guide-section">
            <h2>Progression Roadmap</h2>
            <p>
              Core progression moves from Overworld templates through Nether Crimson Steel into End
              Azure Electrum and Tyrian Steel, with optional pack tiers layered above.
            </p>
            <div className="stack-md">
              {PROGRESSION_TIERS.map((tier) => (
                <div key={tier.stage} className="panel panel-tight stack-xs">
                  <div className="row-between">
                    <h3 style={{ fontSize: 'var(--text-base)' }}>{tier.stage}</h3>
                    <span className="meta-text">{tier.materials}</span>
                  </div>
                  <p style={{ fontSize: 'var(--text-sm)' }}>
                    <strong>Key unlocks:</strong> {tier.unlocks}
                  </p>
                  <p className="secondary-text" style={{ fontSize: 'var(--text-sm)' }}>
                    {tier.tip}
                  </p>
                </div>
              ))}

              {activePreset.extraMaterials.length > 0 && (
                <div className="panel panel-tight stack-xs">
                  <div className="row-between">
                    <h3 style={{ fontSize: 'var(--text-base)' }}>
                      Active pack endgame: {activePreset.name}
                    </h3>
                    <span className="chip chip-neutral-strong num">
                      +{activePreset.extraMaterials.length} pack materials
                    </span>
                  </div>
                  <p style={{ fontSize: 'var(--text-sm)' }}>
                    <strong>Added materials:</strong>{' '}
                    {activePreset.extraMaterials.map((m) => m.name).join(', ')}.{' '}
                    {activePreset.description}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* 9. Searchable Reference Catalog */}
          <section id="reference-index" className="guide-section">
            <h2>Stations, Blueprints, Catalysts &amp; Upgrades Index</h2>
            <p>
              Filter Silent Gear stations, upgrades, catalysts, and repair kits by category or
              search by name and function.
            </p>

            <div className="codex-toolbar">
              <div className="codex-search">
                <Search size={15} className="codex-search-icon" aria-hidden="true" />
                <input
                  type="search"
                  enterKeyHint="search"
                  className="field-input"
                  placeholder="Filter stations, upgrades, catalysts, repair kits…"
                  value={refQuery}
                  onChange={(e) => setRefQuery(e.target.value)}
                  aria-label="Filter item reference index"
                />
              </div>

              <div className="gear-pill-row" role="group" aria-label="Reference categories">
                {['All', 'Station', 'Upgrade', 'Catalyst', 'Repair Kit', 'Blueprint', 'Material'].map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      className="gear-pill"
                      aria-pressed={refCategory === cat}
                      onClick={() => setRefCategory(cat)}
                    >
                      {cat}
                    </button>
                  )
                )}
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
                        <div className="empty-state" style={{ paddingBlock: 'var(--space-5)' }}>
                          <p>No reference entries match “{refQuery}”.</p>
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
                        </div>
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
        </article>
      </div>
    </section>
  );
}
