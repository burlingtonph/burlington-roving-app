import React from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { BURLINGTON_LOGO_BASE64 } from '../constants/images';

interface HeaderProps {
  title?: string;
}

export default function Header({ title }: HeaderProps) {
  return (
    <View style={styles.container}>
      <Image
        source={{ uri: BURLINGTON_LOGO_BASE64 }}
        style={styles.logo}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  logo: {
    width: 200,
    height: 52,
  },
});
