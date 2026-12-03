import { Crosshair, Gem, Shield, Sword, Wrench } from 'lucide-react';
import { GEAR_TYPES } from '../../engine/catalog/gearTypes';
import type { GearCategory, GearTypeDef } from '../../types/gear';

const CATEGORIES: readonly { id: GearCategory; label: string; icon: typeof Sword }[] = [
  { id: 'melee', label: 'Melee', icon: Sword },
  { id: 'tool', label: 'Tools', icon: Wrench },
  { id: 'ranged', label: 'Ranged', icon: Crosshair },
  { id: 'armor', label: 'Armor', icon: Shield },
  { id: 'curio', label: 'Curios', icon: Gem },
];

interface ForgeGearSelectorProps {
  displayedCategory: GearCategory;
  gearTypeId: string;
  gearTypesInCategory: readonly GearTypeDef[];
  onSelectCategory: (category: GearCategory) => void;
  onSelectGearType: (gearTypeId: string) => void;
}

export function ForgeGearSelector({
  displayedCategory,
  gearTypeId,
  gearTypesInCategory,
  onSelectCategory,
  onSelectGearType,
}: ForgeGearSelectorProps) {
  const handleCategoryChange = (category: GearCategory) => {
    onSelectCategory(category);
    const first = GEAR_TYPES.find((g) => g.category === category);
    if (first && first.id !== gearTypeId) {
      onSelectGearType(first.id);
    }
  };

  return (
    <div className="forge-selector-strip">
      <div className="forge-gear-bar desktop-gear-picker">
        <div className="segmented" role="group" aria-label="Gear categories">
          {CATEGORIES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className="segmented-item"
              aria-pressed={displayedCategory === id}
              onClick={() => handleCategoryChange(id)}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="gear-pill-row" role="group" aria-label="Gear types">
          {gearTypesInCategory.map((g) => (
            <button
              key={g.id}
              type="button"
              className="gear-pill"
              aria-pressed={gearTypeId === g.id}
              onClick={() => onSelectGearType(g.id)}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>

      <div className="forge-mobile-picker">
        <select
          className="field-select"
          aria-label="Gear category"
          value={displayedCategory}
          onChange={(e) => handleCategoryChange(e.target.value as GearCategory)}
        >
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>

        <select
          className="field-select"
          aria-label="Gear type"
          value={gearTypeId}
          onChange={(e) => onSelectGearType(e.target.value)}
        >
          {gearTypesInCategory.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
