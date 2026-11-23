import sampleItems from './api/sampleItems';
import { getStoredItems } from './api/items';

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

const generateOutfit = (user = 1, requestedStyle = null, wardrobeOverride = null, currentOutfit = null) => {
    // 1. Pull from the user's actual wardrobe
    const stored = wardrobeOverride || (typeof getStoredItems === 'function' ? getStoredItems() : null);
    const wardrobe = Array.isArray(stored) && stored.length > 0 ? stored : [];

    const pickNextForCategory = (catKey) => {
        const cat = catKey.toLowerCase();
        let items = wardrobe.filter((i) => (i.category || '').toLowerCase() === cat);

        if (items.length === 0) {
            items = sampleItems.filter((i) => (i.category || '').toLowerCase() === cat);
        }

        if (items.length === 0) {
            return null;
        }

        if (items.length === 1) {
            return items[0];
        }

        if (!shownIdsByCategory[cat]) {
            shownIdsByCategory[cat] = new Set();
        }
        const shown = shownIdsByCategory[cat];

        // Items in this category that haven't been shown yet in this cycle
        let unshown = items.filter((i) => !shown.has(i.id));

        // If all items have been shown, reset the cycle and exclude the currently displayed item
        if (unshown.length === 0) {
            shown.clear();
            const currentId = currentOutfit ? currentOutfit[catKey]?.id : null;
            unshown = items.filter((i) => i.id !== currentId);
            if (unshown.length === 0) {
                unshown = items;
            }
        }

        // Pick the next unshown item and mark it as shown
        const chosen = unshown[0];
        shown.add(chosen.id);
        return chosen;
    };

    const outfit = {
        Top: pickNextForCategory('Top'),
        Bottom: pickNextForCategory('Bottom'),
        Footwear: pickNextForCategory('Footwear'),
        Accessory: pickNextForCategory('Accessory'),
    };

    return outfit;
};

export default generateOutfit;