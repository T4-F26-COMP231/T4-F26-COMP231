import React, { Component, useState } from 'react';
import { StyleSheet, Text, View, Image } from "react-native";
import ItemPlaceholder from '../../assets/itemPlaceholder.png';

const ItemCard = (props) => {

    const [item, setItem] = useState(props.item);

    return (
        <View style={styles.itemCard}>
            <Image source={ItemPlaceholder} />
                <View style={styles.title}>
                <Text style={{fontWeight: 'bold'}}>{item.title}</Text>
                <Text>{item.category} - {item.pattern} - {item.fit}</Text>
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
        padding: 8
    },
    title: {
        width: '50%',
        flex: 1,
        flexDirection: 'column',
        padding: 4
    }
});

export default ItemCard;