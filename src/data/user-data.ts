import type { CategoryMap } from "../category/category-parser";
import CategoryData from "./category-data";
import LoadoutData, { type Loadout } from "./loadout-data";
import UnitData, { type FullUnitData } from "./unit-data";
import UpgradeData, { type AllAbilities } from "./upgrade-data";

/**
 * A class containing all user data.
 */
export default class UserData {
    unitData: UnitData;
    upgradeData: UpgradeData;
    categories: CategoryData;
    loadouts: LoadoutData;
    sendMessage: (message: string, isErrorMsg: boolean) => void;

    /**
     * Creates a new user data object.
     * @param unitData A list of every unit's data.
     * @param upgradeData An object containing the data for all ability orbs.
     * @param categories An object containing all categories and the units in each category.
     * @param loadouts A list of all created loadouts.
     * @param messageCallback A function to call when trying to display a message in the iframe.
     */
    constructor(unitData: FullUnitData[], upgradeData: AllAbilities, categories: CategoryMap, loadouts: Loadout[], messageCallback: (mesage: string, isErrorMsg: boolean) => void) {
        this.unitData = new UnitData(unitData);
        this.upgradeData = new UpgradeData(upgradeData);
        this.categories = new CategoryData(categories);
        this.loadouts = new LoadoutData(loadouts);
        this.sendMessage = messageCallback;
    }
}