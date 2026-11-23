// US10 - Upload a photo to Blob Storage (TSK02)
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
    userId: item.userId || 1,
    name: item.name || `${item.fit} ${item.pattern} ${item.category}`,
    category: item.category,
    colour: item.colour,
    pattern: item.pattern,
    fit: item.fit,
    photoUrl: item.photoUrl || null,
  };

  console.log('Item validated:', savedItem);

  // Send item to ASP.NET Core API
  if (!API_URL) {
    return {
      success: true,
      message: 'Item saved successfully.',
      data: savedItem,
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
  // simulate a Blob Storage URL so the UI can proceed seamlessly.
  if (!API_URL) {
    const simulatedBlobUrl = `https://mycombostorage.blob.core.windows.net/clothing-items/simulated-${Date.now()}.jpg`;
    return {
      success: true,
      message: 'Photo uploaded successfully (local simulated mode).',
      photoUrl: simulatedBlobUrl,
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
