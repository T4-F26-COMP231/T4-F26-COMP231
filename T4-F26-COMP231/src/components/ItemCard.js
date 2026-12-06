import React, { useState } from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity } from "react-native";
import ItemPlaceholder from '../../assets/itemPlaceholder.png';
import { formalityLabel } from '../constants/formalities';
import VisibleIcon from '../../assets/visible.png';
import HiddenIcon from '../../assets/hide.png';
import SwapIcon from '../../assets/swap.png';

const SwapButton = () => {
    return (
        <Pressable style={styles.swapButton}>
            <Image source={SwapIcon} />
        </Pressable>
    );
}

const ItemCard = ({ item, onPress, replace }) => {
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

    const [isHidden, setIsHidden] = useState(false);
    const [isSwappable, setIsSwappable] = useState(!onPress); // why is onPress being used as a boolean!!?? please enlighten me

    const itemBody = (
        <>
            <Image
                source={item?.photoUrl ? { uri: item.photoUrl } : ItemPlaceholder}
                style={styles.image}
            />
            <View style={styles.title}>
                <Text style={styles.nameText}
                    testID={replace ? `outfit-item-name-${category}` : undefined}>{name}</Text>
                <Text style={styles.subtitleText}
                    testID={replace ? `outfit-item-details-${category}` : undefined}>{subtitle}</Text>
            </View>
                <TouchableOpacity style={styles.hideButton} onPress={() => setIsHidden(!isHidden)}>
                    {isHidden && <Image source={VisibleIcon} /> }
                    {!isHidden && <Image source={HiddenIcon} />}
                </TouchableOpacity>
                <TouchableOpacity style={styles.swapButton} onPress={replace}
                    accessibilityRole={replace ? "button" : undefined}
                    accessibilityLabel={replace ? `Swap ${category}` : undefined}
                    testID={replace ? `swap-item-${category}` : undefined}>
                    {isSwappable && <Image source={SwapIcon} />}
                </TouchableOpacity>
                }
        </>
    );

    const hiddenBody = (
        <View style={styles.hiddenCard}>
            <Text style={styles.hiddenText} onPress={() => setIsHidden(!isHidden)}>One hidden item, click to show</Text>
        </View>
    )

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
            {!isHidden ? itemBody : hiddenBody}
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
    hideButton: {
        minHeight: 36,
        width: 40,
        paddingHorizontal: 12,
        borderRadius: 6,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginHorizontal: 8,
        borderColor: '#222222'
    },
    showButton: {
        height: 36,
        width: 40,
        paddingHorizontal: 12,
        borderRadius: 6,
        borderWidth: 0,
        justifyContent: 'center',
        alignItems: 'center',
        marginHorizontal: 8,
        backgroundColor: '#E8175D'
    },
    swapButton: {
        minHeight: 36,
        width: 40,
        paddingHorizontal: 12,
        borderRadius: 6,
        borderWidth: 0,
        justifyContent: 'center',
        alignItems: 'center',
        marginHorizontal: 8,
        backgroundColor: '#E8175D'
    },
    hiddenCard: {
        flexDirection: 'row',
    },
    hiddenText: {
        fontSize: 13,
        fontStyle: 'italic',
        color: '#666666',
        textDecorationLine: 'underline'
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

//US228TASK03