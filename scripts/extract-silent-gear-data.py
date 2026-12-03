#!/usr/bin/env python3
"""
Extract Silent Gear 1.21.1 data from a local clone of SilentChaos512/Silent-Gear
(MIT Licensed, Copyright (c) 2018 SilentChaos512) into clean JSON datasets for
the Silent Gear Encyclopedia web app.
"""
import json
import os
import re
import sys
from pathlib import Path

SG_ROOT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(
    r"C:\Users\mike\.t3\userdata\antigravity-tmp\ac0a3dfd6ddd\run-XZJQ4W\sg-src"
)
OUT_DIR = Path(__file__).resolve().parent.parent / "src" / "data" / "generated"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Load en_us.json localization
LANG_PATH = SG_ROOT / "src" / "generated" / "resources" / "assets" / "silentgear" / "lang" / "en_us.json"
if not LANG_PATH.exists():
    LANG_PATH = SG_ROOT / "src" / "main" / "resources" / "assets" / "silentgear" / "lang" / "en_us.json"
LANG = json.loads(LANG_PATH.read_text(encoding="utf-8"))

# Also merge main en_us.json if generated exists
MAIN_LANG_PATH = SG_ROOT / "src" / "main" / "resources" / "assets" / "silentgear" / "lang" / "en_us.json"
if MAIN_LANG_PATH.exists() and MAIN_LANG_PATH != LANG_PATH:
    main_lang = json.loads(MAIN_LANG_PATH.read_text(encoding="utf-8"))
    for k, v in main_lang.items():
        LANG.setdefault(k, v)


def resolve_text(obj, fallback=""):
    if isinstance(obj, str):
        return obj
    if isinstance(obj, dict):
        if "translate" in obj:
            key = obj["translate"]
            return LANG.get(key, fallback or key)
        if "text" in obj:
            return obj["text"]
    return fallback


def short_id(rid: str) -> str:
    if not isinstance(rid, str):
        return ""
    if rid.startswith("silentgear:"):
        return rid[len("silentgear:"):]
    return rid


def normalize_hex_color(raw):
    if not raw or not isinstance(raw, str):
        return "#94A3B8"
    h = raw.strip().lstrip("#")
    if len(h) == 8:
        # ARGB -> RGB
        h = h[2:]
    if len(h) == 6:
        return "#" + h.upper()
    return "#94A3B8"


def is_core_material(mat_id: str, raw: dict) -> bool:
    """Distinguish Vanilla + Silent Gear native materials from mod-compat (c: tag) metals/gems."""
    ing = raw.get("crafting", {}).get("ingredient", {})
    # Check item or tag
    def check_ing(obj):
        if isinstance(obj, list):
            return any(check_ing(x) for x in obj)
        if not isinstance(obj, dict):
            return False
        item = obj.get("item", "")
        tag = obj.get("tag", "")
        if item.startswith("minecraft:") or item.startswith("silentgear:"):
            return True
        if tag.startswith("minecraft:") or tag.startswith("silentgear:"):
            return True
        # Vanilla / Silent Gear native c: tags
        native_c_tags = {
            "c:ingots/iron", "c:ingots/gold", "c:ingots/copper", "c:ingots/netherite",
            "c:gems/diamond", "c:gems/emerald", "c:gems/lapis", "c:gems/quartz",
            "c:gems/amethyst", "c:gems/prismarine", "c:dusts/redstone", "c:dusts/glowstone",
            "c:obsidians", "c:cobblestones", "c:stones", "c:end_stones", "c:netherracks",
            "c:leathers", "c:strings", "c:feathers", "c:bones", "c:slime_balls",
            "c:ender_pearls", "c:rods/blaze", "c:rods/breeze", "c:rods/wooden",
            "c:nether_stars", "c:ingots/crimson_iron", "c:ingots/crimson_steel",
            "c:ingots/blaze_gold", "c:ingots/azure_silver", "c:ingots/azure_electrum",
            "c:ingots/tyrian_steel", "c:gems/bort", "c:gems/dimerald",
            "c:ingots/bronze", "c:ingots/high_carbon_steel",
        }
        if tag in native_c_tags:
            return True
        return False

    # Explicit Silent Gear core materials (even if parent/variant)
    explicit_core = {
        "wood", "stone", "iron", "gold", "copper", "diamond", "emerald", "netherite",
        "obsidian", "flint", "bone", "leather", "phantom_membrane", "string", "feather",
        "slime", "wool", "bamboo", "blaze_rod", "breeze_rod", "end_stone", "netherrack",
        "basalt", "blackstone", "prismarine", "quartz", "lapis", "redstone", "glowstone",
        "amethyst", "terracotta", "turtle_scute", "armadillo_scute", "nautilus_shell",
        "shulker_shell", "crushed_shulker_shell", "nether_star", "echo_shard", "heavy_core",
        "crimson_iron", "crimson_steel", "blaze_gold", "azure_silver", "azure_electrum",
        "tyrian_steel", "bort", "dimerald", "fluffy_feather", "fluffy_string", "fluffy_fabric",
        "fine_silk_cloth", "flax_string", "sinew", "dried_sinew", "sinew_fiber",
        "netherwood", "netherwood_charcoal", "bronze", "high_carbon_steel",
        "end_rod", "paper", "sandstone", "sandstone/red", "vine", "leaves", "turtle",
        "lapis_lazuli", "flax", "fine_silk",
    }
    root_name = mat_id.split("/")[0]
    if mat_id in explicit_core or root_name in {"wood", "wool", "terracotta", "stone", "sandstone"}:
        return True
    return check_ing(ing)


def normalize_property_value(val):
    """Normalize a number property value into { value, operation } or list of them."""
    if isinstance(val, (int, float)):
        return [{"value": float(val), "operation": "AVERAGE"}]
    if isinstance(val, dict):
        if "value" in val:
            return [{
                "value": float(val["value"]),
                "operation": val.get("operation", "AVERAGE").upper(),
            }]
    if isinstance(val, list):
        out = []
        for item in val:
            out.extend(normalize_property_value(item))
        return out
    return []


def extract_materials():
    mat_dir = SG_ROOT / "src" / "generated" / "resources" / "data" / "silentgear" / "silentgear_materials"
    raw_by_id = {}
    for p in sorted(mat_dir.rglob("*.json")):
        rel = p.relative_to(mat_dir).with_suffix("").as_posix()
        data = json.loads(p.read_text(encoding="utf-8"))
        raw_by_id[rel] = data

    # Filter out internal/compound/test templates
    skip_ids = {
        "example", "empty", "barrier",
        "crude_alloy", "mixed_metal", "hybrid_gem", "mixed_fabric",
        "sheet_metal", "super_alloy", "custom_ingot", "custom_gem",
    }

    materials = []
    for mat_id, raw in sorted(raw_by_id.items()):
        if mat_id in skip_ids:
            continue
        mat_type = short_id(raw.get("type", "silentgear:simple"))
        if mat_type not in {"simple", "custom_compound"}:
            continue

        parent_id = short_id(raw.get("parent", "silentgear:empty"))
        if parent_id == "empty":
            parent_id = None

        # Merge properties & crafting from parent chain
        chain = []
        cur = mat_id
        visited = set()
        while cur and cur in raw_by_id and cur not in visited:
            visited.add(cur)
            chain.append(raw_by_id[cur])
            p_id = short_id(raw_by_id[cur].get("parent", "silentgear:empty"))
            cur = p_id if p_id and p_id != "empty" else None
        chain.reverse()  # root parent first, child overrides last

        merged_props = {}
        merged_categories = []
        merged_blacklist = []
        can_salvage = True
        additive = False
        for node in chain:
            c = node.get("crafting", {})
            for cat in c.get("categories", []):
                if cat not in merged_categories:
                    merged_categories.append(cat)
            for bl in c.get("gear_type_blacklist", []):
                s = short_id(bl)
                if s not in merged_blacklist:
                    merged_blacklist.append(s)
            if "can_salvage" in c:
                can_salvage = c["can_salvage"]

            for part_key, pmap in node.get("properties", {}).items():
                pk = short_id(part_key)
                if pk not in merged_props:
                    merged_props[pk] = {}
                for stat_key, stat_val in pmap.items():
                    merged_props[pk][stat_key] = stat_val

        # Skip pure parent abstract groups that are actually concrete or keep them?
        # Keep parent materials (like wood, wool, stone) as selectable generic + mark children
        # Parse normalized properties per part type
        clean_parts = {}
        for part_type, pmap in merged_props.items():
            p_clean = {
                "stats": {},
                "traits": [],
                "harvestTier": None,
                "additive": False,
            }
            for k, v in pmap.items():
                if k == "additive":
                    p_clean["additive"] = bool(v)
                    if bool(v):
                        additive = True
                elif k == "traits":
                    for t in v:
                        p_clean["traits"].append({
                            "trait": short_id(t["trait"]),
                            "level": int(t.get("level", 1)),
                            "conditions": t.get("conditions", []),
                        })
                elif k == "harvest_tier":
                    if isinstance(v, dict):
                        p_clean["harvestTier"] = {
                            "name": v.get("name", "0"),
                            "levelHint": str(v.get("level_hint", "0")),
                            "incorrectBlocksTag": v.get("incorrect_blocks_for_tool", ""),
                        }
                else:
                    norm = normalize_property_value(v)
                    if norm:
                        p_clean["stats"][k] = norm
            clean_parts[part_type] = p_clean

        if not clean_parts:
            continue

        disp = raw.get("display", {})
        name = resolve_text(disp.get("name"), mat_id.replace("/", " ").replace("_", " ").title())
        color = normalize_hex_color(disp.get("color"))
        # If child didn't set color, inherit from parent
        if not disp.get("color") and parent_id and parent_id in raw_by_id:
            color = normalize_hex_color(raw_by_id[parent_id].get("display", {}).get("color"))

        ing = raw.get("crafting", {}).get("ingredient", {})
        ing_label = ""
        if isinstance(ing, dict):
            ing_label = ing.get("item") or (f"#{ing['tag']}" if "tag" in ing else "")
        elif isinstance(ing, list) and ing:
            first = ing[0]
            if isinstance(first, dict):
                ing_label = first.get("item") or (f"#{first['tag']}" if "tag" in first else "")

        core = is_core_material(mat_id, raw)
        # Exclude pure color/wood subvariants from cluttering? NO — keep them with parentId so users can filter!
        is_variant = parent_id is not None

        materials.append({
            "id": mat_id,
            "name": name,
            "parent": parent_id,
            "isVariant": is_variant,
            "source": "core" if core else "mod_compat",
            "color": color,
            "textureType": disp.get("main_texture_type", "LOW_CONTRAST"),
            "categories": merged_categories,
            "ingredient": ing_label,
            "canSalvage": can_salvage,
            "additive": additive,
            "gearTypeBlacklist": merged_blacklist,
            "parts": clean_parts,
        })

    return materials


def extract_traits():
    trait_dir = SG_ROOT / "src" / "generated" / "resources" / "data" / "silentgear" / "silentgear_traits"
    traits = []
    for p in sorted(trait_dir.glob("*.json")):
        tid = p.stem
        raw = json.loads(p.read_text(encoding="utf-8"))
        name = resolve_text(raw.get("name"), tid.replace("_", " ").title())
        desc = resolve_text(raw.get("description"), "")
        extra = [line.strip().lstrip("- ").strip() for line in raw.get("extra_wiki_lines", [])]
        traits.append({
            "id": tid,
            "name": name,
            "description": desc,
            "maxLevel": int(raw.get("max_level", 1)),
            "conditions": raw.get("conditions", []),
            "effects": raw.get("effects", []),
            "extraInfo": extra,
        })
    return traits


def extract_parts():
    part_dir = SG_ROOT / "src" / "generated" / "resources" / "data" / "silentgear" / "silentgear_parts"
    parts = []
    for p in sorted(part_dir.glob("*.json")):
        pid = p.stem
        raw = json.loads(p.read_text(encoding="utf-8"))
        name = resolve_text(raw.get("display", {}).get("name"), pid.replace("_", " ").title())
        props = {"stats": {}, "traits": []}
        for k, v in raw.get("properties", {}).items():
            if k == "traits":
                for t in v:
                    props["traits"].append({
                        "trait": short_id(t["trait"]),
                        "level": int(t.get("level", 1)),
                        "conditions": t.get("conditions", []),
                    })
            else:
                norm = normalize_property_value(v)
                if norm:
                    props["stats"][k] = norm
        upgrade_types = None
        if "upgrade_gear_types" in raw:
            ugt = raw["upgrade_gear_types"]
            upgrade_types = {
                "matchParents": bool(ugt.get("match_parents", True)),
                "types": [short_id(t) for t in ugt.get("types", [])],
            }
        parts.append({
            "id": pid,
            "name": name,
            "serializerType": short_id(raw.get("type", "silentgear:core")),
            "gearType": short_id(raw.get("gear_type", "silentgear:all")),
            "partType": short_id(raw.get("part_type", "silentgear:main")),
            "gearTypeBlacklist": [short_id(x) for x in raw.get("crafting", {}).get("gear_type_blacklist", [])],
            "upgradeGearTypes": upgrade_types,
            "properties": props,
        })
    return parts


def extract_gear_recipes():
    """Extract material counts for compound parts and required parts for gear types from recipes."""
    recipe_dir = SG_ROOT / "src" / "generated" / "resources" / "data" / "silentgear" / "recipe" / "gear"
    main_counts = {}
    gear_req_parts = {}
    for p in sorted(recipe_dir.glob("*.json")):
        raw = json.loads(p.read_text(encoding="utf-8"))
        rtype = raw.get("type", "")
        if rtype == "silentgear:compound_part":
            ings = raw.get("ingredients", [])
            gt = None
            pt = None
            mat_count = 0
            for ing in ings:
                if ing.get("type") == "silentgear:blueprint":
                    gt = short_id(ing.get("gear_type", ""))
                    pt = short_id(ing.get("part_type", ""))
                elif ing.get("type") == "silentgear:material":
                    mat_count += 1
            if gt and pt == "main" and mat_count > 0:
                main_counts[gt] = mat_count
        elif rtype == "silentgear:gear_crafting":
            res = short_id(raw.get("result", {}).get("id", ""))
            req = []
            for ing in raw.get("ingredients", []):
                if ing.get("type") == "silentgear:part_type":
                    req.append(short_id(ing.get("part_type", "")))
                elif "item" in ing:
                    req.append("main")
            if res:
                gear_req_parts[res] = req
    return main_counts, gear_req_parts


def build_gear_types(main_counts, gear_req_parts):
    # Complete exact 1.21.1 GearTypes hierarchy from GearTypes.java + Gear*Item.java
    # Format: id, name, category, parent, durabilityStat, armorDurabilityMultiplier, requiredParts, optionalParts, mainCount
    defs = [
        # Melee Weapons
        ("sword", "Sword", "melee", "melee_weapon", "durability", 1, ["main", "rod"], ["grip", "tip", "coating"], 2, "Balanced melee blade with sweeping attacks."),
        ("katana", "Katana", "melee", "melee_weapon", "durability", 1, ["main", "rod"], ["grip", "tip", "coating"], 3, "High-damage, slightly slower blade with +12.5% base durability."),
        ("machete", "Machete", "melee", "melee_weapon", "durability", 1, ["main", "rod"], ["grip", "tip", "coating"], 3, "Heavy cleaver that also harvests foliage and wood efficiently."),
        ("spear", "Spear", "melee", "melee_weapon", "durability", 1, ["main", "rod"], ["grip", "tip", "coating"], 2, "Extended attack reach polearm for spacing enemies."),
        ("mace", "Mace", "melee", "melee_weapon", "durability", 1, ["main", "rod"], ["grip", "tip", "coating"], 3, "Crushing smash weapon with vanilla Mace fall-damage scaling."),
        ("dagger", "Dagger", "melee", "melee_weapon", "durability", 1, ["main", "rod"], ["grip", "tip", "coating"], 1, "Ultra-fast, lightweight single-material blade."),
        ("knife", "Knife", "melee", "melee_weapon", "durability", 1, ["main", "rod"], ["grip", "tip", "coating"], 1, "Fast utility blade also used to carve template boards."),
        ("trident", "Trident", "melee", "hybrid_weapon", "durability", 1, ["main", "rod"], ["grip", "tip", "coating"], 3, "Hybrid melee and throwable ranged weapon."),
        # Harvest Tools
        ("pickaxe", "Pickaxe", "tool", "harvest_tool", "durability", 1, ["main", "rod"], ["binding", "grip", "tip", "coating"], 3, "Standard stone and ore mining tool."),
        ("shovel", "Shovel", "tool", "harvest_tool", "durability", 1, ["main", "rod"], ["binding", "grip", "tip", "coating"], 1, "Fast excavation tool for dirt, sand, and gravel."),
        ("axe", "Axe", "tool", "harvest_tool", "durability", 1, ["main", "rod"], ["binding", "grip", "tip", "coating"], 3, "Wood chopping tool with high single-hit melee damage."),
        ("paxel", "Paxel", "tool", "harvest_tool", "durability", 1, ["main", "rod"], ["binding", "grip", "tip", "coating"], 5, "All-in-one pickaxe, axe, and shovel with boosted durability."),
        ("hammer", "Hammer", "tool", "pickaxe", "durability", 1, ["main", "rod"], ["binding", "grip", "tip", "coating"], 6, "3×3 area-of-effect mining hammer (slower swing, massive durability)."),
        ("excavator", "Excavator", "tool", "shovel", "durability", 1, ["main", "rod"], ["binding", "grip", "tip", "coating"], 5, "3×3 area-of-effect digging shovel."),
        ("saw", "Saw", "tool", "axe", "durability", 1, ["main", "rod"], ["binding", "grip", "tip", "coating"], 5, "Tree-felling lumber saw that clears connected logs."),
        ("prospector_hammer", "Prospector Hammer", "tool", "pickaxe", "durability", 1, ["main", "rod"], ["binding", "grip", "tip", "coating"], 2, "Right-click blocks to scan nearby veins for ores."),
        ("hoe", "Hoe", "tool", "harvest_tool", "durability", 1, ["main", "rod"], ["binding", "grip", "tip", "coating"], 2, "Tills farmland and harvests leaves, hay, and sculk quickly."),
        ("mattock", "Mattock", "tool", "harvest_tool", "durability", 1, ["main", "rod"], ["binding", "grip", "tip", "coating"], 4, "Multi-tool combining axe, shovel, and hoe actions."),
        ("sickle", "Sickle", "tool", "harvest_tool", "durability", 1, ["main", "rod"], ["binding", "grip", "tip", "coating"], 3, "Clears grass, crops, and leaves in a wide radius."),
        ("shears", "Shears", "tool", "harvest_tool", "durability", 1, ["main"], ["binding", "coating"], 2, "Modular shears for wool, leaves, and vines."),
        # Ranged & Utility
        ("bow", "Bow", "ranged", "ranged_weapon", "durability", 1, ["main", "rod", "cord"], ["grip", "tip", "coating"], 3, "Modular bow scaling ranged damage and draw speed from limbs and bowstring."),
        ("crossbow", "Crossbow", "ranged", "ranged_weapon", "durability", 1, ["main", "rod", "cord"], ["grip", "tip", "coating"], 3, "High-velocity crossbow with pre-loaded shots."),
        ("slingshot", "Slingshot", "ranged", "ranged_weapon", "durability", 1, ["main", "rod", "cord"], ["grip", "coating"], 2, "Rapid pebble launcher for early ranged defense."),
        ("arrow", "Arrow", "ranged", "projectile", "durability", 1, ["main", "rod", "fletching"], ["tip", "coating"], 1, "Modular silent arrows combining arrowhead, shaft, and fletching."),
        ("fishing_rod", "Fishing Rod", "ranged", "tool", "durability", 1, ["main", "rod", "cord"], ["grip", "coating"], 2, "Modular fishing rod with trait support."),
        # Armor & Defense
        ("helmet", "Helmet", "armor", "armor", "armor_durability", 11, ["main"], ["lining", "tip", "coating"], 5, "Head protection (11× armor durability factor)."),
        ("chestplate", "Chestplate", "armor", "armor", "armor_durability", 16, ["main"], ["lining", "tip", "coating"], 8, "Core torso armor (16× armor durability factor, highest defense slot)."),
        ("leggings", "Leggings", "armor", "armor", "armor_durability", 15, ["main"], ["lining", "tip", "coating"], 7, "Leg armor (15× armor durability factor)."),
        ("boots", "Boots", "armor", "armor", "armor_durability", 13, ["main"], ["lining", "tip", "coating"], 4, "Footwear armor (13× armor durability factor)."),
        ("elytra", "Elytra", "armor", "armor", "armor_durability", 25, ["main", "binding"], ["lining", "coating"], 6, "Glider wings with customizable durability, armor value, and traits (25× durability factor)."),
        ("shield", "Shield", "armor", "tool", "armor_durability", 337 / 15.0, ["main", "rod"], ["coating"], 2, "Modular blocking shield (~22.47× armor durability factor)."),
        # Curios
        ("ring", "Ring", "curio", "curio", "durability", 1, ["main"], ["setting"], 2, "Curios ring slot that grants passive material and gemstone setting traits."),
        ("bracelet", "Bracelet", "curio", "curio", "durability", 1, ["main"], ["setting"], 3, "Curios bracelet slot for passive trait builds."),
        ("necklace", "Necklace", "curio", "curio", "durability", 1, ["main"], ["setting"], 3, "Curios necklace slot for passive trait builds."),
    ]

    # Map gearType -> mainPartId (e.g. sword -> sword_blade)
    part_dir = SG_ROOT / "src" / "generated" / "resources" / "data" / "silentgear" / "silentgear_parts"
    main_part_by_gt = {}
    for p in part_dir.glob("*.json"):
        raw = json.loads(p.read_text(encoding="utf-8"))
        if short_id(raw.get("part_type", "")) == "main":
            main_part_by_gt[short_id(raw.get("gear_type", ""))] = p.stem

    out = []
    for (gid, name, cat, parent, dur_stat, armor_mult, req, opt, default_main_count, desc) in defs:
        mc = main_counts.get(gid, default_main_count)
        out.append({
            "id": gid,
            "name": name,
            "category": cat,
            "parent": parent,
            "durabilityStat": dur_stat,
            "armorDurabilityMultiplier": armor_mult,
            "requiredParts": req,
            "optionalParts": opt,
            "mainMaterialCount": mc,
            "mainPartId": main_part_by_gt.get(gid),
            "description": desc,
        })
    return out


def main():
    materials = extract_materials()
    traits = extract_traits()
    parts = extract_parts()
    main_counts, gear_req = extract_gear_recipes()
    gear_types = build_gear_types(main_counts, gear_req)

    (OUT_DIR / "materials.json").write_text(json.dumps(materials, indent=2), encoding="utf-8")
    (OUT_DIR / "traits.json").write_text(json.dumps(traits, indent=2), encoding="utf-8")
    (OUT_DIR / "parts.json").write_text(json.dumps(parts, indent=2), encoding="utf-8")
    (OUT_DIR / "gearTypes.json").write_text(json.dumps(gear_types, indent=2), encoding="utf-8")

    core_count = sum(1 for m in materials if m["source"] == "core")
    mod_count = sum(1 for m in materials if m["source"] == "mod_compat")
    print(f"Extracted {len(materials)} materials ({core_count} core, {mod_count} mod_compat)")
    print(f"Extracted {len(traits)} traits")
    print(f"Extracted {len(parts)} parts")
    print(f"Extracted {len(gear_types)} gear types")


if __name__ == "__main__":
    main()
