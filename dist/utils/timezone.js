"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStartOfTodayVNInUTC = getStartOfTodayVNInUTC;
exports.isNewDrinkByDays = isNewDrinkByDays;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
function getStartOfTodayVNInUTC(now = new Date()) {
    const vnTime = new Date(now.getTime() + VN_OFFSET_MS);
    const startOfDayVN = Date.UTC(vnTime.getUTCFullYear(), vnTime.getUTCMonth(), vnTime.getUTCDate(), 0, 0, 0, 0);
    return new Date(startOfDayVN - VN_OFFSET_MS);
}
function isNewDrinkByDays(newFromDate, newDrinkDays, now = new Date()) {
    const diffMs = now.getTime() - newFromDate.getTime();
    return diffMs >= 0 && diffMs <= newDrinkDays * 24 * 60 * 60 * 1000;
}
