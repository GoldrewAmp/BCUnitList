//@ts-check

import COST_MAP from "../../../assets/cost-map.js";

/**
 * Creates a cost table based on the provided data.
 * @param {import("../../helper/find-costs").MATERIAL_COSTS} costData The cost data to use for the table.
 * @param {string} name The name of the table.
 * @returns {HTMLDivElement} The created table.
 */
export default function createTableFromData(costData, name) {
    const hasUbers = costData.has_ubers;

    const wrapper = document.createElement("div");
    wrapper.classList.add("evo-table");

    const titleWrapper = document.createElement("div");
    titleWrapper.classList.add("table-title-wrapper");

    const collapsible = document.createElement("div");
    collapsible.classList.add("collapsible");

    const collapseBox = document.createElement("div");
    collapseBox.classList.add("table-title-collapser");
    collapseBox.onclick = () => collapsible.classList.toggle("hidden");
    titleWrapper.appendChild(collapseBox);

    const title = document.createElement("h5");
    title.classList.add("table-title");
    title.textContent = name;
    titleWrapper.appendChild(title);

    if (hasUbers) {
        const uberToggleFilter = document.createElement("input");
        uberToggleFilter.classList.add("ut-uf-included");
        uberToggleFilter.title = "Exclude evolution materials that require dark catseyes to use";
        uberToggleFilter.type = "checkbox";
        uberToggleFilter.checked = true;
        uberToggleFilter.onchange = () => {
            wrapper.querySelectorAll(".evo-mat-wrapper").forEach(w => w.dispatchEvent(new CustomEvent("toggle-dark")));
        };

        const uberToggleLabel = document.createElement("label");
        uberToggleLabel.classList.add("included-label");
        uberToggleLabel.textContent = "Include Dark Catseye/UT/UF?";
        uberToggleLabel.title = "Whether evolution materials that require dark catseyes to use should be included in the totals";
        uberToggleLabel.appendChild(uberToggleFilter);
        titleWrapper.append(uberToggleLabel);
    }

    const xpNPWrapper = document.createElement("div");
    xpNPWrapper.classList.add("upgrade-cost-row");
    xpNPWrapper.append(
        createLabelledImageEvoBox("./assets/img/evo_mats/XP.png", "XP needed to perform all evolutions", "p-img", "EVO", costData.formXP, costData.ultra.formXP, hasUbers),
        createLabelledImageEvoBox("./assets/img/evo_mats/XP.png", "XP needed to level all units up to level 30", "p-img", "30", costData.lvl30XP, costData.ultra.lvl30XP),
        createLabelledImageEvoBox("./assets/img/evo_mats/XP.png", "XP needed to level all units to their maximum level", "p-img", "MAX", costData.lvlMaxXP, costData.ultra.lvlMaxXP, hasUbers),
        createEvoBox("./assets/img/evo_mats/NP.png", "NP needed for all talents", "p-img", costData.maxNP, costData.ultra.maxNP, hasUbers),
        createEvoBox("./assets/img/orb/empty-orb.png", "S-rank orbs needed to fill all talent orb slots", "s-rank", costData.sOrb, costData.ultra.sOrb, hasUbers)
    );

    const catseyeWrapper = document.createElement("div");
    catseyeWrapper.classList.add("upgrade-cost-row");
    catseyeWrapper.append(
        createEvoBox("./assets/img/evo_mats/Special_Catseye.png", "Special catseyes needed to fully level all units", "catseye", costData.catseye_EX, costData.ultra.catseye_EX),
        createEvoBox("./assets/img/evo_mats/Rare_Catseye.png", "Rare catseyes needed to fully level all units", "catseye", costData.catseye_RR, costData.ultra.catseye_RR),
        createEvoBox("./assets/img/evo_mats/Super_Rare_Catseye.png", "Super Rare catseyes needed to fully level all units", "catseye", costData.catseye_SR, costData.ultra.catseye_SR),
        createEvoBox("./assets/img/evo_mats/Uber_Rare_Catseye.png", "Uber Rare catseyes needed to fully level all units", "catseye", costData.catseye_UR, costData.ultra.catseye_UR),
        createEvoBox("./assets/img/evo_mats/Legend_Rare_Catseye.png", "Legend Rare catseyes needed to fully level all units", "catseye", costData.catseye_LR, costData.ultra.catseye_LR),
        createEvoBox("./assets/img/evo_mats/Dark_Catseye.png", "Dark catseyes needed to reach level 60 on all units", "catseye", costData.catseye_dark, costData.ultra.catseye_dark, hasUbers)
    );

    collapsible.append(xpNPWrapper, catseyeWrapper);
    for(const row of COST_MAP) {
        const evoMatWrapper = document.createElement("div");
        evoMatWrapper.classList.add("upgrade-cost-row");
        evoMatWrapper.append(...row.map(e => {
            if(e == "") {
                const gap = document.createElement("span");
                gap.classList.add("evo-mat-wrapper");
                return gap;
            }
            
            return createEvoBox(`./assets/img/evo_mats/${e}.png`,
                                `${e.replaceAll("_", " ")} needed to fully evolve all units`,
                                "evo-mat-icon",
                                costData[e],
                                costData.ultra[e],
                                hasUbers);
        }));
        collapsible.appendChild(evoMatWrapper);
    }

    wrapper.append(titleWrapper, collapsible);

    if (window.localStorage.getItem("s2") === "1") {
        collapseBox.click();
    }

    return wrapper;
}

/**
 * Creates an element representing an evolution material.
 * @param {string} img The image path as a string.
 * @param {string} title The title of the image.
 * @param {string} imgClass A class to assign to the image.
 * @param {number} baseAmt The base amount of this evolution material needed to max all units.
 * @param {number} ultraShift The amount of this evolution material needed only for things that require dark catseyes.
 * @param {boolean} [hasToggle = false] Whether the created element should support changing value based on the dark catseye toggle.
 * @returns {HTMLDivElement} The created element.
 */
function createEvoBox(img, title, imgClass, baseAmt, ultraShift, hasToggle = false) {
    const evoWrapper = document.createElement("div");
    evoWrapper.classList.add("evo-mat-wrapper");

    const imgBox = document.createElement("span");
    imgBox.classList.add("evo-img-spacer");

    const evoIMG = document.createElement("img");
    evoIMG.classList.add(imgClass);
    evoIMG.src = img;
    evoIMG.title = title;

    imgBox.appendChild(evoIMG);

    const evoTotal = document.createElement("p");
    evoTotal.classList.add("evo-mat-needed");
    evoTotal.textContent = baseAmt.toLocaleString();
    if (hasToggle) {
        evoWrapper.addEventListener("toggle-dark", () => {
            evoTotal.classList.toggle("lightened");
            const numberDisplay = evoTotal.classList.contains("lightened") ? (baseAmt - ultraShift) : baseAmt;
            evoTotal.textContent = numberDisplay.toLocaleString();
        });
    }

    evoWrapper.append(imgBox, evoTotal);
    return evoWrapper;
}

/**
 * Creates an element representing an evolution material whose image has text appended.
 * @param {string} img The image path as a string.
 * @param {string} title The title of the image.
 * @param {string} imgClass A class to assign to the image.
 * @param {string} imgSubtext The text to append to the image.
 * @param {number} baseAmt The base amount of this evolution material needed to max all units.
 * @param {number} ultraShift The amount of this evolution material needed only for things that require dark catseyes.
 * @param {boolean} [hasToggle = false] Whether the created element should support changing value based on the dark catseye toggle.
 * @returns {HTMLDivElement} The created element.
 */
function createLabelledImageEvoBox(img, title, imgClass, imgSubtext, baseAmt, ultraShift, hasToggle = false) {
    const evoWrapper = document.createElement("div");
    evoWrapper.classList.add("evo-mat-wrapper");

    const imgBox = document.createElement("span");
    imgBox.classList.add("evo-img-spacer");
    imgBox.classList.add("table-img-label");

    const evoIMG = document.createElement("img");
    evoIMG.classList.add(imgClass);
    evoIMG.src = img;
    evoIMG.title = title;

    const imgLabel = document.createElement("p");
    imgLabel.classList.add("evo-img-label");
    imgLabel.textContent = imgSubtext;

    imgBox.append(evoIMG, imgLabel);

    const evoTotal = document.createElement("p");
    evoTotal.classList.add("evo-mat-needed");
    evoTotal.textContent = baseAmt.toLocaleString();
    if (hasToggle) {
        evoWrapper.addEventListener("toggle-dark", () => {
            evoTotal.classList.toggle("lightened");
            const numberDisplay = evoTotal.classList.contains("lightened") ? (baseAmt - ultraShift) : baseAmt;
            evoTotal.textContent = numberDisplay.toLocaleString();
        });
    }

    evoWrapper.append(imgBox, evoTotal);
    return evoWrapper;
}

/**
 * Creates an ability cost table.
 * @param {number} xpAmt The amount of XP needed to fully upgrade all abilities.
 * @return {HTMLDivElement} A cost table modified to only contain the total XP tracker.
 */
export function createAbilityTableFromData(xpAmt) {
    const wrapper = document.createElement("div");
    wrapper.classList.add("evo-table");
    wrapper.classList.add("ability-upgrade-color");

    const titleWrapper = document.createElement("div");
    titleWrapper.classList.add("table-title-wrapper");

    const collapsible = document.createElement("div");
    collapsible.classList.add("collapsible");

    const collapseBox = document.createElement("div");
    collapseBox.classList.add("table-title-collapser");
    collapseBox.onclick = () => collapsible.classList.toggle("hidden");
    titleWrapper.appendChild(collapseBox);

    const title = document.createElement("h5");
    title.classList.add("table-title");
    title.textContent = "Abilities";
    titleWrapper.appendChild(title);

    const xpRow = document.createElement("div");

    xpRow.appendChild(createLabelledImageEvoBox("./assets/img/evo_mats/XP.png", "XP needed to level all units to their maximum level", "p-img", "MAX", xpAmt, 0, false));
    collapsible.appendChild(xpRow);
    wrapper.append(titleWrapper, collapsible);

    if (window.localStorage.getItem("s2") === "1") {
        collapseBox.click();
    }

    return wrapper;
}