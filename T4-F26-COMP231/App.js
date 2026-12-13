import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet, Image } from 'react-native';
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
import Icon from './assets/MyComboIcon.png';
import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync();

const SCREENS = {
  home: Dashboard,
  wardrobe: ItemDetails,
  outfits: SavedOutfits,
  account: AccountScreen,
  support: HelpDesk, //HelpDesk merged with Support page. Imports TicketSubmission as a component
  ticketSubmission: TicketSubmission,
  users: UserDirectory,
};

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [homeOutfit, setHomeOutfit] = useState(null);
  const [homeTagFilter, setHomeTagFilter] = useState(null);
  const [homeCondition, setHomeCondition] = useState(null);
  const ActiveScreen = SCREENS[activeTab] ?? UserDirectory;
  const [appReady, setAppReady] = useState(false);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setAppReady(true);
    }, 2000);
  }, []);

  if (!appReady) {
    return (
      <View style={styles.webSplash}>
        <Image source={Icon} style={styles.Icon} resizeMode="contain" />
      </View>
    );
  }
  const screenProps = activeTab === 'home'
    ? {
        savedOutfit: homeOutfit,
        onOutfitChange: setHomeOutfit,
        savedTagFilter: homeTagFilter,
        onTagFilterChange: setHomeTagFilter,
        savedCondition: homeCondition,
        onConditionChange: setHomeCondition,
      }
    : {};

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>

        <View style={styles.content}>
          <ActiveScreen onNavigate={setActiveTab} {...screenProps} />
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
  webSplash: {
      width: '100vw',
      height: '100vh',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#FFFFFF',
    },
    Icon: {
      width: '40%',
      height: '40%',
    },
});

//us256TSK01 - Add a swap button
