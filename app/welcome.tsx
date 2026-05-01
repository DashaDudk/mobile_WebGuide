import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

const { width, height } = Dimensions.get('window');

export default function WelcomeScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <View style={styles.circle1} />
      <View style={styles.circle2} />
      <View style={styles.circle3} />

      {/* Лого */}
      <View style={styles.logo}>
        <Image
          source={require('../assets/images/favicon.png')}
          style={styles.logoIcon}
          resizeMode="contain"
        />
        <Text style={styles.logoText}>
          <Text style={styles.logoWeb}>Web</Text>
          <Text style={styles.logoGuide}>Guide</Text>
        </Text>
      </View>

      {/* Ілюстрація */}
      <Image
        source={require('../assets/images/welcome.png')}
        style={styles.illustration}
        resizeMode="contain"
      />

      {/* Текст */}
      <View style={styles.textBlock}>
        <Text style={styles.title}>{t('welcome_title')}</Text>
        <Text style={styles.subtitle}>{t('welcome_subtitle')}</Text>
      </View>

      {/* Кнопки */}
      <View style={styles.buttons}>
        <TouchableOpacity
          style={styles.btnRegister}
          onPress={() => router.push('/register')}
          activeOpacity={0.8}
        >
          <Text style={styles.btnRegisterText}>{t('register')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.btnLogin}
          onPress={() => router.push('/login')}
          activeOpacity={0.8}
        >
          <Text style={styles.btnLoginText}>{t('login')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F0FF',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 50,
    paddingBottom: 40,
    overflow: 'hidden',
  },
  circle1: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(120, 130, 255, 1)',
    top: -100,
    right: -80,
    opacity: 0.15,
  },
  circle2: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(120, 130, 255, 0.8)',
    top: -60,
    left: -60,
    opacity: 0.1,
  },
  circle3: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(170, 140, 255, 0.4)',
    bottom: 150,
    right: -50,
    opacity: 0.3,
  },
  logo: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
  },
  logoIcon: {
    width: 28,
    height: 28,
  },
  logoText: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  logoWeb: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2D2A66',
  },
  logoGuide: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#6970DF',
  },
  illustration: {
    width: width * 0.8,
    height: height * 0.32,
    marginBottom: 16,
  },
  textBlock: {
    alignItems: 'center',
    marginBottom: 32,
    gap: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#0F141E',
    textAlign: 'center',
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 14,
    color: '#2C374F',
    textAlign: 'center',
    lineHeight: 22,
  },
  buttons: {
    width: '100%',
    gap: 12,
    marginTop: 'auto',
  },
  btnRegister: {
    backgroundColor: '#6970DF',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnRegisterText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  btnLogin: {
    backgroundColor: '#F0F0FF',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#6970DF',
  },
  btnLoginText: {
    color: '#6970DF',
    fontSize: 16,
    fontWeight: '600',
  },
});
