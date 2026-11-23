//US10 - Capture a photo with a device camera (TSK01) & Upload a photo (TSK02)
//US12 - Assign Item Category (TSK01, TSK02)
//US15 - Tag Item Fit (TSK01)
//US14 - Tag an Item Pattern (TSK01)
import { saveItem, uploadPhoto } from '../api/items';
import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Alert,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  Pressable,
  StyleSheet,
  Image,
  Platform,
  ActivityIndicator,
  Animated
} from 'react-native';
import { CameraView, Camera } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import Logo from '../../assets/MyComboLogo.png';
import { COLOURS, DEFAULT_COLOUR } from '../constants/colours';

// TODO: use the signed-in user once Microsoft Entra External ID sign-in is configured.
// User 1 is Alex Morgan in the API's sample data.
const CURRENT_USER_ID = 1;

const CATEGORIES = [
  'Top',
  'Bottom',
  'Footwear',
  'Accessory',
];

const PATTERNS = [
  'Solid',
  'Stripes',
  'Plaid',
  'Floral',
  'Polka Dots',
  'Checkered',
  'Chevron',
  'Animal Print',
];

const FITS = [
  'Slim',
  'Regular',
  'Loose',
];

function StaticField({ label, value, hint }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <View style={styles.select}>
        <Text style={styles.selectText}>{value}</Text>
        <Text style={styles.arrow}>▾</Text>
      </View>

      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export default function ItemDetails({ initialPhotoUri = null }) {
  const [photoUri, setPhotoUri] = useState(initialPhotoUri);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [facing, setFacing] = useState('back');
  const [isUploading, setIsUploading] = useState(false);
  const [photoBlobUrl, setPhotoBlobUrl] = useState(null);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [topError, setTopError] = useState(null);
  const cameraRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const topErrorTimeoutRef = useRef(null);
  const topErrorOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
      if (topErrorTimeoutRef.current) {
        clearTimeout(topErrorTimeoutRef.current);
      }
    };
  }, []);

  const showToast = (type, message, autoHideMs = 4000) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setUploadStatus({ type, message });
    toastOpacity.setValue(0);
    Animated.timing(toastOpacity, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    if (autoHideMs > 0) {
      toastTimeoutRef.current = setTimeout(() => {
        Animated.timing(toastOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }).start(() => {
          setUploadStatus(null);
        });
      }, autoHideMs);
    }
  };

  const hideToast = () => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    Animated.timing(toastOpacity, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setUploadStatus(null);
    });
  };

  const showTopError = (message, autoHideMs = 4000) => {
    if (topErrorTimeoutRef.current) {
      clearTimeout(topErrorTimeoutRef.current);
    }
    setTopError(message);
    topErrorOpacity.setValue(0);
    Animated.timing(topErrorOpacity, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    if (autoHideMs > 0) {
      topErrorTimeoutRef.current = setTimeout(() => {
        Animated.timing(topErrorOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }).start(() => {
          setTopError(null);
        });
      }, autoHideMs);
    }
  };

  const hideTopError = () => {
    if (topErrorTimeoutRef.current) {
      clearTimeout(topErrorTimeoutRef.current);
    }
    Animated.timing(topErrorOpacity, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setTopError(null);
    });
  };

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const styleId = 'camera-full-view-style';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
          [data-testid="camera-preview-frame"] video,
          div[data-testid="camera-preview-frame"] video,
          video {
            object-fit: contain !important;
          }
        `;
        document.head.appendChild(style);
      }
    }
  }, []);

  const [category, setCategory] = useState('Top');
  const [showCategories, setShowCategories] = useState(false);
  const [colour, setColour] = useState(DEFAULT_COLOUR);
  const [showColours, setShowColours] = useState(false);
  const [pattern, setPattern] = useState('Solid');
  const [showPatterns, setShowPatterns] = useState(false);
  const [fit, setFit] = useState('Regular');
  const [showFits, setShowFits] = useState(false);

  const handleOpenCameraButton = async () => {
    try {
      if (Platform.OS !== 'web') {
        const permission = await Camera.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            'Camera permission required',
            'Please allow camera access to take a photo of your clothing item.'
          );
          return;
        }
      }
      setShowCameraModal(true);
    } catch (error) {
      console.error('Error requesting camera permission:', error);
      setShowCameraModal(true);
    }
  };

  const handleCapturePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
        });
        if (photo && photo.uri) {
          setPhotoUri(photo.uri);
          setPhotoBlobUrl(null);
          hideToast();
          hideTopError();
          setShowCameraModal(false);
        }
      } catch (error) {
        console.error('Failed to capture picture:', error);
        Alert.alert('Capture failed', 'Could not take photo. Please try again.');
      }
    }
  };

  const handleFlipCamera = () => {
    setFacing((prev) => (prev === 'back' ? 'front' : 'back'));
  };

  const handleUploadPhoto = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert(
          'Photo library permission required',
          'Please allow photo library access to upload a photo of your clothing item.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const uri = result.assets[0].uri;
        setPhotoUri(uri);
        setPhotoBlobUrl(null);
        hideToast();
        hideTopError();
      }
    } catch (error) {
      console.error('Failed to upload photo:', error);
      Alert.alert('Upload failed', 'Could not select photo. Please try again.');
    }
  };

  const resetForm = () => {
    setPhotoUri(null);
    setPhotoBlobUrl(null);
    setCategory('Top');
    setPattern('Solid');
    setFit('Regular');
  };

  const handleCancel = () => {
    resetForm();
    hideToast();
    hideTopError();
  };

  const handleSave = async () => {
    if (!photoUri) {
      showTopError('Please upload or take a photo first.');
      return;
    }
    hideTopError();

    const itemToSave = {
      category: category,
      pattern: pattern,
      fit: fit,
      photoUrl: photoBlobUrl || null,
    };

    let finalPhotoUrl = photoBlobUrl;

    // Upload photo to Blob Storage when saving if a photo was selected/captured
    if (photoUri && !finalPhotoUrl) {
      setIsUploading(true);
      showToast('loading', 'Uploading photo to Blob Storage...', 0);
      try {
        const uploadRes = await uploadPhoto(photoUri);
        if (uploadRes.success) {
          finalPhotoUrl = uploadRes.photoUrl;
          itemToSave.photoUrl = finalPhotoUrl;
          showToast('success', 'Photo uploaded successfully!', 4000);
          resetForm();
        } else {
          showToast('error', uploadRes.message || 'Upload failed', 4000);
          Alert.alert('Upload failed', uploadRes.message || 'Could not upload photo.');
          setIsUploading(false);
          return;
        }
      } catch (err) {
        console.error('Upload photo error:', err);
        showToast('error', 'Upload failed', 4000);
        Alert.alert('Upload error', 'Unable to connect to the server for photo upload.');
        setIsUploading(false);
        return;
      } finally {
        setIsUploading(false);
      }
    } else {
      resetForm();
    }

    const result = await saveItem(itemToSave);

    if (!result.success) {
        Alert.alert('Validation error', result.message);
        return;
    }

    Alert.alert('Success', result.message);

    // US13 (TSK02): the colour is stored with the item. Showing it on the item is waiting for the items system (wardrobe list and item details screens), which is not built yet.

    console.log('Category submitted:', result.data);
  };

  return (
    <View style={styles.container}>
      {/* Top Error Message Popup */}
      {topError ? (
        <Animated.View
          style={[styles.topToastContainer, { opacity: topErrorOpacity }]}
          testID="photo-upload-error"
          pointerEvents="none"
        >
          <View style={styles.topToast}>
            <Text style={styles.toastIcon}>⚠</Text>
            <Text style={styles.toastText}>{topError}</Text>
          </View>
        </Animated.View>
      ) : null}

      <View style={styles.header}>
        <Image source={Logo} style={styles.logoImg} />
        <Text style={styles.username}>Alex Morgan</Text>
      </View>

      
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Classify your item</Text>

        
        {photoUri ? (
          <View style={styles.photoContainer}>
            <Image
              source={{ uri: photoUri }}
              style={styles.photoImage}
              resizeMode="contain"
              accessibilityLabel="Captured clothing item photo"
              testID="captured-photo"
            />
          </View>
        ) : (
          <View style={styles.photoPlaceholder}>
            <Text style={styles.photoText}>
              No photo selected
            </Text>
          </View>
        )}

        <View style={styles.photoButtonsRow}>
          <TouchableOpacity
            style={styles.photoActionButton}
            onPress={handleOpenCameraButton}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Take photo"
            testID="take-photo-button"
          >
            <Text style={styles.photoActionButtonText}>Take photo</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.photoActionButton, styles.uploadActionButton]}
            onPress={handleUploadPhoto}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Upload photo"
            testID="upload-photo-button"
          >
            <Text style={[styles.photoActionButtonText, styles.uploadActionButtonText]}>
              Upload photo
            </Text>
          </TouchableOpacity>
        </View>

        {/* Item Category dropdown */}
        <View style={styles.field}>
          <Text style={styles.label}>Category</Text>

          <TouchableOpacity
            style={styles.select}
            onPress={() => setShowCategories(true)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Select category"
          >
            <Text style={styles.selectText}>{category}</Text>
            <Text style={styles.arrow}>▾</Text>
          </TouchableOpacity>

          <Text style={styles.hint}>
            Top / Bottom / Footwear / Accessory
          </Text>
        </View>

        {/* Item Colour dropdown */}
        <View style={styles.field}>
          <Text style={styles.label}>Colour</Text>

          <TouchableOpacity
            style={styles.select}
            onPress={() => setShowColours(true)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Select colour"
            testID="colour-select"
          >
            <Text style={styles.selectText}>{colour}</Text>
            <Text style={styles.arrow}>▾</Text>
          </TouchableOpacity>
        </View>

        {/* Item pattern dropdown */}
        <View style={styles.field}>
          <Text style={styles.label}>Pattern</Text>

          <TouchableOpacity
            style={styles.select}
            onPress={() => setShowPatterns(true)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Select pattern"
          >
            <Text style={styles.selectText}>{pattern}</Text>
            <Text style={styles.arrow}>▾</Text>
          </TouchableOpacity>

          <Text style={styles.hint}>
            e.g. Solid / Striped
          </Text>
        </View>

        {/* Item Fit dropdown */}
        <View style={styles.field}>
          <Text style={styles.label}>Fit</Text>

          <TouchableOpacity
            style={styles.select}
            onPress={() => setShowFits(true)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Select fit"
          >
            <Text style={styles.selectText}>{fit}</Text>
            <Text style={styles.arrow}>▾</Text>
          </TouchableOpacity>

          <Text style={styles.hint}>
            Slim / Regular / Loose
          </Text>
        </View>

        {/* Provisional static fields for other item attributes */}
        <StaticField
          label="Formality"
          value="Business casual"
          hint="Casual / Business casual / Formal"
        />

        {/* Provisional static fields for buttons */}
        <View style={styles.buttonContainer}>
            <TouchableOpacity
                style={styles.saveButton}
                activeOpacity={0.7}
                onPress={handleSave}
            >
                <Text style={styles.saveText}>
                Save item
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.cancelButton}
                activeOpacity={0.7}
                onPress={handleCancel}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                testID="cancel-item-button"
            >
                <Text style={styles.cancelButtonText}>
                Cancel
                </Text>
            </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Item Category dropdown */}
      <Modal
        visible={showCategories}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCategories(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowCategories(false)}
          />

          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Select category
            </Text>

            {CATEGORIES.map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.option}
                onPress={() => {
                  setCategory(item);
                  setShowCategories(false);
                }}
              >
                <Text style={styles.optionText}>
                  {item}
                </Text>

                {category === item && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* Item Colour dropdown */}
      <Modal
        visible={showColours}
        transparent
        animationType="fade"
        onRequestClose={() => setShowColours(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowColours(false)}
          />

          <ScrollView
            style={[
              styles.modalContent,
              {
                maxHeight: 360,
                flexGrow: 0,
              },
            ]}
            contentContainerStyle={{ paddingBottom: 28 }}
            showsVerticalScrollIndicator
          >
            <Text style={styles.modalTitle}>
              Select colour
            </Text>

            {COLOURS.map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.option}
                onPress={() => {
                  setColour(item);
                  setShowColours(false);
                }}
                testID={`colour-option-${item}`}
              >
                <Text style={styles.optionText}>
                  {item}
                </Text>

                {colour === item && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* Item Pattern dropdown */}
      <Modal
        visible={showPatterns}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPatterns(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowPatterns(false)}
          />

          <ScrollView 
            style={[
              styles.modalContent,
              {
                maxHeight: 360,
                flexGrow: 0,
              },
            ]}
            contentContainerStyle={[
              styles.modalContentContainer,
              { paddingBottom: 28 },
            ]}
            showsVerticalScrollIndicator
          >
            <Text style={styles.modalTitle}>
              Select pattern
            </Text>

            {PATTERNS.map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.option}
                onPress={() => {
                  setPattern(item);
                  setShowPatterns(false);
                }}
              >
                <Text style={styles.optionText}>
                  {item}
                </Text>

                {pattern === item && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* Item Fit dropdown */}
      <Modal
        visible={showFits}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFits(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowFits(false)}
          />

          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Select fit
            </Text>

            {FITS.map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.option}
                onPress={() => {
                  setFit(item);
                  setShowFits(false);
                }}
              >
                <Text style={styles.optionText}>
                  {item}
                </Text>

                {fit === item && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
      {/* Camera Popup Modal */}
      <Modal
        visible={showCameraModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowCameraModal(false)}
      >
        <View style={styles.cameraModalBackdrop}>
          <View style={styles.cameraModalBox} testID="camera-modal">
            <View style={styles.cameraModalHeader}>
              <Text style={styles.cameraModalTitle}>Take photo</Text>
              <TouchableOpacity
                style={styles.cameraFlipButton}
                onPress={handleFlipCamera}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Flip camera"
                testID="camera-flip-button"
              >
                <Text style={styles.cameraFlipButtonText}>Flip camera ↻</Text>
              </TouchableOpacity>
            </View>

            <View
              style={styles.cameraPreviewFrame}
              testID="camera-preview-frame"
            >
              <CameraView
                ref={cameraRef}
                style={styles.cameraView}
                facing={facing}
              />
            </View>

            <View style={styles.cameraModalFooter}>
              <TouchableOpacity
                style={styles.cameraCancelButton}
                onPress={() => setShowCameraModal(false)}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                testID="camera-cancel-button"
              >
                <Text style={styles.cameraCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cameraCaptureButton}
                onPress={handleCapturePicture}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Take picture"
                testID="camera-capture-button"
              >
                <Text style={styles.cameraCaptureText}>Take picture</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Bottom Popup Toast for Upload Message */}
      {uploadStatus ? (
        <Animated.View
          style={[styles.bottomToastContainer, { opacity: toastOpacity }]}
          testID="photo-upload-status"
          pointerEvents="none"
        >
          <View
            style={[
              styles.bottomToast,
              uploadStatus.type === 'success' && styles.bottomToastSuccess,
              uploadStatus.type === 'error' && styles.bottomToastError,
              uploadStatus.type === 'loading' && styles.bottomToastLoading,
            ]}
          >
            {uploadStatus.type === 'loading' && (
              <ActivityIndicator size="small" color="#FFFFFF" style={styles.toastSpinner} />
            )}
            {uploadStatus.type === 'success' && (
              <Text style={styles.toastIcon}>✓</Text>
            )}
            <Text style={styles.toastText}>{uploadStatus.message}</Text>
          </View>
        </Animated.View>
      ) : null}

    </View>
  );
}

const styles = StyleSheet.create({
  logoImg: {
    height: 70,
    width: 70
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    height: 65,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#DDDDDD',
  },
  brand: {
    fontSize: 20,
    fontWeight: '700',
    color: '#222222',
  },
  username: {
    fontSize: 12,
    color: '#333333',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 30,
  },
  title: {
    fontSize: 15,
    color: '#555555',
    marginBottom: 12,
  },
  photoPlaceholder: {
    height: 105,
    backgroundColor: '#E8E8E8',
    borderWidth: 1,
    borderColor: '#CCCCCC',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  photoText: {
    fontSize: 12,
    color: '#888888',
  },
  photoContainer: {
    marginBottom: 12,
    alignItems: 'center',
  },
  photoImage: {
    width: '100%',
    height: 180,
    borderRadius: 4,
    backgroundColor: '#E8E8E8',
  },
  photoButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  photoActionButton: {
    flex: 1,
    height: 44,
    backgroundColor: '#222222',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  uploadActionButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#222222',
  },
  uploadActionButtonText: {
    color: '#222222',
  },
  topToastContainer: {
    position: 'absolute',
    top: 16,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
  },
  topToast: {
    maxWidth: '85%',
    borderRadius: 24,
    paddingVertical: 10,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DC2626',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  bottomToastContainer: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
  },
  bottomToast: {
    maxWidth: '85%',
    borderRadius: 24,
    paddingVertical: 10,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  bottomToastSuccess: {
    backgroundColor: '#16A34A',
  },
  bottomToastLoading: {
    backgroundColor: '#1F2937',
  },
  bottomToastError: {
    backgroundColor: '#DC2626',
  },
  toastSpinner: {
    marginRight: 8,
  },
  toastIcon: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginRight: 8,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  cameraModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  cameraModalBox: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  cameraModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cameraModalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#222222',
  },
  cameraFlipButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 4,
    backgroundColor: '#EEEEEE',
  },
  cameraFlipButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333333',
  },
  cameraPreviewFrame: {
    width: '100%',
    height: 320,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#000000',
    marginBottom: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraView: {
    width: '100%',
    height: '100%',
  },
  cameraModalFooter: {
    flexDirection: 'row',
    gap: 12,
  },
  cameraCancelButton: {
    flex: 1,
    height: 44,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#222222',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraCancelText: {
    color: '#222222',
    fontSize: 14,
    fontWeight: '600',
  },
  cameraCaptureButton: {
    flex: 2,
    height: 44,
    backgroundColor: '#222222',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraCaptureText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  field: {
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 5,
  },
  select: {
    height: 43,
    borderWidth: 1,
    borderColor: '#CCCCCC',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: {
    fontSize: 14,
    color: '#333333',
  },
  arrow: {
    fontSize: 15,
    color: '#333333',
  },
  hint: {
    fontSize: 11,
    color: '#888888',
    marginTop: 5,
  },
  buttonContainer: {
  flexDirection: 'row',
  gap: 12,
  marginTop: 15,
  },
  cancelButton: {
  flex: 1,
  height: 48,
  backgroundColor: '#FFFFFF',
  borderWidth: 1,
  borderColor: '#222222',
  borderRadius: 4,
  alignItems: 'center',
  justifyContent: 'center',
  },
  cancelButtonText: {
  color: '#222222',
  fontSize: 14,
  fontWeight: '600',
  },
  saveButton: {
  flex: 1,
  height: 48,
  backgroundColor: '#222222',
  borderRadius: 4,
  alignItems: 'center',
  justifyContent: 'center',
  },
  saveText: {
  color: '#FFFFFF',
  fontSize: 14,
  fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
    color: '#222222',
  },
  option: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  optionText: {
    fontSize: 15,
    color: '#333333',
  },
  checkmark: {
    fontSize: 17,
    color: '#222222',
    fontWeight: '700',
  },
});
