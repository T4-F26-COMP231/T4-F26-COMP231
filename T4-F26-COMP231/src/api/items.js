// US10 - Upload a photo to Blob Storage (TSK02)
// US12 - Assign Item Category (TSK03)
// US14 - Tag an Item Pattern
// US15 - Tag Item Fit (TSK02)
// US13 - Tag Item Colour (TSK02)
// US16 - Tag Item Formality (TSK02)
// US18 - Delete a clothing item (TSK02)
// US36 - Waterproof flag (TSK01)
import { COLOURS } from '../constants/colours';
import { normalizeFormality } from '../constants/formalities';

// Base URL of the ASP.NET Core Web API, e.g. set in a .env file:
//   EXPO_PUBLIC_API_URL=https://<your-app-service>.azurewebsites.net
const API_URL = process.env.EXPO_PUBLIC_API_URL;

const STORAGE_KEY = 'mycombo_wardrobe_items';

const INITIAL_ITEMS = [
  { id: 1, name: 'White oxford shirt', category: 'Top', colour: 'White', pattern: 'Solid', fit: 'Regular', formality: 'Business casual', isWaterproof: false },
  { id: 2, name: 'Grey crew-neck tee', category: 'Top', colour: 'Grey', pattern: 'Solid', fit: 'Regular', formality: 'Casual', isWaterproof: true },
  { id: 3, name: 'Navy chinos', category: 'Bottom', colour: 'Navy', pattern: 'Solid', fit: 'Regular', formality: 'Business casual', isWaterproof: true },
  { id: 4, name: 'Dark jeans', category: 'Bottom', colour: 'Black', pattern: 'Solid', fit: 'Regular', formality: 'Casual', isWaterproof: false },
  { id: 5, name: 'Brown loafers', category: 'Footwear', colour: 'Brown', pattern: 'Solid', fit: 'Regular', formality: 'Business casual', isWaterproof: false },
  { id: 6, name: 'White sneakers', category: 'Footwear', colour: 'White', pattern: 'Solid', fit: 'Regular', formality: 'Casual', isWaterproof: true },
  { id: 7, name: 'Brown leather belt', category: 'Accessory', colour: 'Brown', pattern: 'Solid', fit: 'Regular', formality: 'Casual', isWaterproof: false },
  { id: 8, name: 'Waterproof watch', category: 'Accessory', colour: 'Silver', pattern: 'Solid', fit: 'Regular', formality: 'Casual', isWaterproof: true },
];

let memoryItems = null;

export function getStoredItems() {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_ITEMS));
      return [...INITIAL_ITEMS];
    } catch {
      // fallback to memory
    }
  }
  if (!memoryItems) {
    memoryItems = [...INITIAL_ITEMS];
  }
  return memoryItems;
}

export function setStoredItems(items) {
  memoryItems = items;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (err) {
      console.warn('Could not persist wardrobe items to localStorage:', err);
    }
  }
}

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

  // Validate formality
  const formality = normalizeFormality(item.formality);
  if (!formality) {
    return {
      success: false,
      message: 'Please select a valid formality.',
    };
  }

  // US17 – an item that already has an id is being edited: update it instead of adding a new one.
  const isEdit = item.id !== undefined && item.id !== null;

  // Frontend validation only
  const savedItem = {
    id: item.id || Date.now(),
    userId: item.userId || 1,
    name: item.name || `${item.fit} ${item.pattern} ${item.category}`,
    category: item.category,
    colour: item.colour,
    pattern: item.pattern,
    fit: item.fit,
    formality,
    isWaterproof: Boolean(item.isWaterproof),
    photoUrl: item.photoUrl || null,
  };

  console.log('Item validated:', savedItem);

  // Send item to ASP.NET Core API
  if (!API_URL) {
    const current = getStoredItems();
    const idx = current.findIndex((i) => String(i.id) === String(savedItem.id));
    let updated;
    if (idx >= 0) {
      updated = current.map((i) => (String(i.id) === String(savedItem.id) ? { ...i, ...savedItem } : i));
    } else {
      updated = [savedItem, ...current];
    }
    setStoredItems(updated);

    return {
      success: true,
      message: isEdit ? 'Item updated successfully.' : 'Item saved successfully.',
      data: savedItem,
    };
  }

  try {
    const baseUrl = `${API_URL.replace(/\/+$/, '')}/api/wardrobe`;
    const response = await fetch(
      // US17 – PUT /api/wardrobe/{id} saves the edited tags on the same item.
      isEdit ? `${baseUrl}/${encodeURIComponent(savedItem.id)}` : baseUrl,
      {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(savedItem),
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        success: false,
        message:
          data.message
          || data.title ||
          (response.status === 404 ? 'This item no longer exists.' : 'Failed to save item.'),
      };
    }

    return {
      success: true,
      message: isEdit ? 'Item updated successfully.' : 'Item saved successfully.',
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
 * Uploads a photo to Blob Storage via the ASP.NET Core API (US10 - TSK02).
 * Supports base64 data URIs, web blobs, and mobile file URIs.
 */
export const uploadPhoto = async (photoUri) => {
  if (!photoUri) {
    return {
      success: false,
      message: 'No photo provided for upload.',
    };
  }

  // If no backend API URL is configured (e.g. local offline dev or UI tests),
  // preserve the photo data as a Data URI so the image displays and persists in storage.
  if (!API_URL) {
    let resolvedPhotoUrl = photoUri;
    if (typeof photoUri === 'string' && !photoUri.startsWith('data:') && typeof fetch !== 'undefined') {
      try {
        const resp = await fetch(photoUri);
        const blob = await resp.blob();
        resolvedPhotoUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } catch (err) {
        console.warn('Could not convert photo to Data URI:', err);
        resolvedPhotoUrl = photoUri;
      }
    }

    if (typeof resolvedPhotoUrl === 'string' && resolvedPhotoUrl.startsWith('data:image/') && resolvedPhotoUrl.length > 350000) {
      resolvedPhotoUrl = await compressDataUri(resolvedPhotoUrl);
    }

    return {
      success: true,
      message: 'Photo uploaded successfully!',
      photoUrl: resolvedPhotoUrl,
    };
  }

  try {
    const baseUrl = API_URL.replace(/\/+$/, '');

    // If it's a base64 data URI (e.g. data:image/jpeg;base64,...)
    if (typeof photoUri === 'string' && photoUri.startsWith('data:')) {
      const response = await fetch(`${baseUrl}/api/wardrobe/photo/base64`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base64Data: photoUri,
          fileName: 'clothing-item.jpg',
          contentType: 'image/jpeg',
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        return {
          success: false,
          message: data.message || data.title || 'Failed to upload photo.',
        };
      }
      return {
        success: true,
        message: data.message || 'Photo uploaded successfully.',
        photoUrl: data.photoUrl,
      };
    }

    // Use multipart/form-data for blob: or file:// URIs
    const formData = new FormData();
    if (typeof window !== 'undefined' && typeof photoUri === 'string' && (photoUri.startsWith('blob:') || photoUri.startsWith('http'))) {
      const blobResponse = await fetch(photoUri);
      const blob = await blobResponse.blob();
      formData.append('file', blob, 'clothing-item.jpg');
    } else {
      formData.append('file', {
        uri: photoUri,
        name: 'clothing-item.jpg',
        type: 'image/jpeg',
      });
    }

    const response = await fetch(`${baseUrl}/api/wardrobe/photo`, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      return {
        success: false,
        message: data.message || data.title || 'Failed to upload photo.',
      };
    }

    return {
      success: true,
      message: data.message || 'Photo uploaded successfully.',
      photoUrl: data.photoUrl,
    };
  } catch (error) {
    console.error('Photo upload API error:', error);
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
    const current = getStoredItems();
    const updated = current.filter((i) => String(i.id) !== String(itemId));
    setStoredItems(updated);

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
      data: getStoredItems(),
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

function compressDataUri(dataUri, maxDim = 600, quality = 0.7) {
  if (typeof document === 'undefined' || typeof window === 'undefined' || !window.Image) {
    return Promise.resolve(dataUri);
  }
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(dataUri);
      }
    };
    img.onerror = () => resolve(dataUri);
    img.src = dataUri;
  });
}
