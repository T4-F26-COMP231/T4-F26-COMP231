import * as Location from  'expo-location';

//Call the backend
const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Get the device's current location
export async function getDeviceLocation() {
    try {
        //Request location permission
        const { status } = await Location.requestForegroundPermissionsAsync();

        //Return null if permission is denied
        if (status !== 'granted') {
            return null;
        }

        //Get GPS coordinates
        const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced
        });

        return {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude
        };
    } catch (error) {
        console.log('Unable to get device location: ', error);
        return null;
    }
}

//Get weather using coordinates or postal code
export async function getWeather({
    latitude,
    longitude, 
    postalCode
}) {
    if (!API_URL) {
        throw new Error('The weather API URL is not configured.');
    }

    const params = new URLSearchParams();

    //Device coordinates are preferred
    if (
        typeof latitude === 'number' &&
        typeof longitude === 'number' &&
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 && latitude <= 90 &&
        longitude >= -180 && longitude <= 180
    ) {
        params.set('latitude', String(latitude));
        params.set('longitude', String(longitude));
    } else if (postalCode?.trim()) {
        //Postal code is the fallback location method
        params.set('postalCode', postalCode.trim().toUpperCase());
    } else {
        throw new Error('A valid location or postal code is required.');
    }

    //Request weather from the backend
    const response = await fetch(`${API_URL}/api/weather?${params.toString()}`);
    
    if (!response.ok) {
        throw new Error(`Could not load weather (HTTP ${response.status}).`);
    }
    
    return response.json();
}