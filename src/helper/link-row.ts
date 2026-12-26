import type { Orb, UnitRecord } from "../data/unit-data";

/**
 * Register delegate to call when a row changes any value.
 * @param row An element containing a unit row.
 * @param observerCallback A function to call when observing a change in the row's values.
 */
export function observeRowChange(row: HTMLElement, observerCallback: () =>  void) {
    row.querySelector(".unit-icon")?.addEventListener("click", observerCallback);
    row.querySelectorAll(".level-select").forEach((/** @type {Element} */ l) => l.addEventListener("change", observerCallback));
    row.querySelectorAll(".talent-box .talent-level").forEach((/** @type {Element} */ t) => t.addEventListener("change", observerCallback));
    row.querySelectorAll(".orb-selector").forEach((/** @type {Element} */ o) => o.addEventListener("change", observerCallback));
    row.querySelector(".fav-icon")?.addEventListener("click", observerCallback);
    row.querySelectorAll(".row-option .option-button").forEach((/** @type {Element} */ o) => o.addEventListener("click", observerCallback));
    row.addEventListener("generic-update", observerCallback);
}

/**
 * Removes registered delegate.
 * @param row An element containing a unit row.
 * @param observerCallback A function to call when observing a change in the row's values.
 */
export function unobserveRowChange(row: HTMLElement, observerCallback: () =>  void) {
    row.querySelector(".unit-icon")?.removeEventListener("click", observerCallback);
    row.querySelectorAll(".level-select").forEach((/** @type {Element} */ l) => l.removeEventListener("change", observerCallback));
    row.querySelectorAll(".talent-box .talent-level").forEach((/** @type {Element} */ t) => t.removeEventListener("change", observerCallback));
    row.querySelectorAll(".orb-selector").forEach((/** @type {Element} */ o) => o.removeEventListener("change", observerCallback));
    row.querySelector(".fav-icon")?.removeEventListener("click", observerCallback);
    row.querySelectorAll(".row-option .option-button").forEach((/** @type {Element} */ o) => o.removeEventListener("click", observerCallback));
    row.removeEventListener("generic-update", observerCallback);
}

/**
 * Obtains a unit's values from that unit's row in a unit table.
 * @param row The element containing the row to get values from.
 * @returns The unit's data.
 */
export function getValuesFromRow(row: HTMLElement): UnitRecord {
    const output = {
        id: parseInt(row.querySelector(".row-id")?.textContent ?? "0"),
        current_form: parseInt(row.querySelector<HTMLElement>(".row-image")!.dataset.form ?? "0"),
        level: parseInt(row.querySelector<HTMLInputElement>(".max-level.level-select")!.value),
        plus_level: 0,
        talents: [] as number[],
        ultra_talents: [] as number[],
        orb: [] as Orb[],
        favorited: row.querySelector<HTMLElement>(".row-favorite .fav-wrapper")!.dataset.favorited === "1",
        hidden: row.classList.contains("hidden")
    };

    const plusLevel = row.querySelector<HTMLInputElement>(".max-plus-level.level-select");
    if(plusLevel) {
        output.plus_level = parseInt(plusLevel.value);
    }

    const talents = [...row.querySelectorAll(".talent-box.regular-talent")];
    if(talents.length > 0) {
        output.talents = talents.map(t => parseInt(t.querySelector(".talent-level")?.textContent ?? "0"));
    }
    const ultraTalents = [...row.querySelectorAll(".talent-box.ultra-talent")];
    if(ultraTalents.length > 0) {
        output.ultra_talents = ultraTalents.map(t => parseInt(t.querySelector(".talent-level")?.textContent ?? "0"));
    }

    const orbs = [...row.querySelectorAll(".orb-selector")];
    if(orbs.length > 0) {
        output.orb = orbs.map(o => {
            if(!o.querySelector<HTMLElement>(".orb-color")!.dataset.trait) {
                return null;
            }

            return {
                trait: parseInt(o.querySelector<HTMLElement>(".orb-color")!.dataset.trait ?? "0"),
                type: parseInt(o.querySelector<HTMLElement>(".orb-type")!.dataset.type ?? "0"),
                rank: parseInt(o.querySelector<HTMLElement>(".orb-rank")!.dataset.rank ?? "0")
            };
        });
    }

    return output;
}