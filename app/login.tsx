import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Dimensions,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { firestore } from '../data/services/firebase';
import sqliteDb from '../database/db';

const { height } = Dimensions.get('window');

export default function LoginScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');

    if (!email || !password) {
      setError(t('fill_all'));
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError(t('invalid_email'));
      return;
    }

    const cleanEmail = email.toLowerCase().trim();

    try {
      // 1. Спробувати знайти локально в SQLite (швидко, без мережі)
      let user = sqliteDb.getFirstSync(
        `SELECT * FROM users WHERE email = ? AND password = ?`,
        [cleanEmail, password],
      );

      // 2. Якщо локально нема — шукати у Firestore (після wipe / інший пристрій)
      if (!user) {
        const q = query(
          collection(firestore, 'users'),
          where('email', '==', cleanEmail),
          where('password', '==', password),
        );
        const snap = await getDocs(q);

        if (!snap.empty) {
          const firestoreUser = snap.docs[0].data();

          // 3. Зберегти локально щоб наступного разу не звертатись до мережі
          sqliteDb.runSync(
            `INSERT OR IGNORE INTO users (username, email, password, created_at) VALUES (?, ?, ?, ?)`,
            [
              firestoreUser.username,
              firestoreUser.email,
              firestoreUser.password,
              firestoreUser.created_at,
            ],
          );

          user = sqliteDb.getFirstSync(
            `SELECT * FROM users WHERE email = ?`,
            [cleanEmail],
          );
        }
      }

      if (user) {
        await AsyncStorage.setItem('user', JSON.stringify(user));
        await AsyncStorage.removeItem('lastRoute');
        router.replace('/(tabs)/home');
      } else {
        setError(t('wrong_credentials'));
      }
    } catch (e) {
      console.error('❌ [Login]:', e);
      setError(t('wrong_credentials'));
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topSection}>
        <View style={styles.circle1} />
        <View style={styles.circle2} />
        <View style={styles.circle3} />
        <View style={styles.logoRow}>
          <Image
            source={require('../assets/images/favicon.png')}
            style={styles.logoIcon}
            resizeMode="contain"
          />
          <Text>
            <Text style={styles.logoWeb}>Web</Text>
            <Text style={styles.logoGuide}>Guide</Text>
          </Text>
        </View>
      </View>

      <View style={styles.formSection}>
        <View style={styles.formContent}>
          <Text style={styles.title}>{t('login')}</Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity onPress={() => setError('')}>
                <Text style={styles.errorClose}>✕</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>{t('email')}</Text>
            <TextInput
              style={styles.input}
              placeholder="email@gmail.com"
              placeholderTextColor="#9CA3AF"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setError('');
              }}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>{t('password')}</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="••••••••"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setError('');
                }}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Image
                  source={require('../assets/images/eye.png')}
                  style={[styles.eyeIcon, { opacity: showPassword ? 1 : 0.4 }]}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.bottom}>
          <TouchableOpacity
            style={styles.btnLogin}
            onPress={handleLogin}
            activeOpacity={0.8}
          >
            <Text style={styles.btnText}>{t('login')}</Text>
          </TouchableOpacity>

          <View style={styles.registerRow}>
            <Text style={styles.registerText}>{t('no_account')}</Text>
            <TouchableOpacity onPress={() => router.push('/register')}>
              <Text style={styles.registerLink}>{t('register')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#6970DF',
  },
  topSection: {
    height: height * 0.38,
    overflow: 'hidden',
    paddingTop: 50,
    paddingHorizontal: 24,
  },
  circle1: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.25)',
    top: -60,
    right: -40,
  },
  circle2: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.18)',
    top: 220,
    right: 60,
  },
  circle3: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.35)',
    top: 10,
    left: -20,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 10,
  },
  logoIcon: {
    width: 28,
    height: 28,
  },
  logoWeb: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2D2A66',
  },
  logoGuide: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  formSection: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 28,
    justifyContent: 'space-between',
  },
  formContent: {
    marginTop: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#0F141E',
    marginBottom: 24,
    textAlign: 'center',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF0F0',
    borderWidth: 1,
    borderColor: '#FFCDD2',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#C62828',
    fontWeight: '500',
  },
  errorClose: {
    fontSize: 14,
    color: '#C62828',
    fontWeight: 'bold',
    paddingHorizontal: 4,
  },
  inputWrapper: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 13,
    color: '#2C374F',
    marginBottom: 6,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    color: '#0F141E',
    backgroundColor: '#F9F9FF',
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eyeBtn: {
    position: 'absolute',
    right: 12,
    padding: 4,
  },
  eyeIcon: {
    width: 22,
    height: 22,
  },
  bottom: {
    paddingBottom: 16,
  },
  btnLogin: {
    backgroundColor: '#6970DF',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  registerText: {
    color: '#2C374F',
    fontSize: 14,
  },
  registerLink: {
    color: '#6970DF',
    fontSize: 14,
    fontWeight: '600',
  },
});