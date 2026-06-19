import React, { useState, useEffect, createContext, useContext, ReactNode } from 'react';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

// Create context for welcome state
interface WelcomeContextType {
  isWelcomeMode: boolean;
  setIsWelcomeMode: (value: boolean) => void;
  fullName: string;
  setFullName: (value: string) => void;
  refreshSettings: () => Promise<void>;
  isLoading: boolean;
}

export const WelcomeContext = createContext<WelcomeContextType>({
  isWelcomeMode: true,
  setIsWelcomeMode: () => {},
  fullName: '',
  setFullName: () => {},
  refreshSettings: async () => {},
  isLoading: true,
});

export const useWelcome = () => useContext(WelcomeContext);

interface WelcomeProviderProps {
  children: ReactNode;
}

export function WelcomeProvider({ children }: WelcomeProviderProps) {
  const [isWelcomeMode, setIsWelcomeMode] = useState(false);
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
      // On error, don't show welcome screen if we already have a name
      if (!fullName || fullName.trim() === '') {
        setIsWelcomeMode(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshSettings();
  }, []);

  return (
    <WelcomeContext.Provider 
      value={{ 
        isWelcomeMode, 
        setIsWelcomeMode, 
        fullName, 
        setFullName, 
        refreshSettings,
        isLoading 
      }}
    >
      {children}
    </WelcomeContext.Provider>
  );
}
