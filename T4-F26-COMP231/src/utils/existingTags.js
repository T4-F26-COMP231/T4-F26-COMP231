// US42 TSK02 – Grab all existing tags from wardrobe items.
// US42 TSK03 – Check whether an item has the tag chosen on Home.
import { withoutRestedItems } from '../api/rest';
import { formalityLabel } from '../constants/formalities';
import { STYLE_LABELS } from '../constants/styles';

const FORMALITY_GROUP = {
  key: 'formality',
  label: 'Formality',
  extract: (item) => formalityLabel(item.formality) || item.formality,
};

export const EXTRA_TAG_GROUPS = [
  { key: 'colour', label: 'Colour', extract: (item) => item.colour || item.color },
  { key: 'pattern', label: 'Pattern', extract: (item) => item.pattern },
  { key: 'fit', label: 'Fit', extract: (item) => item.fit },
  { key: 'style', label: 'Style', extract: (item) => STYLE_LABELS[item.style] || item.style },
  { key: 'waterproof', label: 'Waterproof', extract: (item) => (item.isWaterproof === true ? 'Waterproof' : null) },
];

const ALL_TAG_GROUPS = [FORMALITY_GROUP, ...EXTRA_TAG_GROUPS];

function appendUniqueTag(target, seen, raw) {
  if (typeof raw !== 'string') return;
  const trimmed = raw.trim();
  if (!trimmed) return;
  const key = trimmed.toLowerCase();
  if (seen.has(key)) return;
  seen.add(key);
  target.push(trimmed);
}

/**
 * Collects unique tags from active wardrobe items grouped by category
 * (`Colour`, `Pattern`, `Fit`, `Style`, `Waterproof`, and optionally `Formality`).
 *
 * @param {Array<object>} items - Wardrobe items.
 * @param {{ includeFormality?: boolean }} [options]
 * @returns {Array<{ key: string, label: string, tags: string[] }>}
 */
export function extractGroupedExistingTags(items, { includeFormality = false } = {}) {
  if (!Array.isArray(items) || items.length === 0) {
    return [];
  }

  const activeItems = withoutRestedItems(items);
  const groups = includeFormality ? ALL_TAG_GROUPS : EXTRA_TAG_GROUPS;

  return groups
    .map((group) => {
      const seen = new Set();
      const tags = [];
      for (const item of activeItems) {
        if (!item || typeof item !== 'object') continue;
        appendUniqueTag(tags, seen, group.extract(item));
      }
      return { key: group.key, label: group.label, tags };
    })
    .filter((group) => group.tags.length > 0);
}

/**
 * Collects all unique non-empty tags from active (non-resting) wardrobe items
 * across formality, colour, pattern, fit, style, and waterproof attributes.
 *
 * @param {Array<object>} items - Wardrobe items.
 * @returns {string[]} Unique tag labels in first-seen order.
 */
export function extractExistingTags(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return [];
  }

  const seen = new Set();
  const tags = [];
  for (const group of extractGroupedExistingTags(items, { includeFormality: true })) {
    for (const tag of group.tags) {
      appendUniqueTag(tags, seen, tag);
    }
  }
  return tags;
}

/**
 * US42 TSK03 – Whether an item has a wardrobe tag chosen on Home, such as { group: 'colour', tag: 'White' }.
 * The item is read the same way as for the chips, and capital letters do not matter.
 */
export function itemHasTag(item, wardrobeTag) {
  const group = EXTRA_TAG_GROUPS.find(({ key }) => key === wardrobeTag?.group);
  if (!group || !item || typeof wardrobeTag.tag !== 'string') {
    return false;
  }
  const value = group.extract(item);
  return typeof value === 'string' && value.trim().toLowerCase() === wardrobeTag.tag.trim().toLowerCase();
}
