import COST_MAP from "../../public/cost-map.json";
import Papa from "papaparse";
import { Rarity, type FullUnitData } from "../data/unit-data";
import type { Range } from "./type-hacks";

const UNIT_COST_CSVS = import.meta.glob<string>('../../public/unit_data/unit_costs_*.csv', {
    query: '?raw',
    import: 'default',
    eager: true
});
const UNIT_COSTS = Object.entries(UNIT_COST_CSVS).map()


let levelingCosts: LevelXPGrowth|null = null;
let pause = false;

type LevelXPGrowth = {
    [type: string]: number[];
};

type MaterialCosts = {
    formXP: number;
    lvl30XP: number;
    lvlMaxXP: number;
    maxNP: number;
    sOrb: number;
    catseyes: {
        EX: number;
        RR: number;
        SR: number;
        UR: number;
        LR: number;
        dark: number;
    },
    other: {
        [name: string]: number;
    }
};

export type FullMaterialCosts = MaterialCosts & {
    ultra: MaterialCosts;
    has_units: boolean;
    has_ubers: boolean;
};

/**
 * Checks that the leveling costs are initialized.
 * @returns Whether the leveling costs have been initialized.
 */
function isInitialized(): boolean {
    return !!levelingCosts;
}

type rangeTo60 = Exclude<Range<61>, 0>;
type LevelingStatsCSV = { type: string } & {
    [K in rangeTo60]: number;
};

/**
 * Initializes leveling costs for all units.
 */
async function initializeLeveling() {
    if(pause || isInitialized()) return;
    pause = true;

    const csv = await fetch("./assets/unit_data/leveling_stats.csv");
    if(!csv.ok) throw new Error(`Failed to load leveling stats: ${csv.status}`);

    const parsed = Papa.parse<LevelingStatsCSV>(await csv.text(), {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true
    });

    const output = {} as LevelXPGrowth;
    for(const line of parsed.data) {
        const arr = [];
        for(let i = 1; i <= 60; i++) {
            arr[i] = line[i as rangeTo60] ?? 0;
        }
        output[line.type] = arr;
    }

    levelingCosts = output;
}

/**
 * Obtains the costs needed to upgrade a list of units.
 * @param unitList The list of units.
 * @returns The materials needed to upgrade the units.
 */
export default async function getCostsFor(unitList: FullUnitData[]): Promise<FullMaterialCosts> {
    if (!isInitialized()) {
        await initializeLeveling();
    }
    unitList.sort((a, b) => a.id - b.id);

    const tables = Object.groupBy(unitList, v => Math.floor(v.id / 100) * 100);
    const promises = [];

    const tableAllValues: FullMaterialCosts = {
        formXP: 0, lvl30XP: 0, lvlMaxXP: 0, maxNP: 0, sOrb: 0,
        catseyes: { EX: 0, RR: 0, SR: 0, UR: 0, LR: 0, dark: 0 },
        other: {},
        ultra: {} as MaterialCosts, has_units: false, has_ubers: false
    };
    for (const row of COST_MAP) {
        for (const evoMat of row) {
            tableAllValues.other[evoMat] = 0;
        }
    }

    const { has_units: _1, has_ubers: _2, ultra: _3, ...tableUltraValues } = tableAllValues;

    if (unitList.length === 0) {
        tableAllValues.ultra = tableUltraValues;
        tableAllValues.has_units = false;
        tableAllValues.has_ubers = false;
        return tableAllValues;
    }

    for (const key in tables) {
        const numKey = parseInt(key);
        promises.push(fetch(`./assets/unit_data/unit_costs_${numKey}.csv`)
            .then(r => r.text())
            .then(t => Papa.parse(t, {
                header: true,
                dynamicTyping: true,
                skipEmptyLines: true
            }).data)
            .then(entries => {
                for (const unit of tables[key]!) {
                    const row = entries[unit.id - numKey];

                    // ------------------------------------- XP costs ------------------------------------- 
                    const xpTable = getLevelingCosts(unit.rarity, row.LevelFormat);
                    if (unit.max_form >= 2 && unit.current_form < 2) {
                        tableAllValues.formXP += row.TrueXPCost;
                    }
                    if (unit.max_form >= 3 && unit.current_form < 3) {
                        tableAllValues.formXP += row.UltraXPCost;
                        tableUltraValues.formXP += row.UltraXPCost;
                    }
                    const lvl30 = Math.min(30, unit.level_cap.MaxLevel);
                    if (unit.level < lvl30) {
                        tableAllValues.lvl30XP += getXPToLvl(xpTable, lvl30, unit.level);
                    }
                    if (unit.level < unit.level_cap.MaxLevel) {
                        tableAllValues.lvlMaxXP += getXPToLvl(xpTable, unit.level_cap.MaxLevel, unit.level);

                        if (unit.level_cap.MaxLevel > 50) {
                            tableUltraValues.lvlMaxXP += getXPToLvl(xpTable, unit.level_cap.MaxLevel, Math.max(unit.level, 50));
                        }
                    }

                    // ------------------------------------- NP costs ------------------------------------- 
                    if (unit.talents.length > 0) {
                        const talentNPCosts = `${row.TalentNP}`.split("-");
                        unit.talents.forEach((/** @type {{ value: number; cap: number; }} */ talent, /** @type {string | number} */ i) => {
                            if (talent.value < talent.cap) {
                                tableAllValues.maxNP += getNPToLvl(TALENT_NP_MAP[unit.rarity][talentNPCosts[i]], talent.value);
                            }
                        });
                    }

                    if (unit.ultra_talents.length > 0) {
                        const ultraTalentNPCosts = `${row.UltraTalentNP}`.split("-");
                        unit.ultra_talents.forEach((/** @type {{ value: number; cap: number; }} */ talent, /** @type {string | number} */ i) => {
                            if (talent.value < talent.cap) {
                                const npIncrease = getNPToLvl(UT_NP_MAP[ultraTalentNPCosts[i]], talent.value);
                                tableAllValues.maxNP += npIncrease;
                                tableUltraValues.maxNP += npIncrease;
                            }
                        });
                    }

                    // ------------------------------------- Non-S Rank Orb Count -------------------------------------
                    if (unit.orb.length > 0) { // Talent orb
                        tableAllValues.sOrb += (unit.orb[0] === null || unit.orb[0].rank !== ORB_MAP.ranks.length - 1) ? 1 : 0;
                    }
                    if (unit.orb.length > 1) { // UT orb
                        const isSRank = (unit.orb[1] === null || unit.orb[1].rank !== ORB_MAP.ranks.length - 1) ? 1 : 0;
                        tableAllValues.sOrb += isSRank;
                        tableUltraValues.sOrb += isSRank;
                    }

                    // ------------------------------------- Catseye costs ------------------------------------- 
                    if (unit.level_cap.MaxLevel > 30) {
                        tableAllValues[`catseye_${unit.rarity}`] += 15 - Math.max(0, Math.min(15, unit.level - 30)); // 1 eye per level
                        tableAllValues[`catseye_${unit.rarity}`] += 10 - 2 * Math.max(0, Math.min(5, unit.level - 45)); // 2 eyes per level
                    }
                    if (unit.level_cap.MaxLevel > 50) {
                        tableAllValues.catseye_dark += 5 - Math.max(0, Math.min(5, unit.level - 50)); // 1 eye per level
                        tableAllValues.catseye_dark += 10 - 2 * Math.max(0, Math.min(5, unit.level - 55)); // 2 eyes per level
                        tableUltraValues.catseye_dark = tableAllValues.catseye_dark;
                    }

                    // ------------------------------------- Evolution Material costs -------------------------------------
                    if (unit.current_form < 2) {
                        for (let x = 1; x <= 5; x++) {
                            const material = row[`TrueMaterial${x}`];
                            if (material) {
                                tableAllValues[material] += parseInt(row[`TrueMaterialCount${x}`]);
                            }
                        }
                    }

                    if (unit.current_form < 3) {
                        for (let x = 1; x <= 5; x++) {
                            const material = row[`UltraMaterial${x}`];
                            if (material) {
                                const increase = parseInt(row[`UltraMaterialCount${x}`]);
                                tableAllValues[material] += increase;
                                tableUltraValues[material] += increase;
                            }
                        }
                    }
                }
            })
        );
    }

    await Promise.all(promises);

    tableAllValues.ultra = tableUltraValues;
    tableAllValues.has_units = true;
    tableAllValues.has_ubers = unitList.some((/** @type {{ rarity: string; }} */ u) => u.rarity === "UR");
    return tableAllValues;
}

/**
 * Calculates the amount of XP needed to level up a unit to a chosen level, starting at a specified level
 * @param xpTable The amount of XP needed for each level.
 * @param targetLvl The target level.
 * @param lvl The starting level.
 * @returns The amount of XP needed.
 */
function getXPToLvl(xpTable: number[], targetLvl: number, lvl: number): number {
    let sum = 0;

    for (let x = lvl + 1; x <= targetLvl; x++) {
        sum += xpTable[x]!;
    }

    return sum;
}

/**
 * Calculates the amount of NP needed to level up a talent to max from a given level.
 * @param npTable The amount of NP needed for each level.
 * @param lvl The starting level of the talent.
 * @returns The amount of NP needed.
 */
function getNPToLvl(npTable: number[], lvl: number): number {
    let sum = 0;

    for (let x = lvl; x < npTable.length; x++) {
        sum += npTable[x]!;
    }

    return sum;
}

/**
 * Gets the XP leveling costs for the specified unit type
 * @param rarity The unit's rarity, for when the unit lacks a levelFormat
 * @param levelFormat The level format the unit should use, or null if no level format was defined
 * @returns The XP leveling costs for a unit with the specified rarity/levelFormat.
 */
function getLevelingCosts(rarity: Rarity, levelFormat: string|null): number[] {
    if(!isInitialized()) return [];

    if(levelFormat !== null) {
        if (levelFormat in levelingCosts!) {
            return levelingCosts![levelFormat]!; 
        }

        throw new Error(`Unknown level format ${levelFormat}.`);
    }

    switch (rarity) {
        case Rarity.special:
        case Rarity.rare:
            return levelingCosts?.GachaRare ?? [];
        case Rarity.superRare:
            return levelingCosts?.GachaSR ?? [];
        case Rarity.uberRare:
        case Rarity.legendRare:
            return levelingCosts?.UR ?? [];
        case Rarity.normal:
        default:
            throw new Error("Attempting to get standard leveling cost for rarity that has no standard leveling cost.");
    }
}