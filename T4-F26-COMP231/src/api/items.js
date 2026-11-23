// US12 - Assign Item Category (TSK03)
// US14 - Tag an Item Pattern
// US15 - Tag Item Fit (TSK02)
// US13 - Tag Item Colour (TSK02)
import { COLOURS } from '../constants/colours';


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

export const saveItem = async (item) => {
  // Validate category
  if (!item || typeof item.category !== 'string' || !VALID_CATEGORIES.includes(item.category)) {
    return {
      success: false,
      message: 'Please select a valid category.',
    };
  }

  // Validate colour
  if (typeof item.colour !== 'string' || !COLOURS.includes(item.colour)) {
    return {
      success: false,
      message: 'Please select a valid colour.',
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
    userId: item.userId,
    category: item.category,
    colour: item.colour,
    pattern: item.pattern,
    fit: item.fit,
  };

  console.log('Item validated:', savedItem);

  // Send item to ASP.NET Core API
  if (!API_URL) {
    return {
      success: false,
      message: 'API URL is not configured.',
    };
  }

  try {
    const response = await fetch(
      `${API_URL.replace(/\/+$/, '')}/api/wardrobe`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(savedItem),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        message:
          data.message 
          || data.title ||
          'Failed to save item.',
      };
    }

    return {
      success: true,
      message: 'Item saved successfully.',
      data,
    };
  } catch (error) {
    console.error('Wardrobe API error:', error);

    return {
      success: false,
      message: 'Unable to connect to the server.',
    };
  }
}