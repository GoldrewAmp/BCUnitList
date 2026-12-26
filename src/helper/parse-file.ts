import Papa from "papaparse";
import SETTINGS from "../../public/settings.json";
import { Form } from "../data/unit-data";
import type { FullUnitData, LevelCap, Orb, Rarity, Talent, UnitStats } from "../data/unit-data";
import type { Loadout } from "../data/loadout-data";
import type { AllAbilities } from "../data/upgrade-data";
import type { CategoryMap } from "../category/category-parser";
import { decodeUnit } from "./encoder";

/**
 * Gets all valid level cap objects.
 * @returns A list of level caps.
 */
async function getLevelCaps(): Promise<LevelCap[]> {
    const csv = await fetch("./assets/unit_data/level_cap_stats.csv");
    if(!csv.ok) throw new Error(`Failed to load level cap CSV: ${csv.status}`);

    const parsed = Papa.parse<LevelCap>(await csv.text(), {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true
    });

    for(const error of parsed.errors) throw new Error(`Failed to parse level cap CSV: ${error.message}`);
    return parsed.data;
}

/**
 * Gets all unit data.
 * @param categories All categories. Uses the "collabs" and "small_collabs" super categories to determine if a unit is a collab unit. Uses the "other" super category's "Unobtainable" category to determine if the unit is unobtainable (meaning unobtainable without cheating, not just currently unobtainable).
 * @returns A list of every unit in the game.
 */
export async function getUnitData(categories: CategoryMap): Promise<FullUnitData[]> {
    const unitCount = SETTINGS.unitCount;
    const levelCaps = await getLevelCaps();
    const collabUnits = [...Object.values(categories["collabs"] ?? []).flat(), ...Object.values(categories["small_collabs"] ?? []).flat()];
    const unobtainableUnits = (categories["other"] ?? {})["Unobtainable"] ?? [];
    let totalLevel = 0;

    const output = new Array<FullUnitData>(unitCount + 1);

    async function loadChunk(offset: number): Promise<void> {
        const [baseUnitData, statUnitData] = await Promise.all([
            readDescriptiveData(offset, levelCaps),
            readStatData(offset)
        ]);

        for(const [i, unit] of baseUnitData.entries()) {
            totalLevel += unit.level + unit.plus_level;

            unit.stats = statUnitData[i]!;
            unit.collab = collabUnits.includes(unit.id);
            unit.unobtainable = unobtainableUnits.includes(unit.id);

            output[unit.id] = unit;
        }
    }

    const chunkCount = Math.floor(unitCount / 100) + 1;
    await Promise.all(Array.from({ length: chunkCount }, (_, x) => loadChunk(x * 100)));

    window.localStorage.setItem("ur", `${parseInt(window.localStorage.getItem("ur") ?? "0") + totalLevel}`);
    return output;
}

export type DescriptorCSV = {
    ID: number;
    Rarity: Rarity;
    InEN: "Y"|"N";
    NF: string|null;
    EF: string|null;
    TF: string|null;
    UF: string|null;
    LevelCapFormat: string|null;
    OrbCount: number;
    Talents: string|null;
    UltraTalents: string|null;
};

/**
 * Reads in a file containing all descriptive unit data (data that describes qualities of a unit).
 * @param fileNumber The starting unit id of the read file, a multiple of 100.
 * @param levelCaps A list of all valid level cap types.
 * @returns A partially filled out unit data object.
 */
async function readDescriptiveData(fileNumber: number, levelCaps: LevelCap[]): Promise<FullUnitData[]> {
    const csv = await fetch(`./assets/unit_data/units_${fileNumber}.csv`);
    if(!csv.ok) throw new Error(`Failed to load unit descriptor CSV ${fileNumber}: ${csv.status}`);

    const parsed = Papa.parse<DescriptorCSV>(await csv.text(), {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true
    });

    for(const error of parsed.errors) throw new Error(`Failed to parse unit descriptor CSV ${fileNumber}: ${error.message}`);

    const output = [];

    for(const entry of parsed.data) {
        let levelType = levelCaps.find(t => t.type === entry.LevelCapFormat);
        if(!levelType) {
            levelType = levelCaps.find(t => t.type === "Default");
        }
        if(!levelType) throw new Error("Unable to find level cap format data.");

        const maxForm = findMaxForm(entry.NF, entry.EF, entry.TF, entry.UF);

        const unitData = {
            id: entry.ID,
            rarity: entry.Rarity,
            in_EN: entry.InEN === "Y",
            collab: false,
            unobtainable: false,
            normal_form: entry.NF,
            evolved_form: entry.EF,
            true_form: entry.TF,
            ultra_form: entry.UF,
            max_form: maxForm,
            level_cap: levelType,
            current_form: Form.normal,
            level: 0,
            plus_level: 0,
            talents: parseTalents(entry.Talents),
            ultra_talents: parseTalents(entry.UltraTalents),
            orb: new Array(entry.OrbCount).fill(null) as Orb[],
            favorited: false,
            hidden: false,
            stats: [] as UnitStats[]
        };

        const storedData = window.localStorage.getItem(`${entry.ID}`);

        if(storedData !== null) {
            const decompressed = decodeUnit(storedData);
            unitData.current_form = decompressed.current_form;
            unitData.favorited = decompressed.favorited;
            unitData.hidden = decompressed.hidden;
            unitData.level = decompressed.level;
            unitData.plus_level = decompressed.plus_level;
            for(let x = 0; x < decompressed.orb.length; x++) {
                unitData.orb[x] = decompressed.orb[x];
            }
            for(let x = 0; x < decompressed.talents.length; x++) {
                unitData.talents[x]!.value = decompressed.talents[x];
            }
            for(let x = 0; x < decompressed.ultra_talents.length; x++) {
                unitData.ultra_talents[x]!.value = decompressed.ultra_talents[x];
            }
            
            if(unitData.id === 25) {
                window.localStorage.setItem("bhtf", `${unitData.current_form > 1 ? "1" : "0"}`);
            } else if(unitData.id === 127) {
                window.localStorage.setItem("bloom", `${unitData.current_form > 1 ? "1" : "0"}`);
            }
        } else if(entry.ID === 0) {
            // Game starts with this unit owned at level 1.
            unitData.level = 1;
        }

        output.push(unitData);
    }

    return output;
}

export type StatsCSV =  {
    ID: number;
    Form: number;
    Cost: number;
    Health: number;
    Damage: number;
    Range: number;
    KBCount: number;
    Speed: number;
    Cooldown: number;
    HasArea: "T"|"F";
    Traits: string;
    Abilities: string;
};

/**
 * Reads in a file containing all stat data (data that describes quantities of a unit).
 * @param fileNumber The starting unit id of the read file, a multiple of 100.
 * @returns A 2D array where the outer array determines the stat data of the unit with ID index + fileNumber, and the inner array determines which form the stats are for.
 */
async function readStatData(fileNumber: number): Promise<UnitStats[][]> {
    const output = [];

    const csv = await fetch(`./assets/unit_data/unit_abilities_${fileNumber}.csv`);
    if(!csv.ok) throw new Error(`Failed to read unit stats CSV ${fileNumber}: ${csv.status}`);

    const parsed = Papa.parse<StatsCSV>(await csv.text(), {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true
    });

    for(const error of parsed.errors) throw new Error(`Failed to parse unit stats CSV ${fileNumber}: ${error.message}`);

    for(const entry of parsed.data) {
        const outputObj = {
            cost: entry.Cost,
            health: entry.Health,
            damage: entry.Damage,
            range: entry.Range,
            knockbacks: entry.KBCount,
            speed: entry.Speed,
            cooldown: entry.Cooldown,
            has_area: entry.HasArea === "T",
            traits: [] as string[],
            abilities: entry.Abilities?.split("-") ?? []
        };

        if(entry.Traits === "All") {
            outputObj.traits = [...SETTINGS.traits];
        } else if(entry.Traits === "Non-Metal") {
            outputObj.traits = SETTINGS.traits.filter(t => t != "Metal");
        } else {
            outputObj.traits = entry.Traits?.split("-") ?? [];
        }

        const id = entry.ID - fileNumber;
        if(output[id]) {
            output[id].push(outputObj);
        } else {
            output[id] = [outputObj];
        }
    }

    return output;
}

/**
 * Finds the number of forms a unit has.
 * @param forms A list of form names, null if the unit lacks that form. 
 * @returns {number} The number of forms before the unit lacks a form.
 */
function findMaxForm(...forms: (string|null)[]): number {
    let counter = -1;
    for(const formName of forms) {
        if(formName) {
            counter++;
        } else {
            return counter;
        }
    }

    return counter;
}

/**
 * Parses talents from their encoding in the unit data csvs.
 * @param talentString The encoded string.
 * @returns A list of parsed talents.
 */
function parseTalents(talentString: string|null): Talent[] {
    if(!talentString) {
        return [];
    }

    const talents = talentString.split("-");

    return talents.map(e => { return {
        name: e.replace(/[0-9]+/i, ""),
        cap: parseInt(e.replace(/[^0-9]+/i, "")),
        value: 0
    }});
}

/**
 * Parses upgrades from localStorage.
 * @returns All upgrades' initial values.
 */
export function parseUpgrades(): AllAbilities {
    const abilityIconLevels = window.localStorage.getItem("abo");
    let upgradeData, upgradeUR = 0;

    if(!abilityIconLevels) {
        upgradeData = SETTINGS.abilities.abilityNames.map((/** @type {any} */ _) => { return {
            level: 1,
            plus: 0
        }});
    } else {
        upgradeData = abilityIconLevels.split("-").map(s => {
            const parts = s.split("+");

            if(parts.length < 2) throw new Error("Unable to parse ability upgrade");

            const output = {
                level: parseInt(parts[0]!),
                plus: parseInt(parts[1]!)
            };
            upgradeUR += output.level + output.plus;

            return output;
        });
    }

    window.localStorage.setItem("ur", `${parseInt(window.localStorage.getItem("ur") ?? "0") + upgradeUR}`);
    return { cgs: window.localStorage.getItem("cgs") === "1", abilities: upgradeData };
}

/**
 * Parses loadouts from localStorage.
 * @returns Parsed loadouts.
 */
export function parseLoadouts(): Loadout[] {
    const llp = window.localStorage.getItem("llp");
    if(llp?.trim()) {
        return llp.split(" ").map(b64 => JSON.parse(window.atob(b64)));
    }

    return [];
}