import SETTINGS from "../../public/settings.json";

export type CategoryMap = {
    [superCategory: string]: SuperCategory;
};
export type SuperCategory = {
    [category: string]: number[];
};

type RecursiveCategoryMap = {
    [superCategory: string]: RecursiveSuperCategory;
};
type RecursiveSuperCategory = {
    [category: string]: (number | [string, string])[];
};

/**
 * Flattens a category map.
 * @param superCategories A map of super category names to super category contents.
 */
function flattenSuperCategories(superCategories: RecursiveCategoryMap): CategoryMap {
    const resolved = {} as CategoryMap;

    function resolveCategory(superCatName: string, catName: string): number[] {
        if(resolved[superCatName] && resolved[superCatName][catName]) return resolved[superCatName][catName];

        const superCategory = superCategories[superCatName];
        if(superCategory === undefined) throw new Error(`Invalid category reference. Super category ${superCatName} does not exist.`);

        const category = superCategory[catName];
        if(category === undefined) throw new Error(`Invalid category reference. Super category ${superCatName}, category ${catName}, does not exist.`);

        const result = [];
        for (const item of category) {
            if (Array.isArray(item)) {
                const [refSuper, refCat] = item;
                result.push(...resolveCategory(refSuper, refCat));
            } else {
                result.push(item);
            }
        }
        
        if(resolved[superCatName] === undefined) resolved[superCatName] = {};
        resolved[superCatName][catName] = result;
        return result;
    }

    for (const superCatName in superCategories) {
        for (const catName in superCategories[superCatName]) {
            resolveCategory(superCatName, catName);
        }
    }

    return resolved;
}

/**
 * Parses all categories from assets based on the file names listed in settings.js 's categoryTypes array , and from the custom category stored in localStorage, converting them to JSON.
 * @returns An object containing all categories, with keys being the super-categories, and objects being the parsed categories.
 */
export async function parseAllCategories(): Promise<CategoryMap> {
    const superCategories = {} as CategoryMap;

    await Promise.all(SETTINGS.categoryTypes.map(async c => superCategories[c] = await fetch(`./assets/unit_data/category/${c}.json`).then(r => r.json())));
    flattenSuperCategories(superCategories);

    const toParse = Object.keys(window.localStorage).filter(k => k.startsWith("_cc-"));
    if (toParse.length > 0) {
        superCategories["custom"] = {};
        for (const key of toParse) {
            const data = JSON.parse(window.atob(window.localStorage.getItem(key) ?? ""));
            superCategories["custom"][data.c] = data.v;
        }
    }

    return superCategories;
}