// US16 – The formality an item can be tagged with (TSK01).
// `value` is what the API stores, `label` is what the app shows.

export const FORMALITIES = [
  { value: 'Casual', label: 'Casual' },
  { value: 'BusinessCasual', label: 'Business casual' },
  { value: 'Formal', label: 'Formal' },
];

// Selected when the add-item form opens.
export const DEFAULT_FORMALITY = 'BusinessCasual';

/**
 * The formality value for text written as a value or a label, in any letter case: "BusinessCasual", "Business casual" and "business casual" all give "BusinessCasual".
 * Returns null when the text is not a formality.
 */
export function normalizeFormality(raw) {
  if (typeof raw !== 'string') {
    return null;
  }
  const key = raw.replace(/\s+/g, '').toLowerCase();
  const match = FORMALITIES.find(({ value }) => value.toLowerCase() === key);
  return match ? match.value : null;
}

/** "Business casual" for "BusinessCasual". An empty string when it is not a formality. */
export function formalityLabel(value) {
  const match = FORMALITIES.find((f) => f.value === normalizeFormality(value));
  return match ? match.label : '';
}
