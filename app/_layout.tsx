import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initDatabase } from '../database/db';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initI18n } from '../i18n';

// Прибираємо deprecated warnings від @react-native-firebase
if (__DEV__) {
  const originalWarn = console.warn;
  console.warn = (...args: any[]) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('rnfirebase.io/migrating-to-v22')
    ) {
      return;
    }
    originalWarn(...args);
  };
}

const BG_COLOR = '#F5F5FF';

export default function RootLayout() {
  useEffect(() => {
    const setup = async () => {
      initDatabase();
      const lang = await AsyncStorage.getItem('language');
      await initI18n(lang || 'uk');
    };
    setup();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: BG_COLOR }}>
      <StatusBar style="auto" backgroundColor={BG_COLOR} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: BG_COLOR },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="splash" />
        <Stack.Screen name="language" />
        <Stack.Screen name="welcome" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </GestureHandlerRootView>
  );
}
