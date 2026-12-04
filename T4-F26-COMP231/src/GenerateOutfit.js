import sampleItems from './api/sampleItems';
import { getStoredItems } from './api/items';
import { COLOURS } from './constants/colours';
import { areColoursCompatible } from './utils/colourCompatibility';
import { withoutRestedItems } from './api/rest';
import { normalizeFormality } from './constants/formalities';
import { formalityForOccasion } from './constants/occasions';

// Tracking of shown item IDs per category to cycle through wardrobe items
const shownIdsByCategory = {
    top: new Set(),
    bottom: new Set(),
    footwear: new Set(),
    accessory: new Set(),
};

export const resetOutfitCycle = () => {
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

const generateOutfit = (user = 1, requestedStyle = null, wardrobeOverride = null, currentOutfit = null, currentWeather = null, occasion = null) => {
    // 1. Pull from the user's actual wardrobe (fall back to sampleItems only if wardrobe is empty)
    const stored = wardrobeOverride || (typeof getStoredItems === 'function' ? getStoredItems() : null);
    // US62 - Items that are resting are left out of suggestions until their rest ends.
    const wardrobe = withoutRestedItems(Array.isArray(stored) && stored.length > 0 ? stored : sampleItems);

    const requiresWaterproof = /rain|drizzle|sleet|snow|blizzard|pellets/i.test(currentWeather || '');

    // US25 - With an occasion, only items of its formality are used. Without one, nothing is filtered.
    const occasionFormality = formalityForOccasion(occasion);

    const itemsByCategory = (catKey) => {
        const cat = catKey.toLowerCase();
        return wardrobe.filter((i) => (i.category || '').toLowerCase() === cat
            && (!requiresWaterproof || i.isWaterproof === true)
            && (!occasionFormality || normalizeFormality(i.formality) === occasionFormality));
    };

    const pickFromCandidates = (catKey, candidates) => {
        if (candidates.length === 0) {
            return null;
        }
        if (candidates.length === 1) {
            return candidates[0];
        }

        const cat = catKey.toLowerCase();
        if (!shownIdsByCategory[cat]) {
            shownIdsByCategory[cat] = new Set();
        }
        const shown = shownIdsByCategory[cat];

        // Items in this category that haven't been shown yet in this cycle
        let unshown = candidates.filter((i) => !shown.has(i.id));

        // If all items have been shown, reset the cycle and exclude the currently displayed item
        if (unshown.length === 0) {
            shown.clear();
            const currentId = currentOutfit ? currentOutfit[catKey]?.id : null;
            unshown = candidates.filter((i) => i.id !== currentId);
            if (unshown.length === 0) {
                unshown = candidates;
            }
        }

        const chosen = unshown[0];
        shown.add(chosen.id);
        return chosen;
    };

    const pickNextForCategory = (catKey, categoryItems, selectedItems = []) => {
        if (categoryItems.length === 0) {
            return null;
        }

        // US22 - Prefer colour-compatible items; fall back to available items instead of dropping the category
        const compatible = categoryItems.filter((item) => isCompatibleWithSelected(item, selectedItems));
        const candidates = compatible.length > 0 ? compatible : categoryItems;
        return pickFromCandidates(catKey, candidates);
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

    const top = pickNextForCategory('Top', viableTops.length > 0 ? viableTops : tops);
    const bottom = pickNextForCategory('Bottom', bottoms, [top]);
    const footwear = pickNextForCategory('Footwear', footwears, [top, bottom]);
    const accessory = pickNextForCategory('Accessory', accessories, [top, bottom, footwear]);

    const outfit = {
        Top: top,
        Bottom: bottom,
        Footwear: footwear,
        Accessory: accessory,
    };

    return outfit;
};

export default generateOutfit;