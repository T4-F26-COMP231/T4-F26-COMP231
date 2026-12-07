import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, Text, View, Image, Pressable, ScrollView, Animated } from "react-native";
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
import { Picker } from '@react-native-picker/picker';

const RECOMMENDED_ITEMS = [
    { id: 1, name: 'White Oxford Shirt', category: 'Top' },
    { id: 3, name: 'Navy Chinos', category: 'Bottom' },
    { id: 5, name: 'Brown Loafers', category: 'Footwear' },
    { id: 7, name: 'Brown Leather Belt', category: 'Accessory' },
];

const Dashboard = ({ onNavigate, onSaveOutfit }) => {
    const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
    const [existingNames, setExistingNames] = useState([]);
    const [toastMessage, setToastMessage] = useState(null);
    const [wardrobeItems, setWardrobeItems] = useState(null);
    const [condition, setCondition] = useState(null);
    const [outfit, setOutfit] = useState(null);
    const [temperatureC, setTemperatureC] = useState(null);
    const [showWarmLayerDialog, setShowWarmLayerDialog] = useState(false);
    //const [outfit, setOutfit] = useState(() => generateOutfit(1, null, null, null, condition));
    const toastTimeoutRef = useRef(null);
    const toastOpacity = useRef(new Animated.Value(0)).current;
    const [formality, setFormality] = useState('casual');

    const handleReplaceSuggestion = () => {
        setOutfit((prev) => generateOutfit(1, null, wardrobeItems, prev, condition, formality));

        // US35 TSK02 – Recommend a warm layer when the temperature is below 5°C.
        setShowWarmLayerDialog(requiresWarmLayer(temperatureC));
    };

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
        fetchWardrobeItems(1)
            .then((res) => {
                if (active && res?.success && Array.isArray(res.data)) {
                    setWardrobeItems(res.data);
                    if (process.env.EXPO_PUBLIC_API_URL) {
                        setOutfit(generateOutfit(1, null, res.data, null, condition, formality));
                    }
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
        //console.log('Dashboard condition:', condition);
        if (condition === null) return;
        setOutfit(generateOutfit(1, null, wardrobeItems, null, condition, formality));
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
                formality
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

                <View style={styles.formalityContainer}>
                    <Text style={styles.formalityLabel}>
                        Formality
                    </Text>

                    <View style={styles.pickerContainer}>
                        <Picker
                        selectedValue={formality}
                        onValueChange={(value) => setFormality(value)}
                        style={styles.formalityPicker}
                        >
                        <Picker.Item label="Casual" value="Casual" />
                        <Picker.Item label="Work" value="Work" />
                        <Picker.Item label="Formal" value="Formal" />
                        </Picker>
                    </View>
                </View>

                <View style={styles.reccomended}>
                    {outfit?.Top && <ItemCard item={outfit.Top} replace={() => replaceItem('Top')} />}
                    {outfit?.Bottom && <ItemCard item={outfit.Bottom} replace={() =>replaceItem('Bottom')} />}
                    {outfit?.Footwear && <ItemCard item={outfit.Footwear} replace={() => replaceItem('Footwear')} />}
                    {outfit?.Accessory && <ItemCard item={outfit.Accessory} replace={() => replaceItem('Accessory')} />}
                </View>
                <View style={styles.buttonsContainer}>
                    <Pressable
                        style={styles.button}
                        onPress={() => setIsSaveDialogOpen(true)}
                        accessibilityRole="button"
                        accessibilityLabel="Save today's outfit"
                    >
                        <Text style={styles.buttonText}>Save today's outfit</Text>
                    </Pressable>
                    <Pressable
                        style={styles.cancelButton}
                        onPress={handleReplaceSuggestion}
                        accessibilityRole="button"
                        accessibilityLabel="Replace Suggestion"
                        testID="replace-outfit-button"
                    >
                        <Text style={styles.cancelButtonText}>Replace Suggestion</Text>
                    </Pressable>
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
        margin: 'auto',
        marginTop: 8,
        marginBottom: 8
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
        flex: 1,
        flexDirection: 'column',
        alignItems: 'center'
    },
    itemCardContainer: {
        width: '100%',
        alignItems:'center',
        justifyContent: 'space-between',
        flexDirection: 'row',
    },
    button: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 15,
        backgroundColor: '#363636',
        width: '90%',
        height: 65,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 6,
        padding: 8
    },
    cancelButton: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 15,
        backgroundColor: '#FFFFFF',
        width: '90%',
        height: 65,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 6,
        borderColor: '#363636',
        borderWidth: 1,
        padding: 8
    },
    cancelButtonPressed: {
        backgroundColor: '#F2F4F7',
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    buttonsContainer: {
        flexDirection: 'column',
        alignItems: 'center'
    },
    buttonText: {
        fontSize: 14,
        color: '#FFFFFF',
        fontWeight: 'bold'
    },
    cancelButtonText: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#363636'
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
    formalityContainer: {
        marginHorizontal: 16,
        marginVertical: 12,
    },
    formalityLabel: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
    },
    pickerContainer: {
        borderWidth: 1,
        borderColor: '#DDDDDD',
        borderRadius: 6,
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
    },
    formalityPicker: {
        height: 45,
        width: '100%',
        color: '#333333',
    },
});

export default Dashboard;
