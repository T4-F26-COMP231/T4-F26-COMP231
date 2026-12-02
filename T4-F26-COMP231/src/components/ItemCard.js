import React from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity } from "react-native";
import ItemPlaceholder from '../../assets/itemPlaceholder.png';
import { formalityLabel } from '../constants/formalities';

const ItemCard = ({ item, onPress }) => {
    const name = item?.title || item?.name || 'White Oxford Shirt';
    const category = (item?.category || 'top').toLowerCase();
    const colour = (item?.colour || item?.color || '').toLowerCase();
    const pattern = (item?.pattern || 'solid').toLowerCase();
    const fit = (item?.fit || '').toLowerCase();
    const formality = formalityLabel(item?.formality).toLowerCase();
    const waterproof = item?.isWaterproof ? 'waterproof' : '';
    // US13, US16, US36 – the colour, formality and waterproof tags are part of the line under the name: "top - navy - solid - regular - formal - waterproof".
    // A tag the item does not have is left out.
    const subtitle = item
        ? [category, colour, pattern, fit, formality, waterproof].filter(Boolean).join(' - ')
        : 'top - white - solid';

    const itemBody = (
        <>
            <Image
                source={item?.photoUrl ? { uri: item.photoUrl } : ItemPlaceholder}
                style={styles.image}
            />
            <View style={styles.title}>
                <Text style={styles.nameText}>{name}</Text>
                <Text style={styles.subtitleText}>{subtitle}</Text>
            </View>
        </>
    );

    if (onPress) {
        return (
            <View style={styles.itemCard}>
                <TouchableOpacity
                    style={styles.cardMain}
                    onPress={onPress}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={`View ${name}`}
                    testID={item?.id ? `wardrobe-item-${item.id}` : 'wardrobe-item'}
                >
                    {itemBody}
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.editButton}
                    onPress={onPress}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${name}`}
                    testID={item?.id ? `edit-item-button-${item.id}` : 'edit-item-button'}
                >
                    <Text style={styles.editButtonText}>Edit</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.itemCard}>
            {itemBody}
        </View>
    );
};

const styles = StyleSheet.create({
    itemCard: {
        width: '100%',
        borderBottomWidth: 0.9,
        borderBottomColor: '#DDDDDD',
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16,
    },
    image: {
        width: 50,
        height: 50,
        borderRadius: 4,
        resizeMode: 'contain',
    },
    title: {
        flex: 1,
        flexDirection: 'column',
        paddingHorizontal: 12,
    },
    cardMain: {
        flex: 1,
        minWidth: 0,
        flexDirection: 'row',
        alignItems: 'center',
    },
    editButton: {
        minHeight: 44,
        paddingHorizontal: 12,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#222222',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 8,
    },
    editButtonText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#222222',
    },
    nameText: {
        fontWeight: 'bold',
        fontSize: 15,
        color: '#222222',
        marginBottom: 2,
    },
    subtitleText: {
        fontSize: 13,
        color: '#666666',
    },
});

export default ItemCard;