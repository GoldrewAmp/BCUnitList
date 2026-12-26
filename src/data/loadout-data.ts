import type { RequiredUnitData } from "./unit-data";

type LoadoutBase<T> = {
    title: string;
    units: T[];
    forms: number[];
    baseType: [number, number, number];
    baseLevel: [number, number, number];
}

export type Loadout = LoadoutBase<number>;
export type FullLoadout = LoadoutBase<RequiredUnitData>;

/**
 * A class containing all loadout data.
 */
export default class LoadoutData {
    #loadouts: Loadout[];
    #loadoutEncodings: string[];

    /**
     * Creates a new LoadoutData object with previously existing loadouts.
     * @param loadouts 
     */
    constructor(loadouts: Loadout[]) {
        this.#loadouts = loadouts;
        this.#loadoutEncodings = loadouts.map(l => window.btoa(JSON.stringify(l)));
    }

    /**
     * Gets all loadouts.
     * @returns An ordered list of existing loadouts.
     */
    getLoadouts(): Loadout[] {
        return this.#loadouts;
    }

    /**
    * Updates an the loadout at the provided index to the provided values, or creates the loadout if there is no loadout at that index.
    * @param index The index of the loadout to add or modify.
    * @param newLoadout The updated loadout.
    */
    updateLoadout(index: number, newLoadout: Loadout) {
        this.#loadouts[index] = newLoadout;
        this.#loadoutEncodings[index] = window.btoa(JSON.stringify(newLoadout));
        window.localStorage.setItem("llp", this.#loadoutEncodings.join(" "));
    }

    /**
     * Removes a loadout from memory.
     * @param index The index of the loadout to be removed.
     */
    removeLoadout(index: number) {
        this.#loadouts.splice(index, 1);
        this.#loadoutEncodings.splice(index, 1);
        window.localStorage.setItem("llp", this.#loadoutEncodings.join(" "));
    }
}