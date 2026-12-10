//US10 - Capture a photo with a device camera (TSK01) & Upload a photo (TSK02)
//US12 - Assign Item Category (TSK01, TSK02)
//US13 - Tag Item Colour (TSK01, TSK02)
//US14 - Tag an Item Pattern (TSK01)
//US15 - Tag Item Fit (TSK01)
//US16 - Tag Item Formality (TSK01, TSK02)
//US17 - Edit item tags: a failed save keeps the form and shows its error (TSK02)
//US18 - Remove a clothing item (TSK01, TSK02)
//US36 - Waterproof flag (TSK01)
//US53 - Worn-count list, opened with the Usage button (TSK02)
//US62 - Rest an overused item for two weeks, from the edit screen (TSK01)
//US62 - A resting item is hidden in the wardrobe list; Show or End rest unhides it (TSK04)
//US67 - Filter items by fit (TSK01, TSK02)
import { saveItem, uploadPhoto, deleteItem, fetchWardrobeItems, getStoredItems } from '../api/items';
import ItemCard from './ItemCard';
import WornCountList from './WornCountList';
import { restItem, endRest, getRestUntil, formatRestUntil } from '../api/rest';
import React, { useState, useEffect, useRef } from 'react';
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
  Animated,
} from 'react-native';
import { CameraView, Camera } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import Logo from '../../assets/MyComboLogo.png';
import { COLOURS, DEFAULT_COLOUR } from '../constants/colours';
import { FORMALITIES, DEFAULT_FORMALITY, formalityLabel, normalizeFormality } from '../constants/formalities';
import { filterItemsByFit } from '../utils/fitFilter';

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

// US67 - TSK01: the fit chips above the wardrobe list.
// "All" turns the fit filter off.
const FIT_FILTERS = [
  { value: null, label: 'All' },
  ...FITS.map((fit) => ({ value: fit, label: fit })),
];

const SECTIONS = [
  { key: 'Top', label: 'Tops' },
  { key: 'Bottom', label: 'Bottoms' },
  { key: 'Footwear', label: 'Footwear' },
  { key: 'Accessory', label: 'Accessories' },
];

const DEFAULT_WARDROBE_ITEMS = [
  { id: 1, name: 'White oxford shirt', category: 'Top', colour: 'White', pattern: 'Solid', fit: 'Regular', formality: 'Business casual' },
  { id: 2, name: 'Grey crew-neck tee', category: 'Top', colour: 'Grey', pattern: 'Solid', fit: 'Regular', formality: 'Casual' },
  { id: 3, name: 'Navy chinos', category: 'Bottom', colour: 'Navy', pattern: 'Solid', fit: 'Regular', formality: 'Business casual' },
  { id: 4, name: 'Dark jeans', category: 'Bottom', colour: 'Blue', pattern: 'Solid', fit: 'Slim', formality: 'Casual' },
  { id: 5, name: 'Brown loafers', category: 'Footwear', colour: 'Brown', pattern: 'Solid', fit: 'Regular', formality: 'Business casual' },
  { id: 6, name: 'White sneakers', category: 'Footwear', colour: 'White', pattern: 'Solid', fit: 'Regular', formality: 'Casual' },
  { id: 7, name: 'Brown leather belt', category: 'Accessory', colour: 'Brown', pattern: 'Solid', fit: 'Regular', formality: 'Casual' },
];

export default function ItemDetails({ item = null, onRemove, onCancel, initialMode = null, initialPhotoUri = null }) {
  const [viewMode, setViewMode] = useState(item || initialMode === 'form' ? 'form' : 'list');
  const [selectedItem, setSelectedItem] = useState(item ?? null);
  const [itemsList, setItemsList] = useState(getStoredItems);

  const [photoUri, setPhotoUri] = useState(initialPhotoUri);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [facing, setFacing] = useState('back');
  const [isUploading, setIsUploading] = useState(false);
  const [photoBlobUrl, setPhotoBlobUrl] = useState(null);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [topError, setTopError] = useState(null);

  const [category, setCategory] = useState(item?.category || 'Top');
  const [showCategories, setShowCategories] = useState(false);
  const [colour, setColour] = useState(item?.colour || DEFAULT_COLOUR);
  const [showColours, setShowColours] = useState(false);
  const [pattern, setPattern] = useState(item?.pattern || 'Solid');
  const [showPatterns, setShowPatterns] = useState(false);
  const [fit, setFit] = useState(item?.fit || 'Regular');
  const [showFits, setShowFits] = useState(false);
  const [formality, setFormality] = useState(normalizeFormality(item?.formality) ?? DEFAULT_FORMALITY);
  const [showFormalities, setShowFormalities] = useState(false);
  const [isWaterproof, setIsWaterproof] = useState(Boolean(item?.isWaterproof));

  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [showRestConfirm, setShowRestConfirm] = useState(false);
  const [restUntil, setRestUntil] = useState(() => (item ? getRestUntil(item) : null));
  // Bumped when an item is unhidden, so the wardrobe list shows it again.
  const [, setRestsVersion] = useState(0);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState(null);
  // US67 - TSK02 - Filter wardrobe items by fit
  const [selectedFitFilter, setSelectedFitFilter] = useState(null);
  const [collapsedSections, setCollapsedSections] = useState([]);
  const [deleteToastMessage, setDeleteToastMessage] = useState(null);

  const cameraRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const topErrorTimeoutRef = useRef(null);
  const topErrorOpacity = useRef(new Animated.Value(0)).current;
  const deleteToastTimeoutRef = useRef(null);
  const deleteToastOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      if (topErrorTimeoutRef.current) clearTimeout(topErrorTimeoutRef.current);
      if (deleteToastTimeoutRef.current) clearTimeout(deleteToastTimeoutRef.current);
    };
  }, []);

  const showToast = (type, message, autoHideMs = 4000) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    toastOpacity.stopAnimation();
    setUploadStatus({ type, message });
    toastOpacity.setValue(1);
    Animated.timing(toastOpacity, {
      toValue: 1,
      duration: 300,
      useNativeDriver: Platform.OS !== 'web',
    }).start();

    if (autoHideMs > 0) {
      toastTimeoutRef.current = setTimeout(() => {
        Animated.timing(toastOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: Platform.OS !== 'web',
        }).start(({ finished } = {}) => {
          if (finished) {
            setUploadStatus(null);
          }
        });
      }, autoHideMs);
    }
  };

  const hideToast = () => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    toastOpacity.stopAnimation();
    Animated.timing(toastOpacity, {
      toValue: 0,
      duration: 250,
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished } = {}) => {
      if (finished) {
        setUploadStatus(null);
      }
    });
  };

  const showTopError = (message, autoHideMs = 4000) => {
    if (topErrorTimeoutRef.current) {
      clearTimeout(topErrorTimeoutRef.current);
    }
    topErrorOpacity.stopAnimation();
    setTopError(message);
    topErrorOpacity.setValue(1);
    Animated.timing(topErrorOpacity, {
      toValue: 1,
      duration: 300,
      useNativeDriver: Platform.OS !== 'web',
    }).start();

    if (autoHideMs > 0) {
      topErrorTimeoutRef.current = setTimeout(() => {
        Animated.timing(topErrorOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: Platform.OS !== 'web',
        }).start(({ finished } = {}) => {
          if (finished) {
            setTopError(null);
          }
        });
      }, autoHideMs);
    }
  };

  const hideTopError = () => {
    if (topErrorTimeoutRef.current) {
      clearTimeout(topErrorTimeoutRef.current);
    }
    topErrorOpacity.stopAnimation();
    Animated.timing(topErrorOpacity, {
      toValue: 0,
      duration: 250,
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished } = {}) => {
      if (finished) {
        setTopError(null);
      }
    });
  };

  const showGreenToast = (message, autoHideMs = 4000) => {
    if (deleteToastTimeoutRef.current) {
      clearTimeout(deleteToastTimeoutRef.current);
    }
    deleteToastOpacity.stopAnimation();
    setDeleteToastMessage(message);
    deleteToastOpacity.setValue(1);
    Animated.timing(deleteToastOpacity, {
      toValue: 1,
      duration: 300,
      useNativeDriver: Platform.OS !== 'web',
    }).start();

    if (autoHideMs > 0) {
      deleteToastTimeoutRef.current = setTimeout(() => {
        Animated.timing(deleteToastOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: Platform.OS !== 'web',
        }).start(({ finished } = {}) => {
          if (finished) {
            setDeleteToastMessage(null);
          }
        });
      }, autoHideMs);
    }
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

  useEffect(() => {
    let isMounted = true;
    async function loadItems() {
      const res = await fetchWardrobeItems();
      if (isMounted && res?.success && Array.isArray(res.data) && res.data.length > 0) {
        setItemsList(res.data);
      }
    }
    loadItems();
    return () => {
      isMounted = false;
    };
  }, []);

  const toggleSection = (key) => {
    setCollapsedSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSelectItem = (itm) => {
    setSelectedItem(itm);
    setCategory(itm.category || 'Top');
    setColour(itm.colour || DEFAULT_COLOUR);
    setPattern(itm.pattern || 'Solid');
    setFit(itm.fit || 'Regular');
    setFormality(normalizeFormality(itm.formality) ?? DEFAULT_FORMALITY);
    setIsWaterproof(Boolean(itm.isWaterproof));
    setRestUntil(getRestUntil(itm));
    setPhotoUri(null);
    setPhotoBlobUrl(itm.photoUrl || null);
    hideToast();
    hideTopError();
    setViewMode('form');
  };

  const handleOpenAddItem = () => {
    setSelectedItem(null);
    resetForm();
    hideToast();
    hideTopError();
    setViewMode('form');
  };

  const handleBackToList = () => {
    setSelectedItem(null);
    resetForm();
    hideToast();
    hideTopError();
    setViewMode('list');
    onCancel?.();
  };

  const handleConfirmRemove = async () => {
    const toRemove = selectedItem || item;
    setShowRemoveConfirm(false);

    if (!toRemove) return;

    if (toRemove.id) {
      const result = await deleteItem(toRemove.id);
      if (!result.success) {
        Alert.alert('Error', result.message || 'Failed to remove item.');
        return;
      }
    }

    setItemsList((prev) => prev.filter((i) => i.id !== toRemove.id));
    onRemove?.(toRemove);
    setSelectedItem(null);
    resetForm();
    setViewMode('list');
    showGreenToast(toRemove.name ? `"${toRemove.name}" removed from wardrobe.` : 'Item removed from wardrobe.');
  };

  // US62 - Rest the item for two weeks: it is left out of outfit suggestions until then.
  const handleConfirmRest = () => {
    const toRest = selectedItem || item;
    setShowRestConfirm(false);
    if (!toRest) return;

    const result = restItem(toRest);
    if (!result.success) {
      Alert.alert('Error', result.message || 'Failed to rest item.');
      return;
    }

    setRestUntil(result.restUntil);
    const name = toRest.name ? `"${toRest.name}"` : 'This item';
    showGreenToast(`${name} is resting until ${formatRestUntil(result.restUntil)}.`);
  };

  // US62 TSK04 - Unhide a resting item: its rest ends now, so it is back in the wardrobe and suggestions.
  const handleUnhide = (itm) => {
    if (!itm) return;
    const result = endRest(itm);
    if (!result.success) {
      Alert.alert('Error', result.message || 'Failed to show item.');
      return;
    }
    if (selectedItem && String(selectedItem.id) === String(itm.id)) {
      setRestUntil(null);
    }
    setRestsVersion((v) => v + 1);
    const name = itm.name ? `"${itm.name}"` : 'This item';
    showGreenToast(`${name} is back in your wardrobe and outfit suggestions.`);
  };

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
    setColour(DEFAULT_COLOUR);
    setPattern('Solid');
    setFit('Regular');
    setFormality(DEFAULT_FORMALITY);
    setIsWaterproof(false);
  };

  const handleCancel = () => {
    resetForm();
    hideToast();
    hideTopError();
    handleBackToList();
  };

  const handleSave = async () => {
    // US17 TSK02 – A photo that was uploaded before a failed save is still on the form, so it counts.
    if (!selectedItem && !photoUri && !photoBlobUrl) {
      showTopError('Please upload or take a photo first.');
      return;
    }
    hideTopError();

    const itemToSave = {
      id: selectedItem?.id,
      name: selectedItem?.name || `${category} item`,
      category: category,
      colour: colour,
      pattern: pattern,
      fit: fit,
      formality: formality,
      isWaterproof: isWaterproof,
      photoUrl: photoBlobUrl || selectedItem?.photoUrl || null,
    };

    let finalPhotoUrl = photoBlobUrl || selectedItem?.photoUrl || null;

    if (photoUri) {
      setIsUploading(true);
      showToast('loading', 'Uploading photo to Blob Storage...', 0);
      try {
        const uploadRes = await uploadPhoto(photoUri);
        if (uploadRes.success) {
          finalPhotoUrl = uploadRes.photoUrl;
          itemToSave.photoUrl = finalPhotoUrl;
          showToast('success', 'Photo uploaded successfully!', 4000);
          // US17 TSK02 – The form keeps the uploaded photo until the item is saved, so trying again does not upload it twice.
          setPhotoUri(null);
          setPhotoBlobUrl(finalPhotoUrl);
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
      itemToSave.photoUrl = finalPhotoUrl;
    }

    const result = await saveItem(itemToSave);

    // US17 TSK02 – A failed save keeps the form as it was, and its message shows at the top on web and phones.
    if (!result.success) {
      showTopError(result.message);
      return;
    }

    resetForm();
    Alert.alert('Success', result.message);

    if (selectedItem) {
      setItemsList((prev) =>
        prev.map((i) =>
          i.id === selectedItem.id
            ? { ...i, category, colour, pattern, fit, formality, isWaterproof, photoUrl: finalPhotoUrl }
            : i
        )
      );
      setSelectedItem(null);
      setViewMode('list');
    } else {
      const newItem = {
        id: result.data?.id || Date.now(),
        name: `${category} item`,
        category,
        colour,
        pattern,
        fit,
        formality,
        isWaterproof,
        photoUrl: finalPhotoUrl,
      };
      setItemsList((prev) => [newItem, ...prev]);
    }
  };

  // US67 - TSK02: Retrieve wardrobe items matching the selected fit
  const filteredItems = filterItemsByFit(itemsList,selectedFitFilter);

  return (
    <View style={styles.container}>
      {/* Top Error Message Popup */}
      {topError ? (
        <Animated.View
          style={[styles.topToastContainer, { opacity: topErrorOpacity }]}
          pointerEvents="none"
        >
          <View style={styles.topToast} testID="photo-upload-error">
            <Text style={styles.toastIcon}>⚠</Text>
            <Text style={styles.toastText}>{topError}</Text>
          </View>
        </Animated.View>
      ) : null}

      <View style={styles.header}>
        <Image source={Logo} style={styles.logoImg} />
        <Text style={styles.username}>Alex Morgan</Text>
      </View>

      {viewMode === 'usage' ? (
        <WornCountList onBack={() => setViewMode('list')} />
      ) : viewMode === 'list' ? (
        <>
          <View style={styles.listHeaderRow}>
            <View>
              <Text style={styles.sectionTitle}>My Wardrobe</Text>
              <Text style={styles.itemCountText}>
                {itemsList.length} {itemsList.length === 1 ? 'item' : 'items'}
              </Text>
            </View>

            <View style={styles.listHeaderButtons}>
              <TouchableOpacity
                style={styles.usageButton}
                activeOpacity={0.7}
                onPress={() => setViewMode('usage')}
                accessibilityRole="button"
                accessibilityLabel="Usage: how many times each item has been worn"
                testID="usage-button"
              >
                <Text style={styles.usageButtonText}>Usage</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.addItemButton}
                activeOpacity={0.7}
                onPress={handleOpenAddItem}
                accessibilityRole="button"
                accessibilityLabel="Add item"
                testID="add-item-button"
              >
                <Text style={styles.addItemButtonText}>+ Add item</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Category breakdown summary bar matching home dashboard */}
          <View style={styles.categoriesSummaryRow}>
            {SECTIONS.map((section) => {
              const count = filteredItems.filter(
                (i) => (i.category || '').toLowerCase() === section.key.toLowerCase()
              ).length;
              const isSelected = selectedCategoryFilter === section.key;

              return (
                <TouchableOpacity
                  key={section.key}
                  style={[
                    styles.categorySummaryCard,
                    isSelected && styles.categorySummaryCardSelected,
                  ]}
                  onPress={() =>
                    setSelectedCategoryFilter((current) =>
                      current === section.key ? null : section.key
                    )
                  }
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`${section.label}: ${count} items`}
                  testID={`category-filter-${section.key.toLowerCase()}`}
                >
                  <Text
                    style={[
                      styles.categorySummaryCount,
                      isSelected && styles.categorySummaryCountSelected,
                    ]}
                  >
                    {count}
                  </Text>
                  <Text
                    style={[
                      styles.categorySummaryLabel,
                      isSelected && styles.categorySummaryLabelSelected,
                    ]}
                    numberOfLines={1}
                  >
                    {section.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* US67 - TSK01: fit chips, one fit at a time */}
          <View
            style={styles.fitChipsRow}
            accessibilityRole="radiogroup"
            accessibilityLabel="Fit"
            testID="fit-filter-chips"
          >
            {FIT_FILTERS.map(({ value, label }) => {
              const isSelected = selectedFitFilter === value;

              return (
                <TouchableOpacity
                  key={label}
                  style={[styles.fitChip, isSelected && styles.fitChipSelected]}
                  onPress={() => setSelectedFitFilter(value)}
                  activeOpacity={0.7}
                  accessibilityRole="radio"
                  aria-checked={isSelected}
                  testID={`fit-filter-${label.toLowerCase()}`}
                >
                  <Text style={[styles.fitChipText, isSelected && styles.fitChipTextSelected]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {filteredItems.length === 0 ||
              (selectedCategoryFilter && !filteredItems.some((i) =>
                (i.category || '').toLowerCase() === selectedCategoryFilter.toLowerCase())) ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>
                  {itemsList.length === 0 ? 'Your wardrobe is empty' : 'No matching items'}
                </Text>
                <Text style={styles.emptyHint}>
                  {itemsList.length === 0 ? 'Tap "+ Add item" to add your first clothing item.' : 'Try selecting a different fit or category.'}
                </Text>
              </View>
            ) : (
              (selectedCategoryFilter
                ? SECTIONS.filter((s) => s.key === selectedCategoryFilter)
                : SECTIONS
              ).map((section) => {
                const sectionItems = filteredItems.filter(
                  (i) => (i.category || '').toLowerCase() === section.key.toLowerCase()
                );
                if (sectionItems.length === 0) return null;

                const isCollapsed = collapsedSections.includes(section.key);

                return (
                  <View key={section.key} style={styles.categorySection}>
                    <TouchableOpacity
                      style={styles.categoryHeaderRow}
                      activeOpacity={0.7}
                      onPress={() => toggleSection(section.key)}
                      accessibilityRole="button"
                      accessibilityLabel={`${section.label}, ${sectionItems.length} items. ${isCollapsed ? 'Minimized. Tap to expand' : 'Expanded. Tap to minimize'}`}
                      testID={`toggle-section-${section.key.toLowerCase()}`}
                    >
                      <View style={styles.categoryHeaderLeft}>
                        <Text style={styles.chevronToggle}>{isCollapsed ? '▸' : '▾'}</Text>
                        <Text style={styles.categoryHeaderTitle}>{section.label}</Text>
                      </View>
                      <Text style={styles.categoryHeaderBadge}>
                        {sectionItems.length}
                      </Text>
                    </TouchableOpacity>
                    {!isCollapsed &&
                      sectionItems.map((itm) => {
                        // US62 TSK04 - A resting item is hidden: only a short row with a Show button.
                        const itemRestUntil = getRestUntil(itm);
                        if (!itemRestUntil) {
                          return (
                            <ItemCard
                              key={itm.id}
                              item={itm}
                              onPress={() => handleSelectItem(itm)}
                            />
                          );
                        }
                        const itemName = itm.name || 'Item';
                        return (
                          <View key={itm.id} style={styles.restedRow} testID={`rested-item-${itm.id}`}>
                            <TouchableOpacity
                              style={styles.restedInfo}
                              activeOpacity={0.7}
                              onPress={() => handleSelectItem(itm)}
                              accessibilityRole="button"
                              accessibilityLabel={`Edit ${itemName}, resting until ${formatRestUntil(itemRestUntil)}`}
                            >
                              <Text style={styles.restedText} numberOfLines={2}>
                                {`${itemName} – resting until ${formatRestUntil(itemRestUntil)}`}
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.showItemButton}
                              activeOpacity={0.7}
                              onPress={() => handleUnhide(itm)}
                              accessibilityRole="button"
                              accessibilityLabel={`Show ${itemName}`}
                              testID={`show-item-button-${itm.id}`}
                            >
                              <Text style={styles.showItemButtonText}>Show</Text>
                            </TouchableOpacity>
                          </View>
                        );
                      })}
                  </View>
                );
              })
            )}
          </ScrollView>
        </>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.backRow}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={handleBackToList}
              accessibilityRole="button"
              accessibilityLabel="Back to wardrobe"
              testID="back-to-wardrobe-button"
            >
              <Text style={styles.backButtonText}>‹ Back to wardrobe</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>
            {selectedItem ? `Item: ${selectedItem.name}` : 'Classify your item'}
          </Text>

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
          ) : photoBlobUrl ? (
            <View style={styles.photoContainer}>
              <Image
                source={{ uri: photoBlobUrl }}
                style={styles.photoImage}
                resizeMode="contain"
                accessibilityLabel="Clothing item photo"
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

          {/* Item Formality dropdown */}
          <View style={styles.field}>
            <Text style={styles.label}>Formality</Text>

            <TouchableOpacity
              style={styles.select}
              onPress={() => setShowFormalities(true)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Select formality"
              testID="formality-select"
            >
              <Text style={styles.selectText}>{formalityLabel(formality)}</Text>
              <Text style={styles.arrow}>▾</Text>
            </TouchableOpacity>

            <Text style={styles.hint}>
              Casual / Business casual / Formal
            </Text>
          </View>

          {/* Item Waterproof tick box */}
          <View style={styles.field}>
            <Pressable
              style={styles.select}
              onPress={() => setIsWaterproof((current) => !current)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isWaterproof }}
              accessibilityLabel="Waterproof"
              testID="waterproof-checkbox"
            >
              <Text style={styles.selectText}>{isWaterproof ? '☑' : '☐'} Waterproof</Text>
            </Pressable>

            <Text style={styles.hint}>
              Tick it for items that keep you dry in rain or snow
            </Text>
          </View>

          {/* Action buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.saveButton}
              activeOpacity={0.7}
              onPress={handleSave}
              accessibilityRole="button"
              accessibilityLabel="Save item"
              testID="save-item-button"
            >
              <Text style={styles.saveText}>Save item</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              activeOpacity={0.7}
              onPress={handleCancel}
              accessibilityRole="button"
              accessibilityLabel="Cancel"
              testID="cancel-item-button"
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>

          {selectedItem && (
            <View style={styles.restSection}>
              <TouchableOpacity
                style={[styles.restButton, restUntil && styles.restButtonDisabled]}
                activeOpacity={0.7}
                onPress={() => setShowRestConfirm(true)}
                disabled={Boolean(restUntil)}
                accessibilityRole="button"
                accessibilityLabel="Rest item for 2 weeks"
                accessibilityState={{ disabled: Boolean(restUntil) }}
                testID="rest-item-button"
              >
                <Text style={[styles.restButtonText, restUntil && styles.restButtonTextDisabled]}>
                  Rest for 2 weeks
                </Text>
              </TouchableOpacity>
              <Text style={styles.hint} testID="rest-status">
                {restUntil
                  ? `Resting until ${formatRestUntil(restUntil)}. It is left out of outfit suggestions until then.`
                  : 'Leave this item out of outfit suggestions for 2 weeks'}
              </Text>
              {restUntil && (
                <TouchableOpacity
                  style={[styles.restButton, styles.endRestButton]}
                  activeOpacity={0.7}
                  onPress={() => handleUnhide(selectedItem)}
                  accessibilityRole="button"
                  accessibilityLabel="End rest now"
                  testID="end-rest-button"
                >
                  <Text style={styles.restButtonText}>End rest now</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {selectedItem && (
            <TouchableOpacity
              style={styles.removeButton}
              activeOpacity={0.7}
              onPress={() => setShowRemoveConfirm(true)}
              accessibilityRole="button"
              accessibilityLabel="Remove item"
              testID="remove-item-button"
            >
              <Text style={styles.removeButtonText}>Remove item</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      )}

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
            <Text style={styles.modalTitle}>Select category</Text>

            {CATEGORIES.map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.option}
                onPress={() => {
                  setCategory(item);
                  setShowCategories(false);
                }}
              >
                <Text style={styles.optionText}>{item}</Text>
                {category === item && <Text style={styles.checkmark}>✓</Text>}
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
            <Text style={styles.modalTitle}>Select colour</Text>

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
                <Text style={styles.optionText}>{item}</Text>
                {colour === item && <Text style={styles.checkmark}>✓</Text>}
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
            <Text style={styles.modalTitle}>Select pattern</Text>

            {PATTERNS.map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.option}
                onPress={() => {
                  setPattern(item);
                  setShowPatterns(false);
                }}
              >
                <Text style={styles.optionText}>{item}</Text>
                {pattern === item && <Text style={styles.checkmark}>✓</Text>}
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
            <Text style={styles.modalTitle}>Select fit</Text>

            {FITS.map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.option}
                onPress={() => {
                  setFit(item);
                  setShowFits(false);
                }}
              >
                <Text style={styles.optionText}>{item}</Text>
                {fit === item && <Text style={styles.checkmark}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* Item Formality dropdown */}
      <Modal
        visible={showFormalities}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFormalities(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowFormalities(false)}
          />

          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select formality</Text>

            {FORMALITIES.map(({ value, label }) => (
              <TouchableOpacity
                key={value}
                style={styles.option}
                onPress={() => {
                  setFormality(value);
                  setShowFormalities(false);
                }}
                testID={`formality-option-${value}`}
              >
                <Text style={styles.optionText}>{label}</Text>
                {formality === value && <Text style={styles.checkmark}>✓</Text>}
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
          pointerEvents="none"
        >
          <View
            style={[
              styles.bottomToast,
              uploadStatus.type === 'success' && styles.bottomToastSuccess,
              uploadStatus.type === 'error' && styles.bottomToastError,
              uploadStatus.type === 'loading' && styles.bottomToastLoading,
            ]}
            testID="photo-upload-status"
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

      {/* Remove Item Confirmation Modal */}
      <Modal
        visible={showRemoveConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRemoveConfirm(false)}
        testID="remove-confirm-modal"
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowRemoveConfirm(false)}
            accessibilityRole="button"
            accessibilityLabel="Dismiss confirmation"
          />

          <View
            style={styles.modalContent}
            testID="remove-confirm-dialog"
          >
            <Text style={styles.modalTitle}>
              Remove item?
            </Text>

            <Text style={styles.confirmDescription}>
              {`Are you sure you want to remove ${(selectedItem || item)?.name ? `"${(selectedItem || item).name}"` : 'this clothing item'}? It will be removed from your wardrobe and future outfit suggestions.`}
            </Text>

            <View style={styles.confirmButtonContainer}>
              <TouchableOpacity
                style={styles.confirmCancelButton}
                activeOpacity={0.7}
                onPress={() => setShowRemoveConfirm(false)}
                accessibilityRole="button"
                accessibilityLabel="Cancel removal"
                testID="cancel-remove-button"
              >
                <Text style={styles.confirmCancelButtonText}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmRemoveButton}
                activeOpacity={0.7}
                onPress={handleConfirmRemove}
                accessibilityRole="button"
                accessibilityLabel="Confirm remove item"
                testID="confirm-remove-button"
              >
                <Text style={styles.confirmRemoveButtonText}>
                  Remove
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* US62 - Rest Item Confirmation Modal */}
      <Modal
        visible={showRestConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRestConfirm(false)}
        testID="rest-confirm-modal"
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowRestConfirm(false)}
            accessibilityRole="button"
            accessibilityLabel="Dismiss confirmation"
          />

          <View style={styles.modalContent} testID="rest-confirm-dialog">
            <Text style={styles.modalTitle}>Rest item?</Text>

            <Text style={styles.confirmDescription}>
              {`${(selectedItem || item)?.name ? `"${(selectedItem || item).name}"` : 'This item'} will be left out of outfit suggestions for 2 weeks. It stays in your wardrobe and comes back to suggestions automatically.`}
            </Text>

            <View style={styles.confirmButtonContainer}>
              <TouchableOpacity
                style={styles.confirmCancelButton}
                activeOpacity={0.7}
                onPress={() => setShowRestConfirm(false)}
                accessibilityRole="button"
                accessibilityLabel="Cancel rest"
                testID="cancel-rest-button"
              >
                <Text style={styles.confirmCancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmRestButton}
                activeOpacity={0.7}
                onPress={handleConfirmRest}
                accessibilityRole="button"
                accessibilityLabel="Confirm rest item"
                testID="confirm-rest-button"
              >
                <Text style={styles.confirmRestButtonText}>Rest</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Green Toast notification for deleted item with fade in and out */}
      {deleteToastMessage ? (
        <Animated.View
          style={[styles.bottomToastContainer, { opacity: deleteToastOpacity }]}
          testID="deleted-item-status"
          pointerEvents="none"
        >
          <View style={[styles.bottomToast, styles.bottomToastSuccess]}>
            <Text style={styles.toastIcon}>✓</Text>
            <Text style={styles.toastText}>{deleteToastMessage}</Text>
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  logoImg: {
    height: 70,
    width: 70,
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
    backgroundColor: '#16A34A',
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
  modalContentContainer: {
    paddingBottom: 28,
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
  restSection: {
    marginTop: 12,
  },
  endRestButton: {
    marginTop: 10,
    marginBottom: 0,
  },
  restedRow: {
    width: '100%',
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 0.9,
    borderBottomColor: '#DDDDDD',
  },
  restedInfo: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    justifyContent: 'center',
  },
  restedText: {
    fontSize: 13,
    fontStyle: 'italic',
    color: '#666666',
  },
  showItemButton: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#222222',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  showItemButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#222222',
  },
  restButton: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#222222',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  restButtonDisabled: {
    borderColor: '#BBBBBB',
    backgroundColor: '#F5F5F5',
  },
  restButtonText: {
    color: '#222222',
    fontSize: 14,
    fontWeight: '600',
  },
  restButtonTextDisabled: {
    color: '#888888',
  },
  confirmRestButton: {
    flex: 1,
    height: 44,
    backgroundColor: '#222222',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmRestButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  removeButton: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  removeButtonText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '600',
  },
  confirmDescription: {
    fontSize: 14,
    color: '#555555',
    lineHeight: 20,
    marginBottom: 20,
  },
  confirmButtonContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  confirmCancelButton: {
    flex: 1,
    height: 44,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancelButtonText: {
    color: '#333333',
    fontSize: 14,
    fontWeight: '600',
  },
  confirmRemoveButton: {
    flex: 1,
    height: 44,
    backgroundColor: '#DC2626',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmRemoveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  // Wraps the buttons under the title on narrow phones (320 px) instead of squeezing them.
  listHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 10,
    columnGap: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#222222',
  },
  itemCountText: {
    fontSize: 13,
    color: '#666666',
    marginTop: 2,
  },
  addItemButton: {
    backgroundColor: '#222222',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addItemButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  listHeaderButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  usageButton: {
    borderWidth: 1,
    borderColor: '#222222',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  usageButtonText: {
    color: '#222222',
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingVertical: 8,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 6,
  },
  emptyHint: {
    fontSize: 13,
    color: '#888888',
    textAlign: 'center',
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  backButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 4,
    backgroundColor: '#F5F5F5',
  },
  backButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333333',
  },
  categoriesSummaryRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  categorySummaryCard: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  categorySummaryCardSelected: {
    backgroundColor: '#EEF2F6',
    borderColor: '#222222',
  },
  categorySummaryCount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  categorySummaryCountSelected: {
    color: '#222222',
  },
  categorySummaryLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  categorySummaryLabelSelected: {
    color: '#111827',
    fontWeight: '600',
  },
  fitChipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  fitChip: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  fitChipSelected: {
    borderWidth: 2,
    borderColor: '#222222',
    backgroundColor: '#F2F2F2',
  },
  fitChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },
  fitChipTextSelected: {
    color: '#111111',
  },
  categorySection: {
    marginBottom: 12,
  },
  categoryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F8F9FA',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#EEEEEE',
  },
  categoryHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  categoryHeaderBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4B5563',
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  categoryHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chevronToggle: {
    fontSize: 16,
    color: '#4B5563',
    marginRight: 8,
    fontWeight: '700',
  },
});
