import SETTINGS from "../../public/settings.json";
import ORB_MAP from "../../public/orb-map.json";
import type { FullUnitData, UnitRecord } from "../data/unit-data";
import { getAbilityOrb, getDesiredLevel, getEffectOrb, getLevelStatMult, getTalentStatMod, getTraitSpecificMult, getTreasurePercent, getUnitTraitTargets, hasAbility } from "./calculate-stat-mult";

export enum CalculatorLevelOptions {
    level_current,
    level_1,
    level_30,
    level_50,
    level_max
};

export type CalculatorOptions = {
    targetTraits: string[];
    targetSubTraits: string[];
    testLevelValue: CalculatorLevelOptions;
    includeTalents: boolean;
    includeOrbs: boolean;
    eocChapterPrice: number;
    talentIgnoreForm: boolean;
}

export const DEFAULT_CALCULATOR_OPTIONS: CalculatorOptions = {
    targetTraits: [],
    targetSubTraits: [],
    testLevelValue: CalculatorLevelOptions.level_30,
    includeTalents: true,
    includeOrbs: true,
    eocChapterPrice: 2, // Currently unused
    talentIgnoreForm: true
}

/**
 * Calculates the effective cost of a unit.
 * @param initialValue The cost before any modifiers.
 * @param updatedData Values for the unit that can be modified, e.g. level, talents, etc.
 * @param fixedData Values for the unit that cannot be modified. Also contains modifiable values, but these may be outdated and should not be used.
 * @param calculatorOptions Options for modifying the calculations for convenience.
 * @returns The calculated cost.
 */
export function calculateCost(initialValue: number, updatedData: UnitRecord, fixedData: FullUnitData, calculatorOptions: CalculatorOptions = DEFAULT_CALCULATOR_OPTIONS): number {
    let cost = initialValue;

    cost -= getTalentStatMod("Cost_Down", fixedData, updatedData, calculatorOptions.talentIgnoreForm);

    if(calculatorOptions.eocChapterPrice === 1) {
        cost = Math.ceil(cost * 2 / 3);
    } else if(calculatorOptions.eocChapterPrice === 3) {
        cost = Math.ceil(cost * 4 / 3);
    }

    return cost;
}

/**
 * Calculates the effective health of a unit.
 * @param initialValue The health value before any modifiers.
 * @param updatedData Values for the unit that can be modified, e.g. level, talents, etc.
 * @param fixedData Values for the unit that cannot be modified. Also contains modifiable values, but these may be outdated and should not be used.
 * @param calculatorOptions Options for modifying the calculations for convenience.
 * @returns {number} The calculated health.
 */
export function calculateHealth(initialValue: number, updatedData: UnitRecord, fixedData: FullUnitData, calculatorOptions: CalculatorOptions = DEFAULT_CALCULATOR_OPTIONS): number {
    const shieldMult = 1 + 0.5 * getTreasurePercent("Legendary Cat Shield", "eoc");
    const usedLevel = getDesiredLevel(calculatorOptions.testLevelValue, updatedData.level + updatedData.plus_level, fixedData);

    let health = getLevelStatMult(initialValue, usedLevel, fixedData.id, fixedData.rarity, shieldMult);
    health *= getTraitSpecificMult(fixedData, updatedData, calculatorOptions, "def");
    
    for(const subtrait of calculatorOptions.targetSubTraits) {
        const subtraitIndex = SETTINGS.subTraits.indexOf(subtrait);
        const subtraitKillerAbility = SETTINGS.subTraitKillers[subtraitIndex]!;

        const healthOptions = [1];
        if (hasAbility(subtraitKillerAbility, fixedData, updatedData, calculatorOptions.includeTalents, calculatorOptions.talentIgnoreForm)) {
            healthOptions.push(SETTINGS.subTraitEffectMult.def[subtraitKillerAbility as keyof typeof SETTINGS.subTraitEffectMult.def]);
        }

        if (calculatorOptions.includeOrbs) {
            healthOptions.push(...getAbilityOrb(subtraitKillerAbility, updatedData).map(o => ORB_MAP.type_mults.def[subtraitKillerAbility][o.rank]));
        }

        health /= Math.min(...healthOptions);
    }

    if(calculatorOptions.includeOrbs) {
        if(calculatorOptions.targetSubTraits.includes("Colossus")) {
            health *= getAbilityOrb("Colossus_Slayer", updatedData).reduce((prev, curr) => Math.max(prev, ORB_MAP.type_mults.def.Colossus_Slayer[curr.rank]), 1);
        }
    }

    if(calculatorOptions.includeTalents) {
        health *= 1 + getTalentStatMod("Defense", fixedData, updatedData, calculatorOptions.talentIgnoreForm);
    }

    if(calculatorOptions.includeOrbs) {
        const orbDef = getEffectOrb("Defense", calculatorOptions.targetTraits, updatedData).reduce((prev, next) => prev + ORB_MAP.type_mults.def.Defense[next.rank], 1);
        health *= orbDef;
    }

    return Math.max(1, Math.floor(health));
}

/**
 * Calculates the effective damage of a unit.
 * @param initialValue The damage value before any modifiers.
 * @param updatedData Values for the unit that can be modified, e.g. level, talents, etc.
 * @param fixedData Values for the unit that cannot be modified. Also contains modifiable values, but these may be outdated and should not be used.
 * @param calculatorOptions Options for modifying the calculations for convenience.
 * @returns The calculated damage.
 */
export function calculateDamage(initialValue: number, updatedData: UnitRecord, fixedData: FullUnitData, calculatorOptions: CalculatorOptions = DEFAULT_CALCULATOR_OPTIONS): number {
    if(calculatorOptions.targetTraits.length > 0 &&
       hasAbility("Restricted_Target", fixedData, updatedData, calculatorOptions.includeTalents, calculatorOptions.talentIgnoreForm) &&
       getUnitTraitTargets(fixedData, updatedData, calculatorOptions.includeTalents, calculatorOptions.talentIgnoreForm).every(t => !calculatorOptions.targetTraits.includes(t))) {
        // If can only attack certain traits and none of the selected traits are those traits, cannot attack, and thus does 0 damage
        return 0;
    }

    const swordMult = 1 + 0.5 * getTreasurePercent("Legendary Cat Sword", "eoc");
    const usedLevel = getDesiredLevel(calculatorOptions.testLevelValue, updatedData.level + updatedData.plus_level, fixedData);

    let damage = getLevelStatMult(initialValue, usedLevel, fixedData.id, fixedData.rarity, swordMult);
    damage *= getTraitSpecificMult(fixedData, updatedData, calculatorOptions, "atk");
    
    for(const subtrait of calculatorOptions.targetSubTraits) {
        const subtraitIndex = SETTINGS.subTraits.indexOf(subtrait);
        const subtraitKillerAbility = SETTINGS.subTraitKillers[subtraitIndex]!;

        const damageOptions = [1];
        if(hasAbility(subtraitKillerAbility, fixedData, updatedData, calculatorOptions.includeTalents, calculatorOptions.talentIgnoreForm)) {
            damageOptions.push(SETTINGS.subTraitEffectMult.atk[subtraitKillerAbility as keyof typeof SETTINGS.subTraitEffectMult.atk]);
        }

        if (calculatorOptions.includeOrbs) {
            damageOptions.push(...getAbilityOrb(subtraitKillerAbility, updatedData).map(o => ORB_MAP.type_mults.atk[subtraitKillerAbility][o.rank]));
        }

        damage *= Math.max(...damageOptions);
    }

    if(calculatorOptions.includeTalents) {
        damage *= 1 + getTalentStatMod("Attack", fixedData, updatedData, calculatorOptions.talentIgnoreForm);
    }
    
    if(calculatorOptions.includeOrbs) {
        const flatOrbAtk = getEffectOrb("Attack", calculatorOptions.targetTraits, updatedData).reduce((prev, next) => prev + ORB_MAP.type_mults.atk.Attack[next.rank], 0);
        damage += flatOrbAtk * initialValue;
    }

    return Math.max(1, Math.floor(damage));
}

/**
 * Calculates the effective number of knockbacks of a unit.
 * @param initialValue The knockback count before any modifiers.
 * @param _updatedData Values for the unit that can be modified, e.g. level, talents, etc.
 * @param _fixedData Values for the unit that cannot be modified. Also contains modifiable values, but these may be outdated and should not be used.
 * @param _calculatorOptions Options for modifying the calculations for convenience, not currently used.
 * @returns The calculated knockback count.
 */
export function calculateKnockbacks(initialValue: number, _updatedData: UnitRecord, _fixedData: FullUnitData, _calculatorOptions: CalculatorOptions = DEFAULT_CALCULATOR_OPTIONS): number {
    return initialValue;
}

/**
 * Calculates the effective recharge time of a unit.
 * @param initialValue The recharge time before any modifiers.
 * @param updatedData Values for the unit that can be modified, e.g. level, talents, etc.
 * @param fixedData Values for the unit that cannot be modified. Also contains modifiable values, but these may be outdated and should not be used.
 * @param calculatorOptions Options for modifying the calculations for convenience.
 * @returns The calculated recharge time.
 */
export function calculateRechargeTime(initialValue: number, updatedData: UnitRecord, fixedData: FullUnitData, calculatorOptions: CalculatorOptions = DEFAULT_CALCULATOR_OPTIONS): number {
    let output = initialValue;

    // 30 is for 30 frames per second, since recharge is by number of frames and it doesn't make sense to say a unit recharges in, e.g., 42.53 frames.
    output -= Math.round(30 * getTreasurePercent("Relativity Clock", "eoc")) / 30;

    const abilityIndex = SETTINGS.abilities.abilityNames.indexOf("Research");
    const abilityLevels = window.localStorage.getItem("abo")?.split("-") ?? [];
    const researchLevels = abilityLevels[abilityIndex].split("+");
    const totalResearchLevel = parseInt(researchLevels[0]) + parseInt(researchLevels[1]);

    output -= 0.2 * (totalResearchLevel - 1); // - 0.2 sec per level starting at level 2 (since you start with level 1)

    output -= Math.round(30 * getTalentStatMod("Recover_Speed", fixedData, updatedData, calculatorOptions.talentIgnoreForm)) / 900; // 30 for 30 frames per second, / (30 * 30) because getTalentStatMod output is in frames

    return Math.max(2, output); // Recharge time cannot go below 2 seconds
}

/**
 * Calculates the effective range of a unit.
 * @param initialValue The range before any modifiers.
 * @param _updatedData Values for the unit that can be modified, e.g. level, talents, etc.
 * @param _fixedData Values for the unit that cannot be modified. Also contains modifiable values, but these may be outdated and should not be used.
 * @param _calculatorOptions Options for modifying the calculations for convenience, not currently used.
 * @returns The calculated range.
 */
export function calculateRange(initialValue: number, _updatedData: UnitRecord, _fixedData: FullUnitData, _calculatorOptions: CalculatorOptions = DEFAULT_CALCULATOR_OPTIONS): number {
    return initialValue;
}

/**
 * Calculates the effective speed of a unit.
 * @param initialValue The speed before any modifiers.
 * @param updatedData Values for the unit that can be modified, e.g. level, talents, etc.
 * @param fixedData Values for the unit that cannot be modified. Also contains modifiable values, but these may be outdated and should not be used.
 * @param calculatorOptions Options for modifying the calculations for convenience.
 * @returns The calculated speed.
 */
export function calculateSpeed(initialValue: number, updatedData: UnitRecord, fixedData: FullUnitData, calculatorOptions: CalculatorOptions = DEFAULT_CALCULATOR_OPTIONS): number {
    let speed = initialValue;

    speed += getTalentStatMod("Move_Speed", fixedData, updatedData, calculatorOptions.talentIgnoreForm);

    return speed;
}