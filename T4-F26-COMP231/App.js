import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

import UserDirectory from './src/components/UserDirectory';
import ItemDetails from './src/components/ItemDetails';
import BottomNavigation from './src/components/BottomNavigation';
import AccountScreen from './src/components/AccountScreen';
import Dashboard from './src/components/Dashboard';
import TicketSubmission from './src/components/TicketSubmission';
import SavedOutfits from './src/components/SavedOutfits';
import HelpDesk from './src/components/HelpDesk';
import Support from './src/components/Support';


const SCREENS = {
  home: Dashboard,
  wardrobe: ItemDetails,
  outfits: SavedOutfits,
  account: AccountScreen,
  //support: Support, KEEP THIS COMMENTED OUT - HelpDesk is the new support page
  support: HelpDesk,
  ticketSubmission: TicketSubmission,
  users: UserDirectory,
};

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const ActiveScreen = SCREENS[activeTab] ?? UserDirectory;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>

        <View style={styles.content}>
          <ActiveScreen onNavigate={setActiveTab} />
        </View>

        <View style={styles.navigationContainer}>
          <BottomNavigation
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />
        </View>

        <StatusBar style="dark" />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
    minHeight: 0,
  },
  navigationContainer: {
    flexShrink: 0,
    width: '100%',
    backgroundColor: '#FFFFFF',
  },
});

//us256TSK01 - Add a swap button
