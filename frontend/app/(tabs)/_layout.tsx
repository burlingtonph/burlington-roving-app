import React, { useState, useEffect, createContext, useContext } from 'react';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Platform, Alert } from 'react-native';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

// Create context for welcome state
interface WelcomeContextType {
  isWelcomeMode: boolean;
  setIsWelcomeMode: (value: boolean) => void;
  fullName: string;
  setFullName: (value: string) => void;
  refreshSettings: () => Promise<void>;
}

export const WelcomeContext = createContext<WelcomeContextType>({
  isWelcomeMode: true,
  setIsWelcomeMode: () => {},
  fullName: '',
  setFullName: () => {},
  refreshSettings: async () => {},
});

export const useWelcome = () => useContext(WelcomeContext);

export default function TabsLayout() {
  const [isWelcomeMode, setIsWelcomeMode] = useState(true);
  const [fullName, setFullName] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const refreshSettings = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/settings`);
      const data = await response.json();
      const name = data.full_name || '';
      setFullName(name);
      setIsWelcomeMode(!name || name.trim() === '');
    } catch (error) {
      console.error('Error fetching settings:', error);
      setIsWelcomeMode(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshSettings();
  }, []);

  const handleTabPress = (e: any, tabName: string) => {
    if (isWelcomeMode && (tabName === 'reports' || tabName === 'settings')) {
      e.preventDefault();
      Alert.alert('Setup Required', 'Please complete the welcome setup first.');
    }
  };

  return (
    <WelcomeContext.Provider value={{ isWelcomeMode, setIsWelcomeMode, fullName, setFullName, refreshSettings }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: '#F59E0B',
          tabBarInactiveTintColor: '#9CA3AF',
          tabBarStyle: {
            backgroundColor: '#FFFFFF',
            borderTopWidth: 1,
            borderTopColor: '#E5E7EB',
            height: Platform.OS === 'ios' ? 88 : 64,
            paddingBottom: Platform.OS === 'ios' ? 32 : 8,
            paddingTop: 8,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600',
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons name="home" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="reports"
          options={{
            title: 'Reports',
            tabBarIcon: ({ size }) => (
              <MaterialCommunityIcons 
                name="file-document" 
                size={size} 
                color={isWelcomeMode ? '#D1D5DB' : '#9CA3AF'} 
              />
            ),
            tabBarLabelStyle: {
              fontSize: 12,
              fontWeight: '600',
              color: isWelcomeMode ? '#D1D5DB' : undefined,
            },
          }}
          listeners={{
            tabPress: (e) => handleTabPress(e, 'reports'),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            tabBarIcon: ({ size }) => (
              <MaterialCommunityIcons 
                name="cog" 
                size={size} 
                color={isWelcomeMode ? '#D1D5DB' : '#9CA3AF'} 
              />
            ),
            tabBarLabelStyle: {
              fontSize: 12,
              fontWeight: '600',
              color: isWelcomeMode ? '#D1D5DB' : undefined,
            },
          }}
          listeners={{
            tabPress: (e) => handleTabPress(e, 'settings'),
          }}
        />
      </Tabs>
    </WelcomeContext.Provider>
  );
}
