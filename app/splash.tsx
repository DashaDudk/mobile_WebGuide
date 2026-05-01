import { useEffect } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SplashScreen() {
  const router = useRouter();

  useEffect(() => {
    const init = async () => {
     // await AsyncStorage.clear(); // ТИМЧАСОВО
      await new Promise((resolve) => setTimeout(resolve, 2500));

      const userStr = await AsyncStorage.getItem('user');
      const lang = await AsyncStorage.getItem('language');
      const lastRoute = await AsyncStorage.getItem('lastRoute');

      if (userStr) {
        const validRoutes = ['/(tabs)/home', '/(drawer)/modules'];
        if (lastRoute && validRoutes.includes(lastRoute)) {
          router.replace(lastRoute as any);
        } else {
          router.replace('/(tabs)/home');
        }
      } else if (!lang) {
        router.replace('/language');
      } else {
        router.replace('/welcome');
      }
    };
    init();
  }, [router]);

  return (
    <View style={styles.container}>
      <View style={styles.circle1} />
      <View style={styles.circle2} />
      <View style={styles.circle3} />
      <View style={styles.logoContainer}>
        <Image
          source={require('../assets/images/favicon.png')}
          style={styles.logoIcon}
          resizeMode="contain"
        />
        <View style={styles.logoTextRow}>
          <Text style={styles.logoWeb}>Web</Text>
          <Text style={styles.logoGuide}>Guide</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#6970DF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  circle1: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(255,255,255,0.1)',
    top: -80,
    right: -80,
  },
  circle2: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(255,255,255,0.08)',
    bottom: -60,
    left: -60,
  },
  circle3: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.12)',
    bottom: 100,
    right: -30,
  },
  logoContainer: {
    alignItems: 'center',
    gap: 16,
  },
  logoIcon: {
    width: 80,
    height: 80,
  },
  logoTextRow: {
    flexDirection: 'row',
  },
  logoWeb: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2D2A66',
  },
  logoGuide: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});
