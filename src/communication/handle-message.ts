import UserData from "../data/user-data.js";

export enum ResponseType {
    GET_UNIT,
    GET_UNIT_LIST,
    GET_ALL_OF_RARITY,
    GET_ALL_FAVORITED,
    GET_ALL,
    UPDATE_UNIT,
    IS_ANY_UNFILTERED,

    GET_ABILITY,
    GET_ALL_ABILITY,
    GET_CGS,
    GET_UPGRADE_COSTS,
    UPDATE_ABILITY,
    UPDATE_CGS,

    GET_CATEGORIES,
    GET_CATEGORIES_ORDER,
    MODIFY_CUSTOM_CATEGORY,
    DELETE_CUSTOM_CATEGORY,

    GET_LOADOUTS,
    MODIFY_LOADOUT,
    DELETE_LOADOUT,

    DISPLAY_MESSAGE,
    DELETE_USER_DATA
}

export type UnitFilter = (dataManager: UserData, content: any, ignore_filters: boolean) => any|null;

const MESSAGE_RESPONSE = new Map<ResponseType, UnitFilter>();

/* -------------------------------------- UNIT DATA REQUESTS -------------------------------------- */
MESSAGE_RESPONSE.set(ResponseType.GET_UNIT, (dataManager, content, ignore_filters) => dataManager.unitData.getUnitData(content.target, content.dataType, !ignore_filters));
MESSAGE_RESPONSE.set(ResponseType.GET_UNIT_LIST, (dataManager, content, ignore_filters) => dataManager.unitData.getUnitListData(content.target, content.dataType, !ignore_filters));
MESSAGE_RESPONSE.set(ResponseType.GET_ALL_OF_RARITY, (dataManager, content, ignore_filters) => dataManager.unitData.getAllUnitData(u => u.rarity === content.target, content.dataType, !ignore_filters));
MESSAGE_RESPONSE.set(ResponseType.GET_ALL_FAVORITED, (dataManager, content, ignore_filters) => dataManager.unitData.getAllUnitData(u => u.favorited, content, !ignore_filters));
MESSAGE_RESPONSE.set(ResponseType.GET_ALL, (dataManager, content, ignore_filters) => dataManager.unitData.getAllUnitData(null, content, !ignore_filters));
MESSAGE_RESPONSE.set(ResponseType.UPDATE_UNIT, (dataManager, content, _ignore_filters) => dataManager.unitData.updateUnit(content));
MESSAGE_RESPONSE.set(ResponseType.IS_ANY_UNFILTERED, (dataManager, content, ignore_filters) => dataManager.unitData.getUnitListData(content.target, content.dataType, !ignore_filters).length > 0);

/* -------------------------------------- UPGRADE (ABILITY) REQUESTS -------------------------------------- */
MESSAGE_RESPONSE.set(ResponseType.GET_ABILITY, (dataManager, content, _ignore_filters) => dataManager.upgradeData.getAbility(content));
MESSAGE_RESPONSE.set(ResponseType.GET_ALL_ABILITY, (dataManager, _content, _ignore_filters) => dataManager.upgradeData.getAllAbilities());
MESSAGE_RESPONSE.set(ResponseType.GET_CGS, (dataManager, _content, _ignore_filters) => dataManager.upgradeData.getCGS());
MESSAGE_RESPONSE.set(ResponseType.GET_UPGRADE_COSTS, (dataManager, _content, _ignore_filters) => dataManager.upgradeData.getUpgradeCosts());
MESSAGE_RESPONSE.set(ResponseType.UPDATE_ABILITY, (dataManager, content, _ignore_filters) => dataManager.upgradeData.updateAbility(content.id, content.level, content.plus));
MESSAGE_RESPONSE.set(ResponseType.UPDATE_CGS, (dataManager, content, _ignore_filters) => dataManager.upgradeData.updateCGS(content));

/* -------------------------------------- CATEGORY REQUESTS -------------------------------------- */
MESSAGE_RESPONSE.set(ResponseType.GET_CATEGORIES, (dataManager, _content, ignore_filters) => dataManager.categories.getCategories(!ignore_filters));
MESSAGE_RESPONSE.set(ResponseType.GET_CATEGORIES_ORDER, (dataManager, _content, _ignore_filters) => dataManager.categories.getCategoryOrders());
MESSAGE_RESPONSE.set(ResponseType.MODIFY_CUSTOM_CATEGORY, (dataManager, content, _ignore_filters) => dataManager.categories.setCustomCategory(content.category, content.newUnits));
MESSAGE_RESPONSE.set(ResponseType.DELETE_CUSTOM_CATEGORY, (dataManager, content, _ignore_filters) => dataManager.categories.removeCustomCategory(content));

/* -------------------------------------- LOADOUT REQUESTS -------------------------------------- */
MESSAGE_RESPONSE.set(ResponseType.GET_LOADOUTS, (dataManager, _content, _ignore_filters) => dataManager.loadouts.getLoadouts());
MESSAGE_RESPONSE.set(ResponseType.MODIFY_LOADOUT, (dataManager, content, _ignore_filters) => dataManager.loadouts.updateLoadout(content.position, content.loadout));
MESSAGE_RESPONSE.set(ResponseType.DELETE_LOADOUT, (dataManager, content, _ignore_filters) => dataManager.loadouts.removeLoadout(content));

/* -------------------------------------- OTHER REQUESTS -------------------------------------- */
MESSAGE_RESPONSE.set(ResponseType.DISPLAY_MESSAGE, (dataManager, content, _ignore_filters) => dataManager.sendMessage(content.message, content.isError));

export default MESSAGE_RESPONSE;