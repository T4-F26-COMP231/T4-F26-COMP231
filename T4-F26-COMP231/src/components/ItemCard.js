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

    const cardContent = (
        <View style={styles.itemCard}>
            <Image
                source={item?.photoUrl ? { uri: item.photoUrl } : ItemPlaceholder}
                style={styles.image}
            />
            <View style={styles.title}>
                <Text style={styles.nameText}>{name}</Text>
                <Text style={styles.subtitleText}>{subtitle}</Text>
            </View>
            {onPress && <Text style={styles.chevron}>›</Text>}
        </View>
    );

    if (onPress) {
        return (
            <TouchableOpacity
                onPress={onPress}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`View ${name}`}
                testID={item?.id ? `wardrobe-item-${item.id}` : 'wardrobe-item'}
            >
                {cardContent}
            </TouchableOpacity>
        );
    }

    return cardContent;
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
    chevron: {
        fontSize: 22,
        color: '#999999',
        fontWeight: '300',
        paddingHorizontal: 8,
    },
});

export default ItemCard;