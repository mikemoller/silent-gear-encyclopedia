import type { GearBuild, GearCategory, MaterialDef } from '../engine/types';

interface GearEmblemProps {
  gearTypeId: string;
  category: GearCategory;
  build: GearBuild;
  materialMap: Map<string, MaterialDef>;
  size?: 'md' | 'sm';
}

function getSlotColor(
  build: GearBuild,
  materialMap: Map<string, MaterialDef>,
  slot: keyof GearBuild['parts']
): string | null {
  const id = build.parts[slot]?.[0]?.materialId;
  if (!id) return null;
  return materialMap.get(id)?.color ?? null;
}

export function GearEmblem({
  gearTypeId,
  category,
  build,
  materialMap,
  size = 'md',
}: GearEmblemProps) {
  const main = getSlotColor(build, materialMap, 'main') ?? '#888888';
  const rod = getSlotColor(build, materialMap, 'rod') ?? '#8B6B4A';
  const tip = getSlotColor(build, materialMap, 'tip');
  const coating = getSlotColor(build, materialMap, 'coating');
  const grip = getSlotColor(build, materialMap, 'grip');
  const binding = getSlotColor(build, materialMap, 'binding');
  const lining = getSlotColor(build, materialMap, 'lining');
  const cord = getSlotColor(build, materialMap, 'cord') ?? '#D4D4D4';
  const setting = getSlotColor(build, materialMap, 'setting');

  const strokeColor = coating ?? 'rgba(128,128,128,0.45)';
  const strokeWidth = coating ? 2 : 1.1;
  const px = size === 'sm' ? 24 : 36;

  return (
    <div
      className={`gear-emblem-frame ${size === 'sm' ? 'gear-emblem-sm' : ''}`}
      aria-hidden="true"
    >
      <svg width={px} height={px} viewBox="0 0 36 36" fill="none">
        {category === 'tool' && (
          <>
            {/* Handle / Rod */}
            <path
              d="M9 27L23 13"
              stroke={rod}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {grip && (
              <path
                d="M8.5 27.5L14 22"
                stroke={grip}
                strokeWidth="4.2"
                strokeLinecap="round"
              />
            )}
            {/* Main Head (pickaxe/paxel arch) */}
            <path
              d="M14 8C19.5 8 24.5 11.2 28 16.5L24.2 19.2C21.5 15.2 18 13.2 13.5 13L14 8Z"
              fill={main}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinejoin="round"
            />
            {tip && (
              <path
                d="M25.5 13.2L28.5 16.8L24.5 19.4L23 16.6Z"
                fill={tip}
              />
            )}
            {binding && (
              <rect
                x="18.2"
                y="12.5"
                width="5.2"
                height="5.2"
                rx="1"
                transform="rotate(45 20.8 15.1)"
                fill={binding}
              />
            )}
          </>
        )}

        {category === 'melee' && (
          <>
            {/* Blade */}
            <path
              d="M28.5 7.5L15 21L12.5 18.5L24.5 6.5L29 6.5L28.5 7.5Z"
              fill={main}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinejoin="round"
            />
            {tip && (
              <path d="M24.8 6.8L29.2 6.8L28.2 11.2L24.8 6.8Z" fill={tip} />
            )}
            {/* Guard */}
            <path
              d="M11 16.5L19.5 25"
              stroke={binding ?? rod}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* Hilt */}
            <path
              d="M14.5 21.5L8.5 27.5"
              stroke={grip ?? rod}
              strokeWidth="3.6"
              strokeLinecap="round"
            />
          </>
        )}

        {category === 'ranged' && (
          <>
            {/* Bowstring / Cord */}
            <path
              d="M11 8L27 25"
              stroke={cord}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {/* Limbs */}
            <path
              d="M11 8C19 7.5 28 15.5 27 25"
              stroke={main}
              strokeWidth="3.6"
              strokeLinecap="round"
              fill="none"
            />
            {coating && (
              <path
                d="M11 8C19 7.5 28 15.5 27 25"
                stroke={coating}
                strokeWidth="1.2"
                strokeLinecap="round"
                fill="none"
              />
            )}
            {grip && (
              <path
                d="M20.5 12.5L24.5 16.8"
                stroke={grip}
                strokeWidth="4.4"
                strokeLinecap="round"
              />
            )}
            {/* Arrow accent */}
            <path
              d="M10 26L25 11"
              stroke={tip ?? rod}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        )}

        {category === 'armor' && gearTypeId === 'shield' && (
          <>
            <path
              d="M18 6L28 10V18.5C28 24.2 23.5 28.4 18 30.5C12.5 28.4 8 24.2 8 18.5V10L18 6Z"
              fill={main}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinejoin="round"
            />
            <path
              d="M18 10V26.5M12 15.5H24"
              stroke={rod}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        )}

        {category === 'armor' && gearTypeId !== 'shield' && (
          <>
            {/* Chestplate / Armor Plates */}
            <path
              d="M12 7L15.5 9.5H20.5L24 7L29 11.5L26 16L24.5 14.8V28.5H11.5V14.8L10 16L7 11.5L12 7Z"
              fill={main}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinejoin="round"
            />
            {lining && (
              <rect x="14.5" y="13" width="7" height="11" rx="1.5" fill={lining} />
            )}
          </>
        )}

        {category === 'curio' && (
          <>
            <circle
              cx="18"
              cy="20"
              r="8.5"
              stroke={main}
              strokeWidth="3.5"
              fill="none"
            />
            <path
              d="M18 6.5L22.5 11L18 15.5L13.5 11L18 6.5Z"
              fill={setting ?? tip ?? main}
              stroke={strokeColor}
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </>
        )}
      </svg>
    </div>
  );
}
