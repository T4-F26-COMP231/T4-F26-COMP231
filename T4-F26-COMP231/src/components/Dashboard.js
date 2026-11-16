import React, { Component, useState } from 'react';
import { StyleSheet, Text, View, Image, Pressable } from "react-native";
import  Logo from '../../assets/MyComboLogo.png';
import ItemCard from './ItemCard';

/* To do:
    match style more
    connect user to backend 
*/

const Dashboard = () => {
    return (
        <View>
            <View style={styles.header}>
                <Image source={Logo} style={styles.logoImg} />
                <Text style={styles.username}>Alex Morgan</Text>
            </View>
            <View style={styles.greeting}>
                <Text>Goog morning, Alex</Text>
                <Text>Today's recommendation - Work</Text>                
            </View>
            <View style={styles.reccomended}>
                <ItemCard />
                <ItemCard />
                <ItemCard />
            </View>
            <View style={styles.buttonsContainer}>
                <Pressable style={styles.button}>
                    <Text style={styles.buttonText}>Save today's outfit</Text>
                </Pressable>
                <Pressable style={styles.cancelButton}>
                    <Text style={styles.cancelButtonText}>Replace Suggestion</Text>
                </Pressable>
            </View>
            <View style={styles.linkView}>
                <Text>Wardrobe - 12 Items</Text>
                <Text>Generate Outfit / Saved Outfits</Text>
                <Text>My account - alex.morgan@example.com</Text>
            </View>
        </View>
    );
}

//no ai generated code here boss

const styles = StyleSheet.create({
    container: {
        flexDirection: 'column',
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
    linkView: {
        flexDirection: 'column',
        width: '90%',
        paddingTop: 8,
        color: '#363636',
        fontWeight: 'bold',
        margin: 'auto'
    }
});

export default Dashboard;