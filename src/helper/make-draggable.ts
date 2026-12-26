const MIN_DRAG_DISTANCE = 5; // 5 px offset before dragging instead of changing form

let mouseDownPos: { x: number, y: number, localX: number, localY: number }|null = null;
let target: HTMLElement|null = null;
let targetCallback: (() => void)|null = null;
let hoverTarget: HTMLElement|null = null;
let targetClone: HTMLElement|null = null;

/**
 * Moves a dragged unit chip to the current mouse location.
 */
window.addEventListener("mousemove", ev => {
    if(window.document.body.classList.contains("disabled-editing-mode")) {
        return;
    }
    if(mouseDownPos !== null && Math.sqrt(Math.pow(ev.clientX - mouseDownPos.x, 2) + Math.pow(ev.clientY - mouseDownPos.y, 2)) > MIN_DRAG_DISTANCE && !targetClone && target !== null) {
        target.style.pointerEvents = "none";
        targetClone = document.createElement("div");
        targetClone.classList.add("chip");
        targetClone.style.pointerEvents = "none";
        targetClone.style.position = "absolute";
        targetClone.style.opacity = "0.7";

        const targetIMG = target.querySelector("img")!;
        const targetCloneIMG = document.createElement("img");
        targetCloneIMG.classList.add("unit-icon");
        targetCloneIMG.src = targetIMG.src;
        targetCloneIMG.style.pointerEvents = "none";
        
        targetClone.appendChild(targetCloneIMG);
        window.document.body.appendChild(targetClone);
    }
    if(targetClone && mouseDownPos !== null) {
        targetClone.style.left = `${ev.pageX - mouseDownPos.localX}px`;
        targetClone.style.top = `${ev.pageY - mouseDownPos.localY}px`;
    }
});

/**
 * Checks for a unit chip being dragged, and if it is released above another unit chip from the same loadout, shifts the second unit chip out of the way.
 */
window.addEventListener("mouseup", () => {
    // Swap if target and hoverTarget exist
    if(target && hoverTarget) {
        const parent = target.parentElement;
        if(parent === null) throw new Error("Draggging elements requires a parent container to reposition element within the container.");

        const span = document.createElement("span"); // temp marker of where dragged unit is located
        parent.insertBefore(span, target);
        parent.insertBefore(target, hoverTarget.nextSibling); // nextSibling is null if none exists
        parent.insertBefore(hoverTarget, span);
        span.remove();
        
        sortIcons(parent);
        targetCallback && targetCallback();
    }
    mouseDownPos = null;
    if(target) {
        target.style.pointerEvents = "";
    }
    target = null;
    if(hoverTarget) {
        hoverTarget.classList.remove("dragover");
    }
    targetCallback = null;
    hoverTarget = null;
    if(targetClone) {
        targetClone.remove();
    }
    targetClone = null;
});

/**
 * Makes the unit chips in a loadout's wrapper element draggable.
 * @param loadoutIconList The wrapper containing the unit chips.
 * @param loadoutChangeCallback A function used to tell the page to save the updated loadout, or null if the loadout should not be saved.
 */
export default function makeDraggable(loadoutIconList: HTMLDivElement, loadoutChangeCallback: (() => void)|null = null) {
    const units = loadoutIconList.querySelectorAll<HTMLElement>(".chip");

    units.forEach(unit => {
        unit.addEventListener("mousedown", ev => {
            if(window.document.body.classList.contains("disabled-editing-mode") || !unit.classList.contains("set-unit")) {
                return;
            }
            const bBox = unit.getBoundingClientRect();
            mouseDownPos = { localX: ev.clientX - bBox.left, localY: ev.clientY - bBox.top, x: ev.pageX, y: ev.pageY };
            target = unit;
            targetCallback = loadoutChangeCallback;
        });
        unit.addEventListener("mouseenter", () => {
            if(window.document.body.classList.contains("disabled-editing-mode")) {
                return;
            }
            if(target && target !== unit && target.parentElement === unit.parentElement) {
                hoverTarget = unit;
                unit.classList.add("dragover");
            }
        });
        unit.addEventListener("mouseleave", () => {
            hoverTarget = null;
            unit.classList.remove("dragover");
        });
    });
}

/**
 * Sorts unit chips within a single loadout.
 * @param listWrapper The element containing the icons to be sorted.
 */
export function sortIcons(listWrapper: HTMLElement) {
    listWrapper.querySelectorAll(".chip").forEach(unit => {
        if(!unit.classList.contains("set-unit")) {
            listWrapper.appendChild(unit); // shifts unset units to end
        }
    })
}