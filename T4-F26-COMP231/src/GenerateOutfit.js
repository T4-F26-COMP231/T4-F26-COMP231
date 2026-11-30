import sampleItems from './api/sampleItems';
import { getStoredItems } from './api/items';
import { areColoursCompatible, isOutfitColourCompatible } from './utils/colourCompatibility';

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

    const pickNextForCategory = (catKey, selectedItems = []) => {
        const cat = catKey.toLowerCase();
        let items = wardrobe.filter((i) => (i.category || '').toLowerCase() === cat);

        if (items.length === 0) {
            items = sampleItems.filter((i) => (i.category || '').toLowerCase() === cat);
        }

        // US22 - Filter items based on colour compatibility
        items = items.filter((item) =>
            selectedItems.every((selectedItem) => 
                selectedItem === null || areColoursCompatible(selectedItem.colour, item.colour)));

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

    const top = pickNextForCategory('Top');
    const bottom = pickNextForCategory('Bottom', [top]);
    const footwear = pickNextForCategory('Footwear', [top, bottom]);
    const accessory = pickNextForCategory('Accessory', [top, bottom, footwear]);

    const outfit = {
        Top: top,
        Bottom: bottom,
        Footwear: footwear,
        Accessory: accessory,
    };

    // US22 - Temporary colour compatibility verification
    console.log("Generated outfit colours:", {
        Top: outfit.Top?.colour,
        Bottom: outfit.Bottom?.colour,
        Footwear: outfit.Footwear?.colour,
        Accessory: outfit.Accessory?.colour
    });

    console.log(
        "Colour compatible:",
        isOutfitColourCompatible(outfit)
    );

    console.log(
        "Complete outfit:",
        Object.values(outfit).every(item => item != null)
    );

    return outfit;
};

export default generateOutfit;