import React, { useState } from 'react';
import { StyleSheet, Text, View, Image, Pressable, ScrollView } from "react-native";
import  Logo from '../../assets/MyComboLogo.png';
import ItemCard from './ItemCard';
import TodaysRec from './TodaysRec';
import WardrobeSummary from './WardrobeSummary';
import SaveOutfitDialog from './SaveOutfitDialog';

/* To do:
    match style more
    connect user to backend 
*/

const Dashboard = ({ onNavigate, onSaveOutfit }) => {
    const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
    const [regenerateKey, setRegenerateKey] = useState(0);

    const handleSaveOutfit = (name) => {
        setIsSaveDialogOpen(false);
        onSaveOutfit?.(name);
    };

    return (
        <ScrollView>
            <View style={styles.header}>
                <Image source={Logo} style={styles.logoImg} />
                <Text style={styles.username}>Alex Morgan</Text>
            </View>
            <View style={styles.greeting}>
                <Text>Goog morning, Alex</Text>
                <Text>Today's recommendation - Work</Text>                
            </View>
            <TodaysRec key={regenerateKey} />
            <View style={styles.buttonsContainer}>
                <Pressable
                    style={styles.button}
                    onPress={() => setIsSaveDialogOpen(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Save today's outfit"
                >
                    <Text style={styles.buttonText}>Save today's outfit</Text>
                </Pressable>
                <Pressable style={styles.cancelButton} onPress={() => setRegenerateKey(prev => prev + 1)}>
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
            />
        </ScrollView>
    );
}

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
    }
});

export default Dashboard;