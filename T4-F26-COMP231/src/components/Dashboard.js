import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, Image, Pressable, ScrollView, ActivityIndicator } from "react-native";
import  Logo from '../../assets/MyComboLogo.png';
import ItemCard from './ItemCard';
import TodaysRec from './TodaysRec';
import WardrobeSummary from './WardrobeSummary';
import { fetchDailyOutfit, replaceDailyOutfit } from '../api/dashboard';

/* To do:
    match style more
    connect user to backend 
*/

const Dashboard = ({ onNavigate, userId = 1 }) => {
    const [outfit, setOutfit] = useState(null);
    const [loading, setLoading] = useState(true);
    const [replacing, setReplacing] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        let active = true;
        setLoading(true);
        fetchDailyOutfit({ userId })
            .then((data) => {
                if (active) {
                    setOutfit(data);
                }
            })
            .catch((err) => {
                if (active) {
                    setError(err.message);
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [userId]);

    const handleReplace = async () => {
        if (replacing) return;
        setReplacing(true);
        setError(null);
        try {
            const newOutfit = await replaceDailyOutfit({ userId });
            setOutfit(newOutfit);
        } catch (err) {
            setError(err.message);
        } finally {
            setReplacing(false);
        }
    };

    const items = outfit?.items ?? [];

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
            <View style={styles.reccomended} testID="daily-outfit-container">
                {loading && !outfit ? (
                    <ActivityIndicator style={{ padding: 24 }} />
                ) : items.length > 0 ? (
                    items.map((item) => (
                        <ItemCard key={item.id} item={item} />
                    ))
                ) : (
                    <>
                        <ItemCard />
                        <ItemCard />
                        <ItemCard />
                    </>
                )}
            </View>
            {error && (
                <Text style={styles.errorText}>{error}</Text>
            )}
            <View style={styles.buttonsContainer}>
                <Pressable style={styles.button}>
                    <Text style={styles.buttonText}>Save today's outfit</Text>
                </Pressable>
                <Pressable
                    style={({ pressed }) => [
                        styles.cancelButton,
                        pressed && !replacing && styles.cancelButtonPressed,
                        replacing && styles.buttonDisabled,
                    ]}
                    onPress={handleReplace}
                    disabled={replacing}
                    accessibilityRole="button"
                    accessibilityLabel="Replace Suggestion"
                    testID="replace-outfit-button"
                >
                    {replacing ? (
                        <ActivityIndicator color="#363636" size="small" />
                    ) : (
                        <Text style={styles.cancelButtonText}>Replace Suggestion</Text>
                    )}
                </Pressable>
            </View>
            {/* US02 TSK02 – wardrobe summary and account shortcut */}
            <WardrobeSummary onNavigate={onNavigate} />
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
    errorText: {
        color: '#B42318',
        textAlign: 'center',
        marginTop: 8,
        paddingHorizontal: 16,
    },
});

export default Dashboard;