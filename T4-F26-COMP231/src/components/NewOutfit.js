import React, { useState, useEffect, useMemo } from "react";
import ItemCard from "./ItemCard";
import SaveOutfitDialog from './SaveOutfitDialog';
import generateOutfit from "../GenerateOutfit";
import { fetchWardrobeItems } from '../api/items';
import { fetchSavedOutfits, saveOutfit } from '../api/outfits';
import {Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import { swapItem } from '../utils/swapItem';

const NewOutfit = ({ onBack, onSaved }) => {

    const [outfit, setOutfit] = useState({});

    const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
    const [existingNames, setExistingNames] = useState([]);
    const [saveError, setSaveError] = useState(null);
    const [wardrobeItems, setWardrobeItems] = useState(null);
    const [newOutfitName, onChangeNewOutfitName] = useState('New Outfit');
    const [tag, onChangeTag] = useState('Casual');
    const [weather, onChangeWeather] = useState('Mild');
    const [occasion, onChangeOccasion] = useState('Everyday');
    
    const handleReplaceSuggestion = () => {
        setOutfit((prev) => generateOutfit(1, tag, wardrobeItems, prev, weather, occasion));
    }

    useEffect(() => {
        setOutfit(generateOutfit(1, tag, wardrobeItems, null, weather, occasion));
    }, []);

    //logic to replace just one item
    // US28 - Swap an item with another from the same category
    const replaceItem = (cat) => {
        setOutfit((prevOutfit) => {
            if (!prevOutfit) {
                return prevOutfit;
            }
    
            const replacementItem = swapItem(
                cat,
                wardrobeItems,
                prevOutfit,
                weather,
                occasion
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

    useEffect(() => {
        let active = true;
        fetchWardrobeItems(1)
            .then((res) => {
                if (active && res?.success && Array.isArray(res.data)) {
                    setWardrobeItems(res.data);
                    if (process.env.EXPO_PUBLIC_API_URL) {
                        setOutfit(generateOutfit(1, tag, res.data, null, weather, occasion));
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

    // Items shown in the save dialog (memoized so the dialog keeps the user's checkbox choices).
    const outfitItemsList = useMemo(
        () => [outfit?.Top, outfit?.Bottom, outfit?.Footwear, outfit?.Accessory]
            .filter(Boolean)
            .map((i, idx) => ({
                id: i.id || idx + 1,
                name: i.title || i.name,
                category: i.category,
                photoUrl: i.photoUrl || null,
            })),
        [outfit]
    );

    const handleSaveOutfit = async ({ name, tag: savedTag, itemIds, items }) => {
        setIsSaveDialogOpen(false);
        setSaveError(null);
        try {
            await saveOutfit({ userId: 1, name, tag: savedTag, itemIds, items });
            setExistingNames((prev) => [...prev, name]);
            onSaved?.(name);
        } catch (err) {
            setSaveError(err.message || 'Could not save the outfit. Please try again.');
        }
    };

    return (
        <ScrollView contentContainerStyle={styles.container} testID="new-outfit-screen">
            <Pressable onPress={onBack} 
                accessibilityRole="button"
                accessibilityLabel="Back to saved outfits"
                style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
            <Text style={styles.backText}>Back to outfits</Text>
            </Pressable>

            <Text style={styles.title}>New Outfit</Text>
                <View style={styles.field}>
                    <Text style={styles.label}>Name</Text>
                    <TextInput style={styles.textInput} onChangeText={onChangeNewOutfitName} value={newOutfitName} />
                </View>

            <View style={styles.field}>
                <Text style={styles.label}>Style</Text>
                <TextInput style={styles.textInput} onChangeText={onChangeTag} value={tag} />
            </View>

            <View style={styles.field}>
                <Text style={styles.label}>Weather</Text>
                <TextInput style={styles.textInput} onChangeText={onChangeWeather} value={weather} />
            </View>

            <View style={styles.field}>
                <Text style={styles.label}>Occasion</Text>
                <TextInput style={styles.textInput} onChangeText={onChangeOccasion} value={occasion} />
            </View>

            <View style={styles.outfitPanel}>
                <ItemCard item={outfit.Top} replace={() => replaceItem('Top')} />
                <ItemCard item={outfit.Bottom} replace={() =>replaceItem('Bottom')} />
                <ItemCard item={outfit.Footwear} replace={() => replaceItem('Footwear')} />
                <ItemCard item={outfit.Accessory} replace={() => replaceItem('Accessory')} />
            </View>
            <View style={styles.buttonsContainer}>
                <Pressable
                    style={styles.button}
                    onPress={() => setIsSaveDialogOpen(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Save today's outfit">
                    <Text style={styles.buttonText}>Save outfit</Text>
                </Pressable>
                <Pressable style={styles.cancelButton}
                    onPress={handleReplaceSuggestion}
                    accessibilityRole="button"
                    accessibilityLabel="Replace Suggestion">
                    <Text style={styles.cancelButtonText}>Regenerate Suggestion</Text>
                </Pressable>
            </View>
            {saveError && <Text style={styles.errorText} accessibilityRole="alert">{saveError}</Text>}

            <SaveOutfitDialog
                visible={isSaveDialogOpen}
                onClose={() => setIsSaveDialogOpen(false)}
                onSave={handleSaveOutfit}
                items={outfitItemsList}
                existingNames={existingNames}
                initialName={newOutfitName}
                initialTag={tag}
            />
        </ScrollView>
    );
}


const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        padding: 20,
        paddingBottom: 30,
        backgroundColor: '#FFFFFF',
    },
    backButton: {
        alignSelf: 'flex-start',
        minHeight: 44,
        justifyContent: 'center',
        marginBottom: 8,
    },
    backText: {
        fontSize: 15,
        color: '#333333',
    },
    title: {
        fontSize: 22,
        fontWeight: '700',
        color: '#222222',
        marginBottom: 20,
    },
    card: {
        flexGrow: 1,
        flexBasis: 0,
        borderWidth: 1,
        borderColor: '#CCCCCC',
        borderRadius: 6,
        padding: 10,
        marginBottom: 12,
        backgroundColor: '#FFFFFF',
        justifyContent: 'space-between'
    },
    button: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 15,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#222222',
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
        backgroundColor: '#',
        width: '90%',
        height: 65,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 6,
        backgroundColor: '#E8175D',
        borderWidth: 0,
        padding: 8
    },
    cancelButtonPressed: {
        backgroundColor: '#E8175D',
    },
    buttonsContainer: {
        flexDirection: 'column',
        alignItems: 'center'
    },
    errorText: {
        color: '#DC2626',
        textAlign: 'center',
        marginTop: 12,
    },
    textInput: {
        fontSize: 18,
        paddingVertical: 6,
        fontWeight: 'bold'
    }
});

export default NewOutfit;