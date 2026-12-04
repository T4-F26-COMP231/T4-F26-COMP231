// US62 - Rest an overused item for two weeks (TSK01), and unhide it early (TSK04)
// A rested item is left out of outfit suggestions until its rest ends, then it comes back
// automatically. The rest-until dates are kept on this device, by item id.

export const REST_DAYS = 14;

const STORAGE_KEY = 'mycombo_rested_items';
const DAY_MS = 24 * 60 * 60 * 1000;

let memoryRests = null;

function readRests() {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      // fall back to memory
    }
  }
  if (!memoryRests) {
    memoryRests = {};
  }
  return memoryRests;
}

function writeRests(rests) {
  memoryRests = rests;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rests));
    } catch {
      // ignore
    }
  }
}

/** The date the item's rest ends, or null when it is not resting (or the rest is over). */
export function getRestUntil(itemOrId, now = new Date()) {
  const id = typeof itemOrId === 'object' && itemOrId !== null ? itemOrId.id : itemOrId;
  if (id === undefined || id === null) {
    return null;
  }
  const value = readRests()[String(id)];
  if (!value) {
    return null;
  }
  const restUntil = new Date(value);
  return restUntil > now ? restUntil : null;
}

export function isResting(itemOrId, now = new Date()) {
  return getRestUntil(itemOrId, now) !== null;
}

/** Rests the item for two weeks. */
export function restItem(itemOrId, now = new Date()) {
  const id = typeof itemOrId === 'object' && itemOrId !== null ? itemOrId.id : itemOrId;
  if (id === undefined || id === null) {
    return { success: false, message: 'Save the item before resting it.' };
  }
  const restUntil = new Date(now.getTime() + REST_DAYS * DAY_MS);
  writeRests({ ...readRests(), [String(id)]: restUntil.toISOString() });
  return { success: true, restUntil };
}

/** US62 TSK04 – Ends the item's rest early, so it is back in the wardrobe and suggestions. */
export function endRest(itemOrId) {
  const id = typeof itemOrId === 'object' && itemOrId !== null ? itemOrId.id : itemOrId;
  if (id === undefined || id === null) {
    return { success: false, message: 'This item is not resting.' };
  }
  const rests = { ...readRests() };
  delete rests[String(id)];
  writeRests(rests);
  return { success: true };
}

/** The items that are not resting, for outfit suggestions. */
export function withoutRestedItems(items, now = new Date()) {
  return (items || []).filter((item) => !isResting(item, now));
}

/** e.g. "Dec 16, 2026" */
export function formatRestUntil(date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
