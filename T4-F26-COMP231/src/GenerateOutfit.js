import sampleItems from './api/sampleItems';
import { getStoredItems } from './api/items';
import { COLOURS } from './constants/colours';
import { areColoursCompatible } from './utils/colourCompatibility';
import { withoutRestedItems } from './api/rest';
import { normalizeFormality } from './constants/formalities';
import { formalityForOccasion } from './constants/occasions';
import { itemHasTag } from './utils/existingTags';

// Tracking of shown outfits and item IDs in the session to avoid repeating combinations
const shownOutfitKeys = new Set();
const shownIdsByCategory = {
    top: new Set(),
    bottom: new Set(),
    footwear: new Set(),
    accessory: new Set(),
};

const OUTFIT_CATEGORIES = ['Top', 'Bottom', 'Footwear', 'Accessory'];

const getOutfitKey = (outfit) => {
    if (!outfit) return null;
    return OUTFIT_CATEGORIES.map((cat) => outfit[cat]?.id ?? 'none').join('|');
};

export const resetOutfitCycle = () => {
    shownOutfitKeys.clear();
    shownIdsByCategory.top.clear();
    shownIdsByCategory.bottom.clear();
    shownIdsByCategory.footwear.clear();
    shownIdsByCategory.accessory.clear();
};

const isCompatibleWithSelected = (item, selectedItems) =>
    selectedItems.every((selectedItem) => {
        if (!selectedItem) return true;
        // Do not exclude items whose colour is unset/not in the fixed list
        if (!COLOURS.includes(selectedItem.colour) || !COLOURS.includes(item.colour)) {
            return true;
        }
        return areColoursCompatible(selectedItem.colour, item.colour);
    });

const generateOutfit = (user = 1, requestedStyle = null, wardrobeOverride = null, currentOutfit = null, currentWeather = null, occasion = null, wardrobeTag = null) => {
    // 1. Pull from the user's actual wardrobe (fall back to sampleItems only if wardrobe is empty)
    const stored = wardrobeOverride || (typeof getStoredItems === 'function' ? getStoredItems() : null);
    // US62 - Items that are resting are left out of suggestions until their rest ends.
    const wardrobe = withoutRestedItems(Array.isArray(stored) && stored.length > 0 ? stored : sampleItems);

    const requiresWaterproof = /rain|drizzle|sleet|snow|blizzard|pellets/i.test(currentWeather || '');

    // US25 - With an occasion, only items of its formality are used. Without one, nothing is filtered.
    const occasionFormality = formalityForOccasion(occasion);

    // US42 - With a wardrobe tag from the Home filter, only items with that tag are used.
    const itemsByCategory = (catKey) => {
        const cat = catKey.toLowerCase();
        return wardrobe.filter((i) => (i.category || '').toLowerCase() === cat
            && (!requiresWaterproof || i.isWaterproof === true)
            && (!occasionFormality || normalizeFormality(i.formality) === occasionFormality)
            && (!wardrobeTag || itemHasTag(i, wardrobeTag)));
    };

    const orderCandidates = (catKey, candidates) => {
        if (candidates.length <= 1) {
            return candidates;
        }

        const cat = catKey.toLowerCase();
        const shown = shownIdsByCategory[cat] || new Set();
        const currentId = currentOutfit ? currentOutfit[catKey]?.id : null;

        const unshown = [];
        const previouslyShown = [];
        let currentItem = null;

        for (const item of candidates) {
            if (!shown.has(item.id)) {
                unshown.push(item);
            } else if (item.id === currentId) {
                currentItem = item;
            } else {
                previouslyShown.push(item);
            }
        }

        return currentItem ? [...unshown, ...previouslyShown, currentItem] : [...unshown, ...previouslyShown];
    };

    const candidatesForCategory = (catKey, categoryItems, selectedItems = []) => {
        if (categoryItems.length === 0) {
            return [null];
        }

        // US22 - Prefer colour-compatible items; fall back to available items instead of dropping the category
        const compatible = categoryItems.filter((item) => isCompatibleWithSelected(item, selectedItems));
        const pool = compatible.length > 0 ? compatible : categoryItems;
        return orderCandidates(catKey, pool);
    };

    const tops = itemsByCategory('Top');
    const bottoms = itemsByCategory('Bottom');
    const footwears = itemsByCategory('Footwear');
    const accessories = itemsByCategory('Accessory');

    // Prefer tops that leave compatible options in the other non-empty categories
    const viableTops = tops.filter((t) => {
        const hasBottom = bottoms.length === 0 || bottoms.some((b) => isCompatibleWithSelected(b, [t]));
        const hasFootwear = footwears.length === 0 || footwears.some((f) => isCompatibleWithSelected(f, [t]));
        return hasBottom && hasFootwear;
    });
    const nonViableTops = tops.filter((t) => !viableTops.includes(t));
    const orderedTops = [
        ...orderCandidates('Top', viableTops),
        ...orderCandidates('Top', nonViableTops),
    ];
    const topCandidates = orderedTops.length > 0 ? orderedTops : [null];

    const findUnseenOutfit = (excludedKeys) => {
        for (const top of topCandidates) {
            for (const bottom of candidatesForCategory('Bottom', bottoms, [top])) {
                for (const footwear of candidatesForCategory('Footwear', footwears, [top, bottom])) {
                    for (const accessory of candidatesForCategory('Accessory', accessories, [top, bottom, footwear])) {
                        const candidate = { Top: top, Bottom: bottom, Footwear: footwear, Accessory: accessory };
                        if (!excludedKeys.has(getOutfitKey(candidate))) {
                            return candidate;
                        }
                    }
                }
            }
        }
        return null;
    };

    const currentKey = getOutfitKey(currentOutfit);
    if (currentKey) {
        shownOutfitKeys.add(currentKey);
    }

    let outfit = findUnseenOutfit(shownOutfitKeys);

    // US27 TSK02 - Reset the session history only after every valid combination has been shown.
    if (!outfit) {
        resetOutfitCycle();
        if (currentKey) {
            outfit = findUnseenOutfit(new Set([currentKey]));
        }
        if (!outfit) {
            outfit = findUnseenOutfit(new Set());
        }
    }

    const chosenKey = getOutfitKey(outfit);
    if (chosenKey) {
        shownOutfitKeys.add(chosenKey);
    }

    for (const catKey of OUTFIT_CATEGORIES) {
        const item = outfit[catKey];
        if (!item) continue;
        const cat = catKey.toLowerCase();
        const pool = catKey === 'Top' ? tops : catKey === 'Bottom' ? bottoms : catKey === 'Footwear' ? footwears : accessories;
        shownIdsByCategory[cat].add(item.id);
        if (pool.length > 1 && pool.every((p) => shownIdsByCategory[cat].has(p.id))) {
            shownIdsByCategory[cat].clear();
            shownIdsByCategory[cat].add(item.id);
        }
    }

    return outfit;
};

export default generateOutfit;