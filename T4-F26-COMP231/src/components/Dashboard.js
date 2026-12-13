import React, { useState, useRef, useEffect, useMemo } from 'react';
import { StyleSheet, Text, View, Image, Pressable, ScrollView, Animated, Modal } from "react-native";
import Logo from '../../assets/MyComboLogo.png';
import ItemCard from './ItemCard';
import WardrobeSummary from './WardrobeSummary';
import WeatherCard from './WeatherCard';
import SaveOutfitDialog from './SaveOutfitDialog';
import generateOutfit from '../GenerateOutfit';
import { fetchWardrobeItems } from '../api/items';
import { fetchSavedOutfits, saveOutfit } from '../api/outfits';
import { requiresWarmLayer } from '../utils/temperatureRules';
import WarmLayerDialog from './WarmLayerDialog';
import { swapItem } from '../utils/swapItem';
import { extractGroupedExistingTags } from '../utils/existingTags';
import { refreshOutfit } from '../utils/refreshOutfit';

const RECOMMENDED_ITEMS = [
    { id: 1, name: 'White Oxford Shirt', category: 'Top' },
    { id: 3, name: 'Navy Chinos', category: 'Bottom' },
    { id: 5, name: 'Brown Loafers', category: 'Footwear' },
    { id: 7, name: 'Brown Leather Belt', category: 'Accessory' },
];

// US42 TSK01 – Default filter options (TSK02 will grab existing tags dynamically)
const TAG_FILTER_OPTIONS = [
    { key: null, label: 'All' },
    { key: 'Casual', label: 'Casual' },
    { key: 'Work', label: 'Work (Business casual)' },
    { key: 'Formal', label: 'Formal' },
];

const OUTFIT_CATEGORIES = ['Top', 'Bottom', 'Footwear', 'Accessory'];

// US42 TSK03 – The Home filter holds one choice.
// It is a Formality option ("Casual", "Work" or "Formal"), or a wardrobe tag such as { group: 'colour', tag: 'White' }.
const occasionOf = (filter) => (typeof filter === 'string' ? filter : null);
const wardrobeTagOf = (filter) => (filter && typeof filter === 'object' ? filter : null);
const filterLabel = (filter) => wardrobeTagOf(filter)?.tag ?? filter;

const Dashboard = ({
    onNavigate,
    onSaveOutfit,
    savedOutfit = null,
    onOutfitChange,
    savedTagFilter = null,
    onTagFilterChange,
    savedCondition = null,
    onConditionChange,
}) => {
    const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
    const [existingNames, setExistingNames] = useState([]);
    const [toastMessage, setToastMessage] = useState(null);
    const [wardrobeItems, setWardrobeItems] = useState(null);
    const [condition, setConditionState] = useState(savedCondition);
    const [outfit, setOutfitState] = useState(savedOutfit);
    const [temperatureC, setTemperatureC] = useState(null);
    const [showWarmLayerDialog, setShowWarmLayerDialog] = useState(false);
    const toastTimeoutRef = useRef(null);
    const toastOpacity = useRef(new Animated.Value(0)).current;
    const [selectedTagFilter, setSelectedTagFilterState] = useState(savedTagFilter);
    const [showTagFilterMenu, setShowTagFilterMenu] = useState(false);

    const outfitRef = useRef(savedOutfit);
    const selectedTagFilterRef = useRef(savedTagFilter);
    const conditionRef = useRef(savedCondition);
    const appliedConditionRef = useRef(savedOutfit ? savedCondition : null);

    const setOutfit = (nextOrUpdater) => {
        const next = typeof nextOrUpdater === 'function' ? nextOrUpdater(outfitRef.current) : nextOrUpdater;
        outfitRef.current = next;
        setOutfitState(next);
        onOutfitChange?.(next);
    };

    const setCondition = (nextCondition) => {
        conditionRef.current = nextCondition;
        setConditionState(nextCondition);
        onConditionChange?.(nextCondition);
    };

    // US42 / US25 – Applying a tag immediately replaces today's outfit using that filter.
    const handleSelectTagFilter = (nextTag) => {
        selectedTagFilterRef.current = nextTag;
        setSelectedTagFilterState(nextTag);
        onTagFilterChange?.(nextTag);
        setShowTagFilterMenu(false);
        setOutfit((prev) => generateOutfit(1, null, wardrobeItems, prev, condition, occasionOf(nextTag), wardrobeTagOf(nextTag)));
        setShowWarmLayerDialog(requiresWarmLayer(temperatureC));
    };

    const handleReplaceSuggestion = () => {
        setOutfit((prev) => generateOutfit(1, null, wardrobeItems, prev, condition, occasionOf(selectedTagFilter), wardrobeTagOf(selectedTagFilter)));

        // US35 TSK02 – Recommend a warm layer when the temperature is below 5°C.
        setShowWarmLayerDialog(requiresWarmLayer(temperatureC));
    };

    const groupedExistingTags = useMemo(
        () => extractGroupedExistingTags(wardrobeItems),
        [wardrobeItems]
    );

    const chosenTag = wardrobeTagOf(selectedTagFilter);

    const outfitItemsList = outfit
        ? [outfit.Top, outfit.Bottom, outfit.Footwear, outfit.Accessory]
            .filter(Boolean)
            .map((i, idx) => ({
                id: i.id || idx + 1,
                name: i.title || i.name,
                category: i.category,
                photoUrl: i.photoUrl || null,
            }))
        : RECOMMENDED_ITEMS;

    useEffect(() => {
        let active = true;
        const applyLoadedWardrobe = (items) => {
            setWardrobeItems(items);

            // US17 TSK02 – Today's outfit is shown with the items as they are now, so edited tags show on Home.
            // Home makes a new outfit when an item was removed or is resting, or when an edited item no longer fits.
            const occasion = occasionOf(selectedTagFilterRef.current);
            const wardrobeTag = wardrobeTagOf(selectedTagFilterRef.current);
            const refreshed = refreshOutfit(outfitRef.current, items, conditionRef.current, occasion, wardrobeTag);

            if (refreshed) {
                setOutfit(refreshed);
            } else {
                appliedConditionRef.current = conditionRef.current;
                setOutfit(generateOutfit(1, null, items, null, conditionRef.current, occasion, wardrobeTag));
            }
        };

        fetchWardrobeItems(1)
            .then((res) => {
                if (active && res?.success && Array.isArray(res.data)) {
                    applyLoadedWardrobe(res.data);
                }
            })
            .catch(() => {});
        fetchSavedOutfits({ userId: 1 })
            .then((outfits) => active && setExistingNames(outfits.map((o) => o.name)))
            .catch(() => {});
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (condition === null || !wardrobeItems) return;
        if (outfitRef.current && condition === appliedConditionRef.current) return;
        const wasInitialLoad = appliedConditionRef.current === null;
        const requiresWaterproof = /rain|drizzle|sleet|snow|blizzard|pellets/i.test(condition || '');
        const keptMatchesWeather = outfitRef.current
            && (!requiresWaterproof || OUTFIT_CATEGORIES.every((cat) => !outfitRef.current[cat] || outfitRef.current[cat].isWaterproof === true));
        appliedConditionRef.current = condition;
        if (wasInitialLoad && keptMatchesWeather) return;
        setOutfit(generateOutfit(1, null, wardrobeItems, null, condition, occasionOf(selectedTagFilterRef.current), wardrobeTagOf(selectedTagFilterRef.current)));
    }, [condition, wardrobeItems]);

    // US35-TSK02 - Displays a warm-layer recommendation
    // when an outfit is available and the temperature is below 5.
    useEffect(() => {
        if (!requiresWarmLayer(temperatureC)) {
            setShowWarmLayerDialog(false);
            return;
        }
        if (outfit) {
            setShowWarmLayerDialog(true);
        }
    }, [temperatureC, Boolean(outfit)]);

    useEffect(() => {
        return () => {
            if (toastTimeoutRef.current) {
                clearTimeout(toastTimeoutRef.current);
            }
        };
    }, []);

    const showToast = (message, autoHideMs = 4000) => {
        if (toastTimeoutRef.current) {
            clearTimeout(toastTimeoutRef.current);
        }
        setToastMessage(message);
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
                    setToastMessage(null);
                });
            }, autoHideMs);
        }
    };
    
    useEffect(() => {
        console.log(outfit);
    })

    const handleSaveOutfit = async (outfitData) => {
        setIsSaveDialogOpen(false);
        const name = typeof outfitData === 'string' ? outfitData : outfitData.name;
        const tag = typeof outfitData === 'object' ? outfitData.tag : null;
        const itemIds = typeof outfitData === 'object' && outfitData.itemIds ? outfitData.itemIds : [1, 3, 5, 7];
        const items = typeof outfitData === 'object' && outfitData.items ? outfitData.items : null;

        try {
            await saveOutfit({ userId: 1, name, tag, itemIds, items });
            setExistingNames((prev) => [...prev, name]);
            showToast(`Outfit "${name}" saved!`);
        } catch (err) {
            showToast(err.message || `Outfit "${name}" saved!`);
        }
        onSaveOutfit?.(outfitData);
    };

    //logic to replace just one item

    const replaceItem = (cat) => {
        setOutfit((prevOutfit) => {
            if (!prevOutfit) {
                return prevOutfit;
            }

            const replacementItem = swapItem(
                cat,
                wardrobeItems,
                prevOutfit,
                condition,
                occasionOf(selectedTagFilter),
                wardrobeTagOf(selectedTagFilter)
            );

            if (!replacementItem) {
                return prevOutfit;
            }

            return {
                ...prevOutfit,
                [cat]: replacementItem
            };
        }); 
    };

    return (
        <View style={styles.container}>
            <ScrollView>
                <View style={styles.header}>
                    <Image source={Logo} style={styles.logoImg} />
                    <Text style={styles.username}>Alex Morgan</Text>
                </View>
                <View style={styles.greeting}>
                    <Text>Goog morning, Alex</Text>
                    <Text>Today's recommendation - Work</Text>
                </View>

                <WeatherCard 
                    onTemperatureChange={setCondition} 
                    userId={1}
                    onTemperatureCChange={setTemperatureC} />

                <View style={styles.reccomended}>
                    {outfit?.Top && <ItemCard item={outfit.Top} replace={() => replaceItem('Top')} />}
                    {outfit?.Bottom && <ItemCard item={outfit.Bottom} replace={() =>replaceItem('Bottom')} />}
                    {outfit?.Footwear && <ItemCard item={outfit.Footwear} replace={() => replaceItem('Footwear')} />}
                    {outfit?.Accessory && <ItemCard item={outfit.Accessory} replace={() => replaceItem('Accessory')} />}
                </View>
                <View style={styles.buttonsContainer}>
                    <Pressable
                        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
                        onPress={() => setIsSaveDialogOpen(true)}
                        accessibilityRole="button"
                        accessibilityLabel="Save today's outfit"
                    >
                        <Text style={styles.buttonText}>Save today's outfit</Text>
                    </Pressable>
                    <View style={styles.secondaryButtonsRow}>
                        <Pressable
                            style={({ pressed }) => [styles.cancelButton, pressed && styles.cancelButtonPressed]}
                            onPress={handleReplaceSuggestion}
                            accessibilityRole="button"
                            accessibilityLabel="Replace Suggestion"
                            testID="replace-outfit-button"
                        >
                            <Text style={styles.cancelButtonText}>Replace Suggestion</Text>
                        </Pressable>
                        <Pressable
                            style={({ pressed }) => [
                                styles.filterButton,
                                selectedTagFilter && styles.filterButtonActive,
                                pressed && (selectedTagFilter ? styles.buttonPressed : styles.cancelButtonPressed),
                            ]}
                            onPress={() => setShowTagFilterMenu(true)}
                            accessibilityRole="button"
                            accessibilityLabel={`Filter today's outfit${selectedTagFilter ? `: ${filterLabel(selectedTagFilter)}` : ''}`}
                            testID="dashboard-filter-button"
                        >
                            <Text
                                style={[
                                    styles.filterButtonText,
                                    selectedTagFilter && styles.filterButtonTextActive,
                                ]}
                            >
                                {selectedTagFilter ? `${filterLabel(selectedTagFilter)} ▾` : 'Filter ▾'}
                            </Text>
                        </Pressable>
                    </View>
                </View>
                {/* US02 TSK02 – wardrobe summary and account shortcut */}
                <WardrobeSummary onNavigate={onNavigate} />

                {/* US30 TSK01 – Save outfit dialog with a required name */}
                <SaveOutfitDialog
                    visible={isSaveDialogOpen}
                    onClose={() => setIsSaveDialogOpen(false)}
                    onSave={handleSaveOutfit}
                    items={outfitItemsList}
                    existingNames={existingNames}
                />

                {/* US35 TSK02 – Warm-layer recommendation dialog */}
                <WarmLayerDialog
                    visible={showWarmLayerDialog}
                    temperatureC={temperatureC}
                    onClose={() => setShowWarmLayerDialog(false)}
                />

                {/* US42 TSK01 – Tag filter menu */}
                <Modal
                    visible={showTagFilterMenu}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowTagFilterMenu(false)}
                >
                    <View style={styles.modalOverlay}>
                        <Pressable
                            style={StyleSheet.absoluteFill}
                            onPress={() => setShowTagFilterMenu(false)}
                            accessibilityRole="button"
                            accessibilityLabel="Close filter menu"
                        />

                        <View style={styles.modalContent} testID="dashboard-filter-menu">
                            <Text style={styles.modalTitle}>Filter by tag</Text>

                            <ScrollView style={styles.modalList}>
                                <Pressable
                                    key="all"
                                    style={({ pressed }) => [styles.filterOption, pressed && styles.filterButtonPressed]}
                                    onPress={() => handleSelectTagFilter(null)}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: selectedTagFilter === null }}
                                    testID="dashboard-filter-option-all"
                                >
                                    <Text style={styles.filterOptionText}>All</Text>
                                    {selectedTagFilter === null ? <Text style={styles.checkmark}>✓</Text> : null}
                                </Pressable>

                                <View style={styles.existingTagsSection}>
                                    <Text style={styles.existingTagsLabel}>Formality</Text>
                                    {TAG_FILTER_OPTIONS.slice(1).map((option) => {
                                        const selected = selectedTagFilter === option.key;
                                        const testKey = option.key.toLowerCase().replace(/\s+/g, '-');
                                        return (
                                            <Pressable
                                                key={testKey}
                                                style={({ pressed }) => [styles.filterOption, pressed && styles.filterButtonPressed]}
                                                onPress={() => handleSelectTagFilter(option.key)}
                                                accessibilityRole="button"
                                                accessibilityState={{ selected }}
                                                testID={`dashboard-filter-option-${testKey}`}
                                            >
                                                <Text style={styles.filterOptionText}>{option.label}</Text>
                                                {selected ? <Text style={styles.checkmark}>✓</Text> : null}
                                            </Pressable>
                                        );
                                    })}
                                </View>

                                {/* US42 TSK02 – Grouped wardrobe tags (selection wired in TSK03) */}
                                {groupedExistingTags.map((group) => (
                                    <View key={group.key} style={styles.existingTagsSection} testID={`dashboard-tag-group-${group.key}`}>
                                        <Text style={styles.existingTagsLabel}>{group.label}</Text>
                                        <View style={styles.tagChipsRow}>
                                            {group.tags.map((tag) => {
                                                const testKey = tag.toLowerCase().replace(/\s+/g, '-');
                                                const selected = chosenTag?.group === group.key && chosenTag?.tag === tag;
                                                return (
                                                    <Pressable
                                                        key={testKey}
                                                        style={({ pressed }) => [
                                                            styles.tagChip,
                                                            selected && styles.tagChipSelected,
                                                            pressed && styles.filterButtonPressed,
                                                        ]}
                                                        onPress={() => handleSelectTagFilter({ group: group.key, tag })}
                                                        accessibilityRole="button"
                                                        accessibilityLabel={tag}
                                                        accessibilityState={{ selected }}
                                                        testID={`dashboard-existing-tag-${testKey}`}
                                                    >
                                                        <Text style={[styles.tagChipText, selected && styles.tagChipTextSelected]}>
                                                            {selected ? `✓ ${tag}` : tag}
                                                        </Text>
                                                    </Pressable>
                                                );
                                            })}
                                        </View>
                                    </View>
                                ))}
                            </ScrollView>
                        </View>
                    </View>
                </Modal>
            </ScrollView>

            {/* Bottom Popup Toast for Outfit Saved (same style as wardrobe upload) */}
            {toastMessage ? (
                <Animated.View
                    style={[styles.bottomToastContainer, { opacity: toastOpacity }]}
                    testID="saved-outfit-status"
                    pointerEvents="none"
                >
                    <View style={styles.bottomToast}>
                        <Text style={styles.toastIcon}>✓</Text>
                        <Text style={styles.toastText}>{toastMessage}</Text>
                    </View>
                </Animated.View>
            ) : null}
        </View>
    );
};


const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    username: {
        fontSize: 12,
        color: '#333333'
    },
    greeting: {
        width: '95%',
        alignSelf: 'center',
        marginTop: 8,
        marginBottom: 8,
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
    logoImg: {
        height:70,
        width: 70
    },
    reccomended: {
        width: '90%',
        alignSelf: 'center',
        marginTop: 12,
        gap: 8,
    },
    itemCardContainer: {
        width: '100%',
        alignItems:'center',
        justifyContent: 'space-between',
        flexDirection: 'row',
    },
    buttonsContainer: {
        width: '90%',
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 8,
        gap: 10,
        alignItems: 'stretch',
    },
    secondaryButtonsRow: {
        flexDirection: 'row',
        width: '100%',
        gap: 10,
    },
    button: {
        width: '100%',
        minHeight: 52,
        backgroundColor: '#363636',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 8,
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    buttonPressed: {
        opacity: 0.85,
    },
    cancelButton: {
        flex: 1.4,
        minHeight: 48,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 8,
        borderColor: '#363636',
        borderWidth: 1,
        paddingHorizontal: 12,
        paddingVertical: 10,
    },
    cancelButtonPressed: {
        backgroundColor: '#F2F4F7',
    },
    filterButton: {
        flex: 1,
        minHeight: 48,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 8,
        borderColor: '#363636',
        borderWidth: 1,
        paddingHorizontal: 12,
        paddingVertical: 10,
    },
    filterButtonActive: {
        backgroundColor: '#363636',
    },
    filterButtonPressed: {
        opacity: 0.7,
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    buttonText: {
        fontSize: 14,
        color: '#FFFFFF',
        fontWeight: 'bold'
    },
    cancelButtonText: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#363636',
        textAlign: 'center',
    },
    filterButtonText: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#363636',
        textAlign: 'center',
    },
    filterButtonTextActive: {
        color: '#FFFFFF',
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
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'center',
        paddingHorizontal: 30,
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#DDDDDD',
        padding: 20,
        maxHeight: '78%',
    },
    modalList: {
        flexGrow: 0,
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: '700',
        marginBottom: 8,
        color: '#222222',
    },
    filterOption: {
        minHeight: 44,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#EEEEEE',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    filterOptionText: {
        fontSize: 15,
        color: '#333333',
    },
    existingTagsSection: {
        marginTop: 14,
    },
    existingTagsLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: '#666666',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 8,
    },
    tagChipsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    tagChip: {
        minHeight: 44,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#363636',
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    tagChipText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#363636',
    },
    tagChipSelected: {
        backgroundColor: '#363636',
    },
    tagChipTextSelected: {
        color: '#FFFFFF',
    },
    checkmark: {
        fontSize: 17,
        color: '#222222',
        fontWeight: '700',
    },
});

export default Dashboard;
