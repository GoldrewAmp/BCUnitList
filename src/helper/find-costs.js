//@ts-check
import Papa from "../papaparse5.5.2.min.js";
import TALENT_NP_MAP from "../../public/talent-np-map.js";
import UT_NP_MAP from "../../public/ut-np-map.js";
import ORB_MAP from "../../public/orb-map.js";
import { RARITY } from "../data/unit-data.js";
import COST_MAP from "../../public/cost-map.js";

let levelingCost;
let pause = false;

/**
 * @typedef MATERIAL_COSTS
 * @property {number} formXP, @property {number} lvl30XP @property {number} lvlMaxXP @property {number} maxNP @property {number} sOrb
 * @property {number} catseye_EX @property {number} catseye_RR @property {number} catseye_SR @property {number} catseye_UR @property {number} catseye_LR @property {number} catseye_dark
 * @property {{[material: string]: number}} ultra @property {boolean} has_units @property {boolean} has_ubers
 */

/**
 * Checks that the leveling costs are initialized.
 * @returns {boolean} Whether the leveling costs have been initialized.
 */
function isInitialized() {
    return !!levelingCost;
}

/**
 * Initializes leveling costs for all units.
 */
async function initializeLeveling() {
    if (!pause && !isInitialized()) {
        pause = true;
        levelingCost = await fetch("./assets/unit_data/leveling_stats.csv")
            .then(r => r.text())
            .then(t => Papa.parse(t, { header: true, dynamicTyping: true, skipEmptyLines: true }).data)
            .catch(e => console.error(e));
    }
}

/**
 * Obtains the costs needed to upgrade a list of units.
 * @param {import("../data/unit-data.js").UNIT_DATA[]} unitList The list of units.
 * @returns {Promise<MATERIAL_COSTS>} The materials needed to upgrade the units.
 */
export default async function getCostsFor(unitList) {
    if (!isInitialized()) {
        await initializeLeveling();
    }
    unitList.sort((/** @type {{ id: number; }} */ a, /** @type {{ id: number; }} */ b) => a.id - b.id);

    const tables = Object.groupBy(unitList, (/** @type {{ id: number; }} */ v) => Math.floor(v.id / 100) * 100);
    const promises = [];

    const tableAllValues = {
        formXP: 0, lvl30XP: 0, lvlMaxXP: 0, maxNP: 0, sOrb: 0, catseye_EX: 0, catseye_RR: 0, catseye_SR: 0, catseye_UR: 0, catseye_LR: 0, catseye_dark: 0,
        ultra: {}, has_units: false, has_ubers: false
    };
    for (const row of COST_MAP) {
        for (const evoMat of row) {
            tableAllValues[evoMat] = 0;
        }
    }

    const { has_units: _1, has_ubers: _2, ultra: _3, ...tableUltraValues } = tableAllValues;

    if (unitList.length === 0) {
        tableAllValues.ultra = tableUltraValues;
        tableAllValues.has_units = false;
        tableAllValues.has_ubers = false;
        return tableAllValues;
    }

    for (const key of Object.keys(tables)) {
        const numKey = parseInt(key);
        promises.push(fetch(`./assets/unit_data/unit_costs_${numKey}.csv`)
            .then(r => r.text())
            .then(t => Papa.parse(t, {
                header: true,
                dynamicTyping: true,
                skipEmptyLines: true
            }).data)
            .then(entries => {
                for (const unit of tables[key]) {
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
 * @param {Object} xpTable The amount of XP needed for each level.
 * @param {number} targetLvl The target level.
 * @param {number} lvl The starting level.
 * @returns {number} The amount of XP needed.
 */
function getXPToLvl(xpTable, targetLvl, lvl) {
    let sum = 0;

    for (let x = lvl + 1; x <= targetLvl; x++) {
        // @ts-ignore level >= 0
        sum += xpTable[x];
    }

    return sum;
}

/**
 * Calculates the amount of NP needed to level up a talent to a chosen level.
 * @param {number[]} npTable The amount of NP needed for each level.
 * @param {number} lvl The target level for the talent.
 * @returns {number} The amount of NP needed.
 */
function getNPToLvl(npTable, lvl) {
    let sum = 0;

    for (let x = lvl; x < npTable.length; x++) {
        sum += npTable[x];
    }

    return sum;
}

/**
 * Gets the XP leveling costs for the specified unit type
 * @param {RARITY} rarity The unit's rarity, for when the unit lacks a levelFormat
 * @param {string|null} levelFormat The level format the unit should use, or null if no level format was defined
 * @returns {Object} The XP leveling costs for a unit with the specified rarity/levelFormat.
 */
function getLevelingCosts(rarity, levelFormat) {
    if (levelFormat) {
        return levelingCost.find((/** @type {{ Type: string; }} */ c) => c.Type === levelFormat);
    }

    switch (rarity) {
        case RARITY.SPECIAL:
        case RARITY.RARE:
            return levelingCost.find((/** @type {{ Type: string; }} */ c) => c.Type === "GachaRare");
        case RARITY.SUPER_RARE:
            return levelingCost.find((/** @type {{ Type: string; }} */ c) => c.Type === "GachaSR");
        case RARITY.UBER_RARE:
        case RARITY.LEGEND_RARE:
            return levelingCost.find((/** @type {{ Type: string; }} */ c) => c.Type === "UR");
        case RARITY.NORMAL:
        default:
            console.error("Attempting to get standard leveling cost for invalid rarity.");
            return {};
    }
}