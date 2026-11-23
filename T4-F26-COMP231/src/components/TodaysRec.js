import React, { Component, useState, useEffect } from 'react';
import { StyleSheet, Text, View, Image, Pressable, ScrollView } from "react-native";
import  Logo from '../../assets/MyComboLogo.png';
import ItemCard from './ItemCard';
import generateOutfit from '../GenerateOutfit';

const TodaysRec = () => {

    const [user, setUser] =  useState(1);
    const [style, setStyle] = useState('Workwear');
    const [outFit, setOutfit] = useState(generateOutfit(user, style));

    useEffect(() => {
        setOutfit(generateOutfit(user, style));
        console.log(outFit);
    }, []);

    return (
        <View style={style.OutfitCard}>
            <ItemCard item={outFit.Top}/>
            <ItemCard item={outFit.Bottom} />
            <ItemCard item={outFit.Accessory} />
            <ItemCard item={outFit.Footwear} />
        </View>
    );
}

const style = StyleSheet.create({
    OutfitCard: {
        flex: 1,
        flexDirection: 'column',
        alignItems: 'center'
    },
});

export default TodaysRec;