// US25 – The occasions a user can dress for, and the formality each one uses.
// The occasion screen and the outfit generator use these names.

export const OCCASIONS = [
  { value: 'Work', formality: 'BusinessCasual' },
  { value: 'Casual', formality: 'Casual' },
  { value: 'Formal', formality: 'Formal' },
];

/**
 * The formality the occasion uses, written as the API stores it. The occasion can be in any letter case.
 * Returns null when the text is not one of the occasions.
 */
export function formalityForOccasion(occasion) {
  if (typeof occasion !== 'string') {
    return null;
  }
  const key = occasion.trim().toLowerCase();
  const match = OCCASIONS.find(({ value }) => value.toLowerCase() === key);
  return match ? match.formality : null;
}
