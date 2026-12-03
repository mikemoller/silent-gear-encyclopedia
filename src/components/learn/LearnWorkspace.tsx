import { useEffect, useState } from 'react';
import { GUIDE_CHAPTERS } from '../../data/guideChapters';
import { PROGRESSION_TIERS } from '../../data/progressionTiers';
import { STATIONS } from '../../data/stations';
import { GRADE_BONUS_PERCENT } from '../../engine/catalog/gradeBonusPercent';
import { GRADER_CATALYSTS } from '../../engine/catalog/graderCatalysts';
import { GRADES } from '../../engine/catalog/grades';
import { PART_TYPE_LABELS } from '../../engine/catalog/partTypeLabels';
import { REPAIR_KIT_TIERS } from '../../engine/catalog/repairKitTiers';
import { useAppState } from '../../hooks/useAppState';
import { formatInt } from '../../utils/formatInt';
import { formatPercent } from '../../utils/formatPercent';
import { WorkspaceHeader } from '../ui/WorkspaceHeader';
import { ReferenceCatalogSection } from './ReferenceCatalogSection';
import { StarlightMultiblockDiagram } from './StarlightMultiblockDiagram';

const GRADED_LEVELS = GRADES.filter((g) => g !== 'NONE');
const SURVIVAL_CATALYSTS = GRADER_CATALYSTS.filter((c) => c.tier >= 1 && c.tier <= 3);
const PART_LABEL_ENTRIES = Object.entries(PART_TYPE_LABELS);

export function LearnWorkspace() {
  const {
    state: { learnSection, activePreset },
    actions: { setLearnSection, jumpToForge, jumpToTools },
  } = useAppState();

  const [activeSection, setActiveSection] = useState(learnSection ?? 'getting-started');

  useEffect(() => {
    if (!learnSection) return;
    setActiveSection(learnSection);
    document.getElementById(learnSection)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [learnSection]);

  // Live scroll-spy so left TOC tracks the visible chapter
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const sections = GUIDE_CHAPTERS.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-12% 0px -65% 0px', threshold: 0 }
    );

    for (const sec of sections) observer.observe(sec);
    return () => observer.disconnect();
  }, []);

  return (
    <section aria-labelledby="learn-heading">
      <WorkspaceHeader
        headingId="learn-heading"
        title="Learn Silent Gear"
        subtitle="Silent Gear 1.21.1 handbook covering blueprints, alloying, grading, starlight charging, and repair kits."
      >
        <button type="button" className="btn" onClick={() => jumpToTools('grader')}>
          Grader odds calculator
        </button>
        <button type="button" className="btn btn-primary" onClick={() => jumpToForge()}>
          Open Forge Simulator
        </button>
      </WorkspaceHeader>

      <div className="learn-layout">
        <nav className="learn-toc" aria-label="Encyclopedia chapters">
          {GUIDE_CHAPTERS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="toc-link"
              aria-current={activeSection === item.id ? 'true' : undefined}
              onClick={(e) => {
                e.preventDefault();
                setActiveSection(item.id);
                setLearnSection(item.id);
                document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              {item.tocLabel}
            </a>
          ))}
        </nav>

        <article className="learn-article">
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
                  {PART_LABEL_ENTRIES.map(([key, info]) => (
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
              <button type="button" className="btn btn-sm" onClick={() => jumpToTools('repair')}>
                Test combinations in Synergy Sandbox
              </button>
            </div>
          </section>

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
                    {GRADED_LEVELS.map((g) => (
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
                    {SURVIVAL_CATALYSTS.map((c) => (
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
              <button type="button" className="btn btn-sm" onClick={() => jumpToTools('grader')}>
                Open Grader Odds Calculator
              </button>
            </div>
          </section>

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

            <StarlightMultiblockDiagram
              onOpenStarlightSimulator={() => jumpToTools('starlight')}
            />
          </section>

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

              {activePreset.extraMaterials.length > 0 ? (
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
              ) : null}
            </div>
          </section>

          <ReferenceCatalogSection />
        </article>
      </div>
    </section>
  );
}
