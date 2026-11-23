import React, { Component, useState } from 'react';
import { StyleSheet, Text, View, Image } from "react-native";
import ItemPlaceholder from '../../assets/itemPlaceholder.png';

const ItemCard = ({ item }) => {
    const displayName = item?.name ?? 'White Oxford Shirt';
    const subtitle = item
        ? [item.category, item.colour].filter(Boolean).map((s) => String(s).toLowerCase()).join(' - ')
        : 'top - white - solid';

    return (
        <View style={styles.itemCard} testID={item ? `outfit-item-${item.id}` : undefined}>
            <Image
                source={item?.photoUrl ? { uri: item.photoUrl } : ItemPlaceholder}
                style={styles.itemImage}
            />
            <View style={styles.title}>
                <Text style={{fontWeight: 'bold'}} numberOfLines={1}>{displayName}</Text>
                <Text numberOfLines={1}>{subtitle}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    itemCard: {
        width: '90%',
        borderBottomWidth: 0.9,
        borderBottomColor: '#DDDDDD',
        flex: 1,
        flexDirection: 'row',
        padding: 8,
        alignItems: 'center',
    },
    itemImage: {
        width: 60,
        height: 60,
        resizeMode: 'contain',
    },
    title: {
        width: '50%',
        flex: 1,
        flexDirection: 'column',
        padding: 4
    }
});

export default ItemCard;