const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export function getStartOfTodayVNInUTC(now: Date = new Date()): Date {
  const vnTime = new Date(now.getTime() + VN_OFFSET_MS);
  const startOfDayVN = Date.UTC(
    vnTime.getUTCFullYear(),
    vnTime.getUTCMonth(),
    vnTime.getUTCDate(),
    0,
    0,
    0,
    0
  );
  return new Date(startOfDayVN - VN_OFFSET_MS);
}

export function isNewDrinkByDays(newFromDate: Date, newDrinkDays: number, now: Date = new Date()): boolean {
  const diffMs = now.getTime() - newFromDate.getTime();
  return diffMs >= 0 && diffMs <= newDrinkDays * 24 * 60 * 60 * 1000;
}