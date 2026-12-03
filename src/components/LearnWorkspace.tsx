import { useEffect, useMemo, useState } from 'react';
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

interface LearnWorkspaceProps {
  initialSection?: string;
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
  activePreset,
  onJumpToForge,
  onJumpToTools,
}: LearnWorkspaceProps) {
  const [activeSection, setActiveSection] = useState(initialSection ?? 'getting-started');
  const [chargerTier, setChargerTier] = useState<1 | 2 | 3>(3);
  const [refQuery, setRefQuery] = useState('');
  const [refCategory, setRefCategory] = useState<string>('All');

  useEffect(() => {
    if (initialSection) {
      setActiveSection(initialSection);
      const el = document.getElementById(initialSection);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [initialSection]);

  const filteredReference = useMemo(() => {
    const q = refQuery.trim().toLowerCase();
    return REFERENCE_CATALOG.filter((item) => {
      if (refCategory !== 'All' && item.category !== refCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.details.toLowerCase().includes(q)
      );
    });
  }, [refQuery, refCategory]);

  const activeChargerMeta = STARLIGHT_TIERS.find((t) => t.tier === chargerTier)!;

  return (
    <section aria-labelledby="learn-heading">
      <div className="workspace-header">
        <div className="workspace-title-block">
          <h1 id="learn-heading">Learn Silent Gear</h1>
          <p className="workspace-subtitle">
            Complete Silent Gear 1.21.1 handbook — from your first Template Board to MAX-graded,
            Starcharged III alloys and searchable stations, blueprints, and upgrades.
          </p>
        </div>
        <div className="workspace-controls">
          <button type="button" className="btn btn-primary" onClick={() => onJumpToForge()}>
            Open Forge Simulator
          </button>
          <button type="button" className="btn" onClick={() => onJumpToTools('grader')}>
            Grader Odds Calculator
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
              <strong>Blueprints</strong>. Instead of crafting a diamond pickaxe directly, you pair
              a Pickaxe Blueprint with 3 ingots/gems to craft a Pickaxe Head, combine a Rod
              Blueprint with sticks or ingots to make a Tool Rod, and assemble them together in any
              crafting grid.
            </p>
            <p>
              Early in a world, you can carve disposable <strong>Template Boards</strong> using a
              Crude Knife and Stone Anvil. As soon as you have Paper and Blue Dye, upgrade to{' '}
              <strong>Blueprint Paper</strong>—blueprints are never consumed and can all be stored
              inside a single <strong>Blueprint Book</strong> (sneak-scroll to switch patterns).
            </p>

            <div>
              <div
                style={{
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                  color: 'var(--ink-muted)',
                  marginBottom: 8,
                }}
              >
                Golden Crafting Order (never lose Grades or Starlight Charge)
              </div>
              <div className="pipeline-strip">
                <div className="pipeline-step">
                  <span className="pipeline-step-num">Step 1</span>
                  <span>Alloy materials</span>
                </div>
                <div className="pipeline-step">
                  <span className="pipeline-step-num">Step 2</span>
                  <span>Grade (Material Grader)</span>
                </div>
                <div className="pipeline-step">
                  <span className="pipeline-step-num">Step 3</span>
                  <span>Starcharge (Starlight Charger)</span>
                </div>
                <div className="pipeline-step">
                  <span className="pipeline-step-num">Step 4</span>
                  <span>Craft parts &amp; assemble</span>
                </div>
                <div className="pipeline-step">
                  <span className="pipeline-step-num">Step 5</span>
                  <span>Add Tip, Grip &amp; Coating</span>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Part Types & Upgrades */}
          <section id="part-types" className="guide-section">
            <h2>Part Types &amp; Modular Upgrades</h2>
            <p>
              Every Silent Gear item is built from required core parts (such as Main + Rod for tools
              or Main + Rod + Cord for bows) plus optional upgrade slots. Removable upgrades—Tips,
              Coatings, Grips, Bindings, Linings, and Jewelry Settings—can be swapped later using a{' '}
              <strong>Gear Mod Kit</strong>.
            </p>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Part Slot</th>
                    <th>Role &amp; Stat Impact</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(PART_TYPE_LABELS).map(([key, info]) => (
                    <tr key={key} style={{ cursor: 'default' }}>
                      <td>
                        <strong>{info.label}</strong>
                      </td>
                      <td style={{ color: 'var(--ink-secondary)' }}>{info.description}</td>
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
              Progression in Silent Gear centers around specialized benches for alloying, grading,
              starlight infusion, and salvaging old gear.
            </p>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Station</th>
                    <th>Purpose</th>
                    <th>Key Mechanic</th>
                  </tr>
                </thead>
                <tbody>
                  {STATIONS.map((s) => (
                    <tr key={s.id} style={{ cursor: 'default' }}>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <strong>{s.name}</strong>
                      </td>
                      <td style={{ color: 'var(--ink-secondary)' }}>{s.purpose}</td>
                      <td style={{ color: 'var(--ink-secondary)' }}>{s.keyMechanic}</td>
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
              into a <strong>Compound Material</strong> inside an Alloy Forge / Metal Alloyer,
              Recrystallizer, Refabricator, Super Alloyer, or Crude Mixer. Because compounding
              strips enhancements from its inputs, always alloy <em>before</em> grading or
              starcharging.
            </p>
            <div className="well" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>
                Exact 1.21.1 Synergy Formula (<code className="mono">SynergyUtils.java</code>)
              </div>
              <div className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>
                base = 1.1 × (unique / (unique + 1.1)) + 1 / 2.1
              </div>
              <p style={{ fontSize: 'var(--text-xs)' }}>
                <strong>Bonuses:</strong> More unique materials raise base synergy (2 unique ≈ 119%,
                3 unique ≈ 128%, 4 unique ≈ 134%), plus{' '}
                <code className="mono">+1.5%</code> per shared category scaled by uniqueness.
              </p>
              <p style={{ fontSize: 'var(--text-xs)' }}>
                <strong>Penalties:</strong> If all ingredients do not share at least one category
                (e.g. mixing a metal with a feather), synergy drops by{' '}
                <code className="mono">−20%</code>. Rarity differences subtract{' '}
                <code className="mono">0.1%</code> per point of rarity gap from the first
                ingredient. Using a <strong>Crude Mixer</strong> applies an additional{' '}
                <code className="mono">−20%</code> Crude penalty.
              </p>
            </div>
            <div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onJumpToTools('repair')}
              >
                Experiment in Synergy Sandbox
              </button>
            </div>
          </section>

          {/* 5. Material Grading */}
          <section id="grading" className="guide-section">
            <h2>Material Grading &amp; Catalysts</h2>
            <p>
              The <strong>Material Grader</strong> consumes a catalyst dust to roll a permanent
              letter grade on any raw material or finished alloy. Grades follow a normal (Gaussian)
              bell curve centered on the catalyst&apos;s median grade (std dev{' '}
              <code className="mono">1.5</code>) and <strong>never downgrade</strong> an already
              graded material—re-rolling only keeps strictly higher grades.
            </p>

            <div className="two-col">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Grade</th>
                      <th className="num-col">Stat Bonus</th>
                    </tr>
                  </thead>
                  <tbody>
                    {GRADES.filter((g) => g !== 'NONE').map((g) => (
                      <tr key={g} style={{ cursor: 'default' }}>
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
                      <th className="num-col">Median Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {GRADER_CATALYSTS.filter((c) => c.tier >= 1 && c.tier <= 3).map((c) => (
                      <tr key={c.tier} style={{ cursor: 'default' }}>
                        <td>
                          <strong>{c.items}</strong>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                            Tier {c.tier}
                          </div>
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
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onJumpToTools('grader')}
              >
                Open Interactive Grader Odds Calculator
              </button>
            </div>
          </section>

          {/* 6. Starlight Charging */}
          <section id="starlight" className="guide-section">
            <h2>Starlight Charging &amp; 7×7 Pillar Multiblock</h2>
            <p>
              The <strong>Starlight Charger</strong> harvests moonlight at night (requiring an
              unobstructed view of the sky) and infuses materials with{' '}
              <strong>Starcharged I, II, or III</strong>. Scaling depends heavily on each
              material&apos;s <code className="mono">charging_value</code>: durability multiplies by{' '}
              <code className="mono">1.25^(tier × cv)</code>, melee damage adds{' '}
              <code className="mono">+(tier × cv)</code>, harvest speed adds{' '}
              <code className="mono">+1.5 × tier² × cv</code>, and armor/toughness each add{' '}
              <code className="mono">+2 × tier × cv</code>.
            </p>

            <div className="panel panel-tight">
              <div className="panel-header">
                <h3 className="panel-title">Top-Down 7×7 Pillar Layout (4 corners at ±3, ±3)</h3>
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

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 'var(--space-6)',
                  alignItems: 'center',
                }}
              >
                <div className="multiblock-grid" role="img" aria-label="7 by 7 Starlight Charger multiblock with charger in center and 4 corner pillars">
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
                              : 'Air / Floor'
                        }
                      >
                        {isCenter ? 'SC' : isCorner ? `T${chargerTier}` : '·'}
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: '1 1 220px' }}>
                  <div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                      Pillar Cap Block (Y + 2 at all 4 corners)
                    </div>
                    <strong style={{ fontSize: 'var(--text-sm)' }}>
                      {activeChargerMeta.pillarCap}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                      Required Catalyst Dust
                    </div>
                    <strong style={{ fontSize: 'var(--text-sm)' }}>
                      {activeChargerMeta.catalyst}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                      Drain Rate &amp; Work Time
                    </div>
                    <span className="num" style={{ fontSize: 'var(--text-sm)' }}>
                      {activeChargerMeta.drainPerTick} charge/tick · 5 × rarity ticks
                    </span>
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onJumpToTools('starlight')}
                    >
                      Simulate Starlight Stat Gains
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
              Silent Gear tools never vanish permanently when broken—they drop to 1 damage and slow
              mining until repaired. Fill any <strong>Repair Kit</strong> with matching-tier
              materials in a crafting grid, then combine the kit with your damaged item (or use an
              Anvil for a flat <strong className="num">+10%</strong> repair efficiency bonus).
            </p>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Repair Kit</th>
                    <th className="num-col">Capacity</th>
                    <th className="num-col">Quick Eff.</th>
                    <th className="num-col">Anvil Eff.</th>
                    <th>Key Ingredients</th>
                  </tr>
                </thead>
                <tbody>
                  {REPAIR_KIT_TIERS.map((k) => (
                    <tr key={k.id} style={{ cursor: 'default' }}>
                      <td>
                        <strong>{k.name}</strong>
                      </td>
                      <td className="num num-col">{k.capacity}</td>
                      <td className="num num-col">{Math.round(k.efficiency * 100)}%</td>
                      <td className="num num-col">{Math.round((k.efficiency + 0.1) * 100)}%</td>
                      <td style={{ color: 'var(--ink-secondary)' }}>{k.recipeSummary}</td>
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
              Silent Gear scales cleanly across vanilla dimensions and integrates smoothly with
              modpack endgame tiers.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {PROGRESSION_TIERS.map((tier) => (
                <div key={tier.stage} className="panel panel-tight">
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'baseline',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginBottom: 6,
                    }}
                  >
                    <h3 style={{ fontSize: 'var(--text-base)' }}>{tier.stage}</h3>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                      {tier.materials}
                    </span>
                  </div>
                  <p style={{ fontSize: 'var(--text-sm)', marginBottom: 6 }}>
                    <strong>Key unlocks:</strong> {tier.unlocks}
                  </p>
                  <p style={{ fontSize: 'var(--text-sm)' }}>{tier.tip}</p>
                </div>
              ))}

              {activePreset.extraMaterials.length > 0 && (
                <div className="panel panel-tight" style={{ borderColor: 'var(--color-accent-border)' }}>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginBottom: 6,
                    }}
                  >
                    <h3 style={{ fontSize: 'var(--text-base)' }}>
                      Active Pack Endgame — {activePreset.name}
                    </h3>
                    <span className="chip chip-accent">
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
              Quick-reference directory of Silent Gear stations, upgrades, catalysts, and repair
              kits. Filter by category or search by name and function.
            </p>

            <div className="codex-toolbar">
              <div className="codex-search">
                <Search size={15} className="codex-search-icon" aria-hidden="true" />
                <input
                  type="text"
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
                    <th>Item / Block</th>
                    <th>Category</th>
                    <th>Function &amp; Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReference.length === 0 ? (
                    <tr>
                      <td colSpan={3}>
                        <div className="empty-state" style={{ paddingBlock: 'var(--space-5)' }}>
                          <p>No reference entries match “{refQuery}”.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredReference.map((entry) => (
                      <tr key={entry.name} style={{ cursor: 'default' }}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <strong>{entry.name}</strong>
                        </td>
                        <td>
                          <span className="chip">{entry.category}</span>
                        </td>
                        <td>
                          <div style={{ color: 'var(--ink-primary)' }}>{entry.summary}</div>
                          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)', marginTop: 2 }}>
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
