// US07 – Styles a user can prefer. `value` is what the API stores; `label` is shown on the chip.
// Elegant is used by the one-off style choice (US26) and is not shown on the Account screen.

export const STYLES = {
  SMART_CASUAL: 'SmartCasual',
  CLASSIC: 'Classic',
  MINIMAL: 'Minimal',
  ELEGANT: 'Elegant',
};

export const STYLE_LABELS = {
  [STYLES.SMART_CASUAL]: 'Smart casual',
  [STYLES.CLASSIC]: 'Classic',
  [STYLES.MINIMAL]: 'Minimal',
  [STYLES.ELEGANT]: 'Elegant',
};

// Chips on the Account screen, in display order (Figure 4).
export const PREFERRED_STYLE_OPTIONS = [STYLES.SMART_CASUAL, STYLES.CLASSIC, STYLES.MINIMAL].map(
  (value) => ({ value, label: STYLE_LABELS[value] })
);
