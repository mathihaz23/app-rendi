import 'react-native-gesture-handler';
import React from 'react';
import { useColorScheme } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { ThemeProvider } from 'react-native-elements';
import { StatusBar } from 'expo-status-bar';
import FlashMessage from 'react-native-flash-message';
import AppNavigator from './src/navigation/AppNavigator';
import AuthProvider from './src/hooks/AuthContext';
import lightTheme, { getTheme } from './src/config/theme';

export default function App() {
  const scheme = useColorScheme();
  const theme = getTheme(scheme);

  const navTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: '#FFFFFF',
      text: theme.colors.black,
      border: theme.colors.grey1,
    },
  };

  return (
    <AuthProvider>
      <ThemeProvider theme={theme}>
        <NavigationContainer theme={navTheme}>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <AppNavigator />
          <FlashMessage position="top" />
        </NavigationContainer>
      </ThemeProvider>
    </AuthProvider>
  );
}