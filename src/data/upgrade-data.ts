import SETTINGS from "../../public/settings.json";

export type Ability = {
    level: number;
    plus: number;
};

export type AllAbilities = {
    cgs: boolean;
    abilities: Ability[];
};

/**
 * A class containing all upgrade data.
 */
export default class UpgradeData {
    #cgs: boolean;
    #abilities: Ability[];

    /**
     * Creates an object containing the provided upgrade data.
     * @param upgradeData The initial upgrade values.
     */
    constructor(upgradeData: AllAbilities) {
        this.#cgs = upgradeData.cgs;
        this.#abilities = upgradeData.abilities;
    }


    /**
     * Gets the value of CGS.
     * @returns The state of CGS (owned/unowned).
     */
    getCGS(): boolean {
        return this.#cgs;
    }

    /**
     * Gets an upgrade's value.
     * @param index The index of the ability in the upgrade data.
     * @returns The values of the ability.
     */
    getAbility(index: number): Ability {
        if(index >= this.#abilities.length) throw new RangeError("Out of bounds while attempting to get ability data.");

        return this.#abilities[index]!;
    }

    /**
     * Gets the value of all abilities.
     * @returns The values of all abilities.
     */
    getAllAbilities(): Ability[] {
        return this.#abilities;
    }

    /**
     * Gets the total XP cost to max the level of all upgrades.
     * @returns The XP cost of all upgrades.
     */
    getUpgradeCosts(): number {
        let xpAmt = 0;

        if (!this.#cgs) {
            xpAmt += SETTINGS.abilities.costs.CGSxpAmt;
        }

        for (let x = 0; x < this.#abilities.length; x++) {
            const costTable = SETTINGS.abilities.costs.xpAmt[SETTINGS.abilities.costs.costTypes[x]!]!;
            for (let y = this.#abilities[x]!.level; y < SETTINGS.abilities.levelCaps[x]!; y++) {
                xpAmt += costTable[y]!;
            }
        }

        return xpAmt;
    }

    /**
     * Sets the owned state for CGS.
     * @param owned Whether CGS is owned or not.
     */
    updateCGS(owned: boolean) {
        window.localStorage.setItem("cgs", owned ? "1" : "0");
        this.#cgs = owned;
    }

    /**
     * Updates an ability with specified values.
     * @param index The index of the ability in stored data.
     * @param newLevel The value to apply to the ability's level.
     * @param newPlusLevel The value to apply to the ability's plus level.
     */
    updateAbility(index: number, newLevel: number, newPlusLevel: number) {
        const ability = this.#abilities[index];
        if(ability === undefined) throw new RangeError("Out of bounds while attempting to get ability data.");

        let urChange = newLevel - ability.level;
        ability.level = newLevel;

        urChange += (newPlusLevel - ability.plus);
        ability.plus = newPlusLevel;

        window.localStorage.setItem("abo", this.#abilities.map(v => `${v.level}+${v.plus}`).join("-"));
        window.localStorage.setItem("ur", `${parseInt(window.localStorage.getItem("ur") ?? "0") + urChange}`);
    }
}