// US12 - Assign Item Category (TSK03)
// US14 - Tag an Item Pattern
// US13 - Tag Item Fit (TSK02)


// Base URL of the ASP.NET Core Web API, e.g. set in a .env file:
//   EXPO_PUBLIC_API_URL=https://<your-app-service>.azurewebsites.net
const API_URL = process.env.EXPO_PUBLIC_API_URL;

export const VALID_CATEGORIES = [
  'Top',
  'Bottom',
  'Footwear',
  'Accessory',
];

export const VALID_PATTERNS = [
  'Solid',
  'Stripes',
  'Plaid',
  'Floral',
  'Polka Dots',
  'Checkered',
  'Chevron',
  'Animal Print',
];

export const VALID_FITS = [
  'Slim',
  'Regular',
  'Loose',
];

export function saveItem(item) {
  // Validate category
  if (!item || typeof item.category !== 'string' || !VALID_CATEGORIES.includes(item.category)) {
    return {
      success: false,
      message: 'Please select a valid category.',
    };
  }

  // validate pattern
  if (!item || typeof item.pattern !== 'string' || !VALID_PATTERNS.includes(item.pattern)) {
    return {
      success: false,
      message: 'Please select a valid pattern.'
    };
  }

  // Validate fit
  if (!item || typeof item.fit !== 'string' || !VALID_FITS.includes(item.fit)) {
    return {
      success: false,
      message: 'Please select a valid fit.',
    };
  }

  // Frontend validation only
  const savedItem = {
    category: item.category,
    pattern: item.pattern,
    fit: item.fit,
  };

  console.log('Item validated:', savedItem);

  return {
    success: true,
    message: 'Item validated successfully.',
    data: savedItem,
  };
}