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

// validate the complete item and save it through the API
export async function saveItem({ userId, item }) {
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
  
  // Send all item attribure to the backend
  const response = await fetch(`${API_URL}/api/users/${userId}/items`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(item),
  });

  // Report the API failure instead of showing a false success message
  if (!response.ok) {
    return {
      success: false,
      message: `Unable to save item (HTTP ${response.status}).`,
    };
  }

  // Frontend validation only
  const savedItem = await response.json();

  console.log('Item saved:', savedItem);
  
  // Return the item saved by the database
  return {
    success: true,
    message: 'Item saved successfully.',
    data: await savedItem,
  };
}