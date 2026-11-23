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

export const saveItem = async (item) => {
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
};

/**
 * US18 TSK02 - Delete a clothing item and its photo through the API.
 * @param {number|string} itemId - The ID of the item to delete.
 * @param {number} [userId] - Optional user ID.
 * @returns {Promise<{ success: boolean, message?: string }>}
 */
export const deleteItem = async (itemId, userId) => {
  if (!itemId) {
    return {
      success: false,
      message: 'Item ID is required for deletion.',
    };
  }

  if (!API_URL) {
    return {
      success: true,
      message: 'Item deleted (sample mode).',
    };
  }

  try {
    const url = userId
      ? `${API_URL.replace(/\/+$/, '')}/api/users/${userId}/wardrobe/${itemId}`
      : `${API_URL.replace(/\/+$/, '')}/api/wardrobe/${itemId}`;

    const response = await fetch(url, {
      method: 'DELETE',
    });

    if (!response.ok) {
      let errorMessage = 'Failed to delete item.';
      try {
        const errorData = await response.json();
        if (errorData?.message) {
          errorMessage = errorData.message;
        }
      } catch {
        // Response body might not be JSON
      }
      return {
        success: false,
        message: errorMessage,
      };
    }

    return {
      success: true,
      message: 'Item and its photo deleted successfully.',
    };
  } catch (error) {
    console.error('Wardrobe delete API error:', error);
    return {
      success: false,
      message: 'Unable to connect to the server.',
    };
  }
};

/**
 * Fetch all wardrobe items for a user.
 * @param {number} [userId] - Optional user ID.
 * @returns {Promise<{ success: boolean, data?: Array, message?: string }>}
 */
export const fetchWardrobeItems = async (userId) => {
  if (!API_URL) {
    return {
      success: true,
      data: null,
    };
  }

  try {
    const query = userId ? `?userId=${userId}` : '';
    const response = await fetch(`${API_URL.replace(/\/+$/, '')}/api/wardrobe${query}`);

    if (!response.ok) {
      return {
        success: false,
        message: 'Failed to fetch wardrobe items.',
      };
    }

    const data = await response.json();
    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error('Wardrobe fetch API error:', error);
    return {
      success: false,
      message: 'Unable to connect to the server.',
    };
  }
};
