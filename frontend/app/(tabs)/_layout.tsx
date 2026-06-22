import React from 'react';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Platform, Alert } from 'react-native';
import { useWelcome } from '@/src/contexts/WelcomeContext';

export default function TabsLayout() {
  const { isWelcomeMode } = useWelcome();

  const handleTabPress = (e: any, tabName: string) => {
    if (isWelcomeMode && (tabName === 'reports' || tabName === 'settings')) {
      e.preventDefault();
      Alert.alert('Setup Required', 'Please complete the welcome setup first.');
    }
  };

  return (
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
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons 
              name="file-document" 
              size={size} 
              color={isWelcomeMode ? '#D1D5DB' : color} 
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
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons 
              name="cog" 
              size={size} 
              color={isWelcomeMode ? '#D1D5DB' : color} 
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
  );
}
