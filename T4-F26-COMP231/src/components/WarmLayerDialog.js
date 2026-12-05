import React from 'react';
import {
    Modal,
    View,
    Text,
    Pressable,
    StyleSheet
} from 'react-native';

/**
 * US35 TSK02 – Displays a warm-layer recommendation when the
 * temperature is below 5°C.
 */
const WarmLayerDialog = ({ visible, temperatureC, onClose }) => {
    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View
                    style={styles.dialog}
                    testID="warm-layer-dialog"
                >
                    <Text style={styles.title}>
                        Cold Weather Advisory
                    </Text>

                    <Text style={styles.message}>
                        Today's temperature is {temperatureC}°C.
                        Consider wearing an additional warm layer
                        with your suggested outfit.
                    </Text>

                    <Pressable
                        style={styles.button}
                        onPress={onClose}
                        accessibilityRole="button"
                        testID="close-warm-layer-dialog"
                    >
                        <Text style={styles.buttonText}>OK</Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    dialog: {
        width: '85%',
        maxWidth: 400,
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 24,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333333',
        textAlign: 'center',
        marginBottom: 16,
    },
    message: {
        fontSize: 16,
        color: '#333333',
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 20,
    },
    button: {
        backgroundColor: '#333333',
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default WarmLayerDialog;