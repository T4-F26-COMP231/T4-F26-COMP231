import React, { Component, useState } from "react";
import { StyleSheet, Text, View, Image, TouchableOpacity, Pressable, ScrollView, Animated } from "react-native";
import { Collapsible } from "react-native-collapsible";
import Accordion from 'react-native-collapsible/Accordion';
import Logo from '../../assets/MyComboLogo.png';
import faq from "../api/faq";

const AnswerCard = ({q}) => {

    const [isOpen, setIsOpen] = useState(false);

    return (
        <View>
            <Pressable onPress={() => setIsOpen(!isOpen)}>
                <Text style={styles.question}>{q.question}</Text>
            </Pressable>
            {isOpen && (
                <Text style={styles.answer}>{q.answer}</Text>
            )}
        </View>
    );
}

const HelpDesk = () => {

    const [activeSection, setActiveSection] = useState([]);
    
    return (
        <View style={styles.container}>
            <ScrollView>
                <View style={styles.header}>
                    <Image source={Logo} style={styles.logoImg} />
                    <Text style={styles.username}>Alex Morgan</Text>
                </View>
                <View style={styles.faqMain}>
                <Text style={styles.h1}>Frequently Asked Questions</Text>
                {faq.categories.map((cat) => 
                    <>
                    <Text style={styles.category}>{cat.title}</Text>
                    {cat.questions.map((q) => 
                        <AnswerCard q={q} />
                    )}
                    </>
                )}
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        margin: 24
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
    faqMain: {

    },
    h1: {
        fontSize: 30,
        fontWeight: 'bold'
    },
    category: {
        fontWeight: 'bold',
        fontSize: 24,
        marginTop: 8
    },
    question: {
        fontWeight: 'bold',
        color: '#363636',
        marginTop: 8
    }
});

export default HelpDesk;