import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Index() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(async () => {
      const lang = await AsyncStorage.getItem('language');
      if (!lang) {
        router.replace('/language');
      } else {
        router.replace('/(tabs)/home');
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#6970DF',
      }}
    >
      <ActivityIndicator size="large" color="#FFFFFF" />
    </View>
  );
}
