// Temporary navigation menu for testing purposes. 
// Will be replaced with a proper navigation menu once the app is fully implemented

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

export default function BottomNavigation({ activeTab, onTabChange }) {
  const tabs = [
    { id: 'home', label: 'Home' },
    { id: 'wardrobe', label: 'Wardrobe' },
    { id: 'outfits', label: 'Outfits' },
    { id: 'account', label: 'Account' },
    { id: 'support', label: 'Support' },
    //{ id: 'users', label: 'Users' },
  ];

  return (
    <View style={styles.container}>
      {tabs.map((tab) => {
        const active = activeTab === tab.id;

        return (
          <TouchableOpacity
            key={tab.id}
            style={styles.tab}
            onPress={() => onTabChange(tab.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text style={[
              styles.tabText,
              active && styles.activeText,
            ]}>
              {tab.label}
            </Text>
            {active && <View style={styles.indicator} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 58,
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#DDDDDD',
    flexDirection: 'row',
    flexShrink: 0,
  },
  tab: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabText: {
    fontSize: 13,
    color: '#777777',
  },
  activeText: {
    color: '#222222',
    fontWeight: '700',
  },
  indicator: {
    width: 45,
    height: 2,
    backgroundColor: '#222222',
    marginTop: 4,
  },
});