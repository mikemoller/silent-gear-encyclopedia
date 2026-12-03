# Silent Gear Encyclopedia & Forge Simulator

An interactive, fast, client-side **Silent Gear 4.x (Minecraft 1.21.1)** encyclopedia and build calculator deployed on GitHub Pages.

**Live app:** https://mikemoller.github.io/silent-gear-encyclopedia/

## Features

- **Forge Simulator:** Build and simulate all 34 Silent Gear 1.21.1 gear types (Melee, Harvest Tools, Ranged, Armor, Elytra, Shield, Curios) with multi-material part slots, Material Grades (`E`–`MAX`), Starlight Charging (`I`–`III`), Misc Upgrades, active/inactive Trait condition checking, side-by-side **A/B Build Compare**, saved builds with Undo, and shareable build URLs.
- **Alloy Workbench:** Combine 2–4 materials in a Metal Alloyer, Recrystallizer, Refabricator, Super Alloyer, or Crude Mixer with exact 1.21.1 **Synergy** breakdown, and slot saved custom alloys directly into the Forge Simulator.
- **Modpack Presets:** Switch instantly between **Core Silent Gear 1.21.1**, **ProgTech** (Ancient Metal, Cursium, Ignitium), **All the Mods 10 (ATM10)** (Allthemodium, Vibranium, Unobtainium, Uru Metal + ATM10 traits), and **Kitchen-Sink (All Compat Metals)** — plus import any custom 1.21.1 Silent Gear JSON locally.
- **Learn Silent Gear:** Original, clean handbook covering Blueprints vs Templates, Part Types & Upgrades, Crafting Stations, Alloying & Synergy math, Material Grading, Starlight Charging (interactive 7×7 multiblock diagram), Repair Kits & Salvaging, Progression Roadmap, and a searchable Item/Blueprint/Upgrade reference.
- **Materials Codex & Traits/Tools:** Filterable/sortable material database across all 10 part slots, searchable 75+ Trait Index with reverse material lookup, analytical **Material Grader Gaussian Odds Calculator**, **Starlight Charge Previewer**, and **Repair Kit & Synergy Sandbox**.
- **Global Quick Search (`Ctrl+K` / `⌘K`):** Jump immediately to any material, trait, gear type, guide section, or modpack preset.

## Development

```bash
npm install
npm run dev
npm test
npm run build
```

## Licensing & Attribution

- Application source code: **MIT License** (`LICENSE`).
- Material stats, trait definitions, part definitions, and stat calculation formulas are derived from **[SilentChaos512/Silent-Gear](https://github.com/SilentChaos512/Silent-Gear)** (`1.21.1` branch), licensed under the **MIT License** (`Copyright (c) 2018 SilentChaos512`). See `NOTICE.md` for full copyright notice.
- All guide prose, UI design, and interactive calculators are original works authored independently. Unofficial community project; not affiliated with Mojang AB or SilentChaos512.
