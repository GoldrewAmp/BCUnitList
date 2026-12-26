import type { RequireAllKeys } from "../helper/type-hacks";

export enum Rarity {
    normal = "N",
    special = "EX",
    rare = "RR",
    superRare = "SR",
    uberRare = "UR",
    legendRare = "LR"
};

export enum Form {
    normal = 0,
    evolved = 1,
    true = 2,
    ultra = 3
};

export type LevelCap = {
    type: string;
    max_level: number;
    max_plus_level: number;
};

export type Talent = {
    name: string;
    cap: number;
    value: number;
};

export type Orb = {
    trait: number;
    type: number;
    rank: number;
} | null;

export type RequiredUnitData = {
    id: number;
    current_form: Form;
    level: number;
    plus_level: number;
    talents: number[];
    ultra_talents: number[];
    orb: Orb[];
};

export type UnitRecord = RequiredUnitData & {
    favorited: boolean;
    hidden: boolean;
};

export type UnitStats = {
    cost: number;
    health: number;
    damage: number;
    range: number;
    knockbacks: number;
    speed: number;
    cooldown: number;
    has_area: boolean;
    traits: string[];
    abilities: string[];
};

export type FullUnitData = {
    id: number;
    rarity: Rarity;
    in_EN: boolean;
    collab: boolean;
    unobtainable: boolean;
    normal_form: string|null;
    evolved_form: string|null;
    true_form: string|null;
    ultra_form: string|null;
    max_form: number;
    level_cap: LevelCap;
    current_form: Form;
    level: number;
    plus_level: number;
    talents: Talent[];
    ultra_talents: Talent[];
    orb: Orb[];
    favorited: boolean;
    hidden: boolean;
    stats: UnitStats[];
};

export enum UnitDataRequest {
    unit,
    owned_form_names,
    form_names,
    cost
};

type OwnedFormNames = [
    FullUnitData["id"],
    FullUnitData["normal_form"],
    NonNullable<FullUnitData["evolved_form"]>?,
    NonNullable<FullUnitData["true_form"]>?,
    NonNullable<FullUnitData["ultra_form"]>?
];

export type UnitDataRequestResponse = RequireAllKeys<UnitDataRequest, {
    [UnitDataRequest.unit]: FullUnitData;
    [UnitDataRequest.cost]: MaterialCost;
    [UnitDataRequest.form_names]: [FullUnitData["id"], FullUnitData["normal_form"], FullUnitData["evolved_form"], FullUnitData["true_form"], FullUnitData["ultra_form"]];
    [UnitDataRequest.owned_form_names]: OwnedFormNames;
}>;

export default class UnitData {
    #unitData: FullUnitData[];

    /**
     * Creates a new unit data object.
     * @param unitData A list of every unit's data.
     */
    constructor(unitData: FullUnitData[]) {
        this.#unitData = unitData;
    }

    /**
     * Checks if a unit has an ability.
     * @param unitData A unit's data to check for the ability. 
     * @param ability The ability to check for.
     * @param form The form of the unit to check for the ability.
     * @returns Whether the unit has the ability.
     */
    static hasAbility(unitData: FullUnitData, ability: string, form: number = unitData.current_form): boolean {
        const stats = unitData.stats[form];
        if(stats === undefined) throw new RangeError("hasAbility checking for form unit does not have.");

        return stats.abilities.includes(ability) ||
            unitData.talents.some(t => t.name === ability && t.value > 0) ||
            unitData.ultra_talents.some(ut => ut.name === ability && ut.value > 0);
    }

    /**
     * Converts unit data to a unit record.
     * @param unitData The unconverted data.
     * @returns The convered data.
     */
    static dataToRecord(unitData: FullUnitData): UnitRecord {
        return {
            id: unitData.id,
            current_form: unitData.current_form,
            level: unitData.level,
            plus_level: unitData.plus_level,
            talents: unitData.talents.map(t => t.value),
            ultra_talents: unitData.ultra_talents.map(u => u.value),
            orb: unitData.orb,
            favorited: unitData.favorited,
            hidden: unitData.hidden
        };
    }

    /**
     * Gets a singular unit.
     * @param id The unit's ID.
     * @param dataType What type of data is being obtained.
     * @param checkIfFiltered If true and the unit is hidden by a global filter, returns null.
     * @returns The requested data for the unit, or null if the unit is hidden.
     */
    getUnitData<K extends UnitDataRequest>(id: number, dataType: K, checkIfFiltered: boolean): UnitDataRequestResponse[K]|null {
        return this.getUnitListData([id], dataType, checkIfFiltered)[0] ?? null;
    }

    /**
     * Gets multiple units.
     * @param unitIDs A list of unit IDs to get.
     * @param dataType What type of data is being obtained.
     * @param checkIfFiltered If true and the unit is hidden by a global filter, returns null.
     * @returns The requested data for the unit, minus any data for filtered units.
     */
    getUnitListData<K extends UnitDataRequest>(unitIDs: number[], dataType: K, checkIfFiltered: boolean): UnitDataRequestResponse[K][] {
        const output: FullUnitData[] = [];

        for(const id of unitIDs) {
            if(id >= unitIDs.length) {
                throw new RangeError(`Requested unit data for unit whose ID is unknown: ${id}`);
            }

            if(!(checkIfFiltered && isGloballyFiltered(this.#unitData[id]))) {
                output.push(this.#unitData[id]!);
            }
        }

        return this.#getDataType(output, dataType);
    }

    /**
     * Gets all units, optionally filtering them by a conditional.
     * @param filterFunction A function to filter the returned units, separate from the global filter check. Use null if no filter is desired.
     * @param dataType What type of data is being obtained.
     * @param checkIfFiltered If true and the unit is hidden by a global filter, returns null.
     * @returns The requested data for the unit, minus any data for filtered units.
     */
    getAllUnitData<K extends UnitDataRequest>(filterFunction: ((u: FullUnitData) => boolean)|null, dataType: K, checkIfFiltered: boolean): UnitDataRequestResponse[K][] {
        if(filterFunction) {
            return this.#getDataType(this.#unitData.filter(u => filterFunction(u) && !(checkIfFiltered && isGloballyFiltered(u))), dataType);
        }

        return this.#getDataType(this.#unitData.filter(u => !(checkIfFiltered && isGloballyFiltered(u))), dataType);
    }

    /**
     * Updates a unit's customizable attributes based on the provided values.
     * @param data The values to update the unit with.
     */
    updateUnit(data: UnitRecord) {
        const id = data.id;

        if(this.#unitData[id] === undefined) throw new RangeError("updateUnit recieved invalid ID, could not find any pre-existing unit data.");
    
        this.#unitData[id].current_form = data.current_form ?? this.#unitData[id].current_form;
    
        const oldURCount = this.#unitData[id].level + this.#unitData[id].plus_level;
        this.#unitData[id].level = data.level ?? this.#unitData[id].level;
        this.#unitData[id].plus_level = data.plus_level ?? this.#unitData[id].plus_level;
        const userRankDelta = this.#unitData[id].level + this.#unitData[id].plus_level - oldURCount;
    

        if(data.talents) {
            for(let i = 0; i < this.#unitData[id].talents.length; i++) {
                this.#unitData[id].talents[i]!.value = data.talents[i]!;
            }
        }
        if(data.ultra_talents) {
            for(let i = 0; i < this.#unitData[id].ultra_talents.length; i++) {
                this.#unitData[id].ultra_talents[i]!.value = data.ultra_talents[i]!;
            }
        }
        this.#unitData[id].orb = data.orb ?? this.#unitData[id].orb;
        this.#unitData[id].favorited = data.favorited ?? this.#unitData[id].favorited;
        this.#unitData[id].hidden = data.hidden ?? this.#unitData[id].hidden;
    
        const entry = encodeUnitEntry(data);
        if(entry !== "") {
            window.localStorage.setItem(`${data.id}`, entry);
        } else {
            window.localStorage.removeItem(`${data.id}`);
        }

        window.localStorage.setItem("ur", `${parseInt(window.localStorage.getItem("ur") ?? "0") + userRankDelta}`);
        if(id === 25) {
            window.localStorage.setItem("bhtf", `${this.#unitData[id].current_form > 1 ? "1" : "0"}`);
        } else if(id === 127) {
            window.localStorage.setItem("bloom", `${this.#unitData[id].current_form > 1 ? "1" : "0"}`);
        }
    }

    /**
     * Gets a requested data attribute for all provided units.
     * @param units The units to get the requested data type for.
     * @param dataType The type of data to get per unit.
     * @returns The converted data.
     */
    #getDataType<K extends UnitDataRequest>(units: FullUnitData[], dataType: K): UnitDataRequestResponse[K][] {
        switch(dataType) {
            case UnitDataRequest.unit:
                return units;
            case UnitDataRequest.cost:
                return getCostsFor(units);
            case UnitDataRequest.form_names:
                return units.map(u => [u.id, u.normal_form, u.evolved_form, u.true_form, u.ultra_form]);
            case UnitDataRequest.owned_form_names:
                return units.filter(u => u.level > 0).map(u => [u.id, u.normal_form, u.evolved_form, u.true_form, u.ultra_form].slice(0, u.current_form + 2));
            default:
                throw new TypeError("Invalid unit data request type.");
        }
    }
}