// US17 TSK02 – Refresh today's outfit on Home with the items as they are now in the wardrobe.

import { COLOURS } from '../constants/colours';
import { withoutRestedItems } from '../api/rest';
import { areColoursCompatible } from './colourCompatibility';
import { getItemsByCategory } from './swapItem';

const OUTFIT_CATEGORIES = ['Top', 'Bottom', 'Footwear', 'Accessory'];

// The tags the edit form changes.
const TAG_FIELDS = ['category', 'colour', 'pattern', 'fit', 'formality', 'isWaterproof'];

const isEdited = (before, now) => TAG_FIELDS.some((field) => before[field] !== now[field]);

// Colours outside the fixed list never clash, the same as in the outfit generator.
const coloursClash = (colour1, colour2) =>
  COLOURS.includes(colour1) && COLOURS.includes(colour2) && !areColoursCompatible(colour1, colour2);

/**
 * US17 TSK02 – Today's outfit with each item as it is now in the wardrobe, so edited tags show on Home.
 * Returns null when Home should make a new outfit instead.
 * That is when there is no outfit, when an item was removed or is resting, or when an edited item no longer fits.
 * An edited item no longer fits when it is in another category, no longer matches today's weather, occasion or wardrobe tag, or has a new colour that clashes with another item.
 */
export function refreshOutfit(outfit, wardrobeItems, currentWeather = null, occasion = null, wardrobeTag = null) {
  if (!outfit || !OUTFIT_CATEGORIES.some((category) => outfit[category])) {
    return null;
  }

  const activeItems = withoutRestedItems(wardrobeItems);
  const refreshed = {};
  for (const category of OUTFIT_CATEGORIES) {
    const kept = outfit[category];
    const current = kept ? activeItems.find((item) => item.id === kept.id) : null;
    if (kept && !current) {
      return null;
    }
    refreshed[category] = current;
  }

  // Only edited items are checked, so an outfit that already had a colour clash is not replaced every time Home opens.
  for (const category of OUTFIT_CATEGORIES) {
    const kept = outfit[category];
    const current = refreshed[category];
    if (!kept || !isEdited(kept, current)) {
      continue;
    }

    const stillFits = getItemsByCategory(category, wardrobeItems, currentWeather, occasion, wardrobeTag)
      .some((item) => item.id === current.id);
    const clashes = current.colour !== kept.colour
      && OUTFIT_CATEGORIES.some((other) => other !== category
        && refreshed[other]
        && coloursClash(current.colour, refreshed[other].colour));

    if (!stillFits || clashes) {
      return null;
    }
  }

  return refreshed;
}
