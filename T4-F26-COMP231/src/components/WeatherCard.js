import React, {
  useEffect,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { getWeather } from '../api/weather';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function WeatherCard({
  initialPostalCode = '',
  userId,
  onTemperatureChange,
  onTemperatureCChange,
}) {
  const [weather, setWeather] = useState(null);
  const [postalCode, setPostalCode] = useState(initialPostalCode);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [usingPostalCode, setUsingPostalCode] = useState(false);

  const storageKey = `weatherPostalCode_${userId}`;

  async function loadWeather(postalCodeOverride = null) {
    setLoading(true);
    setError('');

    try {
      // Use the postal-code fallback if location is denied or unavailable.
      if (postalCodeOverride !== null) {
        const postalCodeValue = postalCodeOverride
            .trim()
            .toUpperCase()
            .replace(/\s/g, '');

            //Check if postal code is empty
            if (!postalCodeValue) {
                throw new Error('Please enter a postal code.');
            }

            //Validate Canadian postal code format
            const postalCodePattern = /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z]\d[ABCEGHJ-NPRSTV-Z]\d$/;

            if (!postalCodePattern .test(postalCodeValue)) {
                throw new Error('Please enter a valid Canadian postal code.');
            }

            //Get weather using postal code
            const result = await getWeather({
                postalCode: postalCodeValue,
            });

            // Save the postal code
            try {
              if (userId != null) {
                await AsyncStorage.setItem(storageKey, postalCodeValue);
              }
            } catch (storageError) {
              console.log('Unable to save postal code: ', storageError);
            }

            setPostalCode(postalCodeValue);
            setUsingPostalCode(true);
            setWeather(result);
            onTemperatureChange?.(result.condition);
            // US35-TSK2 - Pass the numerical temperature for the warm-layer rule
            onTemperatureCChange?.(result.temperatureC);
            return;
      }

      //Request device location permission
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status === 'granted') {
        try {
            //Get device GPS coordinates
            const position = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            });

            //Get weather using GPS coordinates
            const result = await getWeather({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
            });

            setUsingPostalCode(false);
            setWeather(result);
            onTemperatureChange?.(result.condition);
            // US35-TSK2 - Pass the numerical temperature for the warm-layer rule
            onTemperatureCChange?.(result.temperatureC);
            return;

        } catch (gpsError) {
            //Continue to postal code fallback
            console.log('GPS weather unavailable: ', gpsError);
        }
      }

      
      // Retrieve the previously saved postal code
      const savedPostalCode = userId != null ? await AsyncStorage.getItem(storageKey) : null;

      // Use the saved postal code if GPS is unavailable
      if (savedPostalCode) {
        setPostalCode(savedPostalCode);

        const result = await getWeather({
          postalCode: savedPostalCode,
        });
        setUsingPostalCode(true);
        setWeather(result);
        return;
      }

      //GPS unavailable and no saved postal code
      throw new Error('Location unavailable. Enter a postal code.');


    } catch (loadError) {
      setWeather(null);
      onTemperatureChange?.(null);
      onTemperatureCChange?.(null);
      setError(
        loadError.message || 'Unable to load weather.'
      );
    } finally {
      setLoading(false);
    }
  }

  // Load weather when the card appears.
  useEffect(() => {
    setWeather(null);
    setPostalCode(initialPostalCode);
    setUsingPostalCode(false);
    loadWeather();
  }, [userId]);

  if (loading) {
    return (
      <View
        testID="weather-card"
        style={styles.card}
      >
        <ActivityIndicator
          accessibilityLabel="Loading weather"
        />
      </View>
    );
  }

  return (
    <View
      testID="weather-card"
      style={styles.card}
    >
      {weather ? (
        <>
          <View style={styles.cardHeader}>
            <View style={styles.locationBlock}>
              <Text
                testID="weather-location"
                style={styles.location}
                numberOfLines={1}
              >
                {weather.location}
              </Text>
              <Text
                testID="weather-temperature"
                style={styles.temperature}
              >
                {Math.round(weather.temperatureC)}°
              </Text>
            </View>

            <View style={styles.weatherRight}>
              <Image
                accessibilityLabel={`${weather.condition} weather icon`}
                source={{ uri: weather.iconUrl }}
                style={styles.weatherIcon}
              />
              <Text
                testID="weather-condition"
                style={styles.condition}
                numberOfLines={1}
              >
                {weather.condition}
              </Text>
              <Text style={styles.highLow}>
                H: {Math.round(weather.highC)}°  L: {Math.round(weather.lowC)}°
              </Text>
              <Text style={styles.feelsLike}>
                Feels like {Math.round(weather.feelsLikeC)}°
              </Text>
            </View>
          </View>

          <View style={styles.detailsRow}>
            <View style={styles.detailCell}>
              <Text style={styles.detailLabel}>HUMIDITY</Text>
              <Text style={styles.detailValue}>
                {weather.humidity}%
              </Text>
            </View>
            <View style={styles.detailDivider} />
            <View style={styles.detailCell}>
              <Text style={styles.detailLabel}>WIND</Text>
              <Text style={styles.detailValue}>
                {weather.windSpeedKph} km/h
              </Text>
            </View>
          </View>

          <View testID="hourly-forecast" style={styles.hourlyRow}>
            {(weather.hourlyForecast ?? []).map((hour, index) => (
              <View
                key={`${hour.time}-${index}`}
                style={styles.hourCell}
              >
                <Text style={styles.hourTime}>{hour.time}</Text>
                <Image
                  accessibilityLabel={`${Math.round(hour.temperatureC)} degrees`}
                  source={{ uri: hour.iconUrl }}
                  style={styles.hourIcon}
                />
                <Text style={styles.hourTemperature}>
                  {Math.round(hour.temperatureC)}°
                </Text>
              </View>
            ))}
          </View>

          {usingPostalCode && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Change postal code"
                style={styles.changePostalCodeButton}
                onPress={() => {
                  setWeather(null);
                  setError('');
                }}
              >
                <Text style={styles.changePostalCodeText}>
                  Change postal code
                </Text>
              </Pressable>
            )}
        </>
      ) : (
        <>
          <Text style={styles.title}>Weather</Text>
          <Text style={styles.message}>
            {error}
          </Text>

          <TextInput
            accessibilityLabel="Postal code"
            placeholder="Postal code"
            value={postalCode}
            onChangeText={setPostalCode}
            autoCapitalize="characters"
            autoCorrect={false}
            keyboardType="default"
            style={styles.input}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Load weather by postal code"
            style={styles.button}
            onPress={() => loadWeather(postalCode)}
          >
            <Text style={styles.buttonText}>
              Use postal code
            </Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '90%',
    alignSelf: 'center',
    marginVertical: 10,
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#363636',
    borderWidth: 1,
    borderColor: '#4A4A4A',
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 5,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cardHeader: {
    minHeight: 92,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  locationBlock: {
    flex: 1,
    paddingRight: 12,
  },
  location: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  temperature: {
    marginTop: 2,
    color: '#FFFFFF',
    fontSize: 58,
    lineHeight: 62,
    fontWeight: '300',
  },
  weatherIcon: {
    width: 64,
    height: 64,
    alignSelf: 'flex-end',
  },
  weatherRight: {
    alignItems: 'flex-end',
    maxWidth: '46%',
  },
  condition: {
    textTransform: 'capitalize',
    marginTop: 2,
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'right',
  },
  highLow: {
    fontSize: 13,
    color: '#D6D6D6',
    marginTop: 3,
  },
  feelsLike: {
    fontSize: 12,
    color: '#D6D6D6',
    marginTop: 2,
  },
  detailsRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.28)',
  },
  detailCell: {
    flex: 1,
  },
  detailDivider: {
    width: 1,
    height: 34,
    marginHorizontal: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  detailLabel: {
    color: '#C9C9C9',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  detailValue: {
    marginTop: 3,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  hourlyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.28)',
  },
  hourCell: {
    alignItems: 'center',
  },
  hourTime: {
    color: '#C9C9C9',
    fontSize: 11,
  },
  hourIcon: {
    width: 34,
    height: 34,
  },
  hourTemperature: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  message: {
    marginVertical: 8,
    color: '#A00000',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#BBBBBB',
    borderWidth: 1,
    borderRadius: 6,
    padding: 10,
  },
  button: {
    marginTop: 10,
    padding: 10,
    borderRadius: 6,
    backgroundColor: '#363636',
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  changePostalCodeButton: {
  marginTop: 12,
  paddingVertical: 8,
  alignItems: 'center',
},
changePostalCodeText: {
  color: '#D6D6D6',
  fontSize: 12,
  fontWeight: '600',
  textDecorationLine: 'underline',
},
});