// US12 - Assign Item Category
// TSK03 - Validate the category in the API and store it

// Base URL of the ASP.NET Core Web API, e.g. set in a .env file:
//   EXPO_PUBLIC_API_URL=https://<your-app-service>.azurewebsites.net
const API_URL = process.env.EXPO_PUBLIC_API_URL;

export const VALID_CATEGORIES = [
  'Top',
  'Bottom',
  'Footwear',
  'Accessory',
];

export function saveItem(item) {
  // Validate category
  if (!item || typeof item.category !== 'string' || !VALID_CATEGORIES.includes(item.category)) {
    return {
      success: false,
      message: 'Please select a valid category.',
    };
  }

  // Frontend validation only
  const savedItem = {
    category: item.category,
  };

  console.log('Item validated:', savedItem);

  return {
    success: true,
    message: 'Item validated successfully.',
    data: savedItem,
  };
}