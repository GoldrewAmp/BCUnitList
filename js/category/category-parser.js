//@ts-check

import SETTINGS from "../../assets/settings.js";

/**
 * @typedef {(number | CategoryArray)[]} CategoryArray
 */

/**
 * Flattens a category map.
 * @param {{[key: string]: { [subKey: string]: (number|[string, string])[]; };}} superCategories A map of super category names to super category contents.
 */
function flattenSuperCategories(superCategories) {
    const resolved = new Map();

    function resolveCategory(superCatName, catName) {
        const key = superCatName + '\u0000' + catName;
        if (resolved.has(key)) return resolved.get(key);
        const category = superCategories[superCatName][catName];
        const result = [];
        for (const item of category) {
            if (Array.isArray(item)) {
                const [refSuper, refCat] = item;
                result.push(...resolveCategory(refSuper, refCat));
            } else {
                result.push(item);
            }
        }
        resolved.set(key, result);
        return result;
    }

    for (const superCatName in superCategories) {
        for (const catName in superCategories[superCatName]) {
            superCategories[superCatName][catName] = resolveCategory(superCatName, catName);
        }
    }
}

/**
 * Parses all categories from assets based on the file names listed in settings.js 's categoryTypes array , and from the custom category stored in localStorage, converting them to JSON.
 * @returns {Promise<import("../data/category-data").CATEGORY_MAP>} An object containing all categories, with keys being the super-categories, and objects being the parsed categories.
 */
export async function parseAllCategories() {
    const superCategories = {};
    await Promise.all(SETTINGS.categoryTypes.map(async p => superCategories[p] = await fetch(`./assets/unit_data/category/${p}.json`).then(r => r.json())));
    flattenSuperCategories(superCategories);

    const toParse = Object.keys(window.localStorage).filter(k => k.startsWith("_cc-"));
    if (toParse.length > 0) {
        superCategories["custom"] = {};
        for (const key of toParse) {
            //@ts-ignore keys must exist because toParse is created from localStorage.
            const data = JSON.parse(window.atob(window.localStorage.getItem(key)));
            superCategories["custom"][data.c] = data.v;
        }
    }

    return superCategories;
}