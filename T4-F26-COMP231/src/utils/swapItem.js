// US28 - TSK2 - Retrieve all items within the same category
// US42 - TSK3 - A swapped item keeps the tag chosen on Home.

import sampleItems from '../api/sampleItems';
import { getStoredItems } from '../api/items';
import { COLOURS } from '../constants/colours';
import { areColoursCompatible } from './colourCompatibility';
import { withoutRestedItems } from '../api/rest';
import { normalizeFormality } from '../constants/formalities';
import { formalityForOccasion } from '../constants/occasions';
import { itemHasTag } from './existingTags';

// Check colour compatibility with the remaining outfit items
const isCompatibleWithSelected = (item, selectedItems) =>
    selectedItems.every((selectedItem) => {
        if (!selectedItem) return true;

        if (!COLOURS.includes(selectedItem.colour) || !COLOURS.includes(item.colour)) {
            return true;
        }

        return areColoursCompatible(selectedItem.colour, item.colour);
    });

export const getItemsByCategory = (
    category,
    wardrobeOverride = null,
    currentWeather = null,
    occasion = null,
    wardrobeTag = null) => {
        const stored = wardrobeOverride || (typeof getStoredItems === 'function' ? getStoredItems() : null);

        const wardrobe = withoutRestedItems(Array.isArray(stored) && stored.length > 0 ? stored : sampleItems);

        const requiresWaterproof = /rain|drizzle|sleet|snow|blizzard|pellets/i.test(currentWeather || '');

        const occasionFormality = formalityForOccasion(occasion);

        return wardrobe.filter((item) =>
            (item.category || '').toLowerCase() === category.toLowerCase()
            && (!requiresWaterproof || item.isWaterproof === true)
            && (!occasionFormality || normalizeFormality(item.formality) === occasionFormality)
            && (!wardrobeTag || itemHasTag(item, wardrobeTag)));
    };

// Select a replacement item from the same category
export const swapItem = (
    category,
    wardrobeItems,
    currentOutfit,
    currentWeather = null,
    occasion = null,
    wardrobeTag = null) => {
        const currentItem = currentOutfit?.[category];

        if (!currentItem) {
            return null;
        }

        const categoryItems = getItemsByCategory(
            category,
            wardrobeItems,
            currentWeather,
            occasion,
            wardrobeTag
        );

        // Retrieve the remaining outfit items
        const selectedItems = Object.entries(currentOutfit)
            .filter(([key, item]) => key !== category && item)
            .map(([key, item]) => item);

        // Prefer colour compatible items
        const compatibleItems = categoryItems.filter((item) => isCompatibleWithSelected(item, selectedItems));

        // Preserve the original colour compatibility fallback
        const candidates = compatibleItems.length > 0 ? compatibleItems : categoryItems;

        // Keep the current item if no alternative is available
        const availableItems = candidates.filter((item) => item.id !== currentItem.id);

        if (availableItems.length === 0) {
            return currentItem;
        }

        // Cycle through eligible items within the same category
        const currentIndex = candidates.findIndex((item) => item.id === currentItem.id);

        const nextIndex = (currentIndex + 1) % candidates.length;

        return candidates[nextIndex];
    }
