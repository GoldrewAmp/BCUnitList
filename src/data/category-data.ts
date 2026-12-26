import type { CategoryMap, SuperCategory } from "../category/category-parser";

/**
 * Defines an ordering of categories within their super category, to try and make category access more consistent.
 */
export type CategoryOrdering = {
    [superCategory: string]: string[];
};

/**
 * A class containing all category data.
 */
export default class CategoryData {
    #categories: CategoryMap;
    #categoryOrdering: CategoryOrdering;

    /**
     * Creates an object containing the provided category data.
     * @param categories 
     */
    constructor(categories: CategoryMap) {
        this.#categories = categories;
        this.#categoryOrdering = {};
        
        for(const [superCatName, superCat] of Object.entries(this.#categories)) {
            const sortedSubKeys = Object.keys(superCat).sort((a, b) => (superCat[a]![0] ?? Number.POSITIVE_INFINITY) - (superCat[b]![0] ?? Number.POSITIVE_INFINITY));
            this.#categoryOrdering[superCatName] = sortedSubKeys;
        }
    }

    /**
     * Gets all categories.
     * @param isFiltered Whether the returned categories should not include globally filtered categories.
     * @returns All unfiltered categories, or an empty object if all categories are filtered.
     */
    getCategories(isFiltered: boolean): CategoryMap {
        const clone = {} as CategoryMap;
        
        for(const superKey of Object.keys(this.#categories)) {
            const categoryFilterBitfield = window.localStorage.getItem(`gk-${superKey}`) ?? "";
            if(!(isFiltered && categoryFilterBitfield.charAt(0) === "0")) {
                const cloneSub = {} as SuperCategory;
                const subKeyOrder = this.#categoryOrdering[superKey]!;
                
                for(let x = 0; x < subKeyOrder.length; x++) {
                    if(!(isFiltered && categoryFilterBitfield.charAt(x + 1) === "0")) {
                        cloneSub[subKeyOrder[x]!] = this.#categories[superKey]![subKeyOrder[x]!]!;
                    }
                }
    
                if(cloneSub) {
                    clone[superKey] = cloneSub;
                }
            }
        }
    
        return clone;
    }

    /**
     * Gets all categories' ordering.
     * @returns All categories and their order within each super-category.
     */
    getCategoryOrders(): CategoryOrdering {
        return this.#categoryOrdering;
    }
    
    /**
     * Creates or modifies a custom category.
     * @param name The name of the category being initialized. 
     * @param units A list of unit IDs included in the category.
     */
    setCustomCategory(name: string, units: number[]) {
        if(!this.#categories["custom"] || !this.#categoryOrdering["custom"]) {
            this.#categories["custom"] = {};
            this.#categoryOrdering["custom"] = [];
        }

        this.#categories["custom"][name] = units.sort();
        this.#categoryOrdering["custom"] = this.#categoryOrdering["custom"].filter(n => n !== name);
        this.#categoryOrdering["custom"].push(name);
        this.#recordCustomCategory(name, units);
    }
    
    /**
     * Removes a custom category.
     * @param name The name of the category being removed.
     */
    removeCustomCategory(name: string) {
        if(this.#categories["custom"] == undefined || this.#categoryOrdering["custom"] == undefined) return;

        delete this.#categories["custom"][name];
        this.#categoryOrdering["custom"].splice(this.#categoryOrdering["custom"].indexOf(name), 1);

    
        if(Object.keys(this.#categories["custom"]).length === 0) {
            delete this.#categories["custom"];
            delete this.#categoryOrdering["custom"];
        }
    
        this.#recordCustomCategory(name, []);
    }

    /**
     * Converts a category to an encoded string and saves it to localStorage.
     * @param {string} categoryName The name of the category.
     * @param {number[]} categoryValues The list of unit IDs for units in the category.
     */
    #recordCustomCategory(categoryName: string, categoryValues: number[]) {
        if(categoryValues.length === 0) {
            window.localStorage.removeItem(`_cc-${categoryName}`);
        } else {
            window.localStorage.setItem(`_cc-${categoryName}`, window.btoa(JSON.stringify({c:categoryName,v:categoryValues})));
        }
    }
}