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
import { collection, addDoc, query, where, getDocs } from 'firebase/firestore';
import { firestore } from '../data/services/firebase';
import sqliteDb from '../database/db';

const { height } = Dimensions.get('window');

export default function RegisterScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    setError('');

    if (!username || !email || !password || !confirmPassword) {
      setError(t('fill_all'));
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError(t('invalid_email'));
      return;
    }

    if (password !== confirmPassword) {
      setError(t('passwords_not_match'));
      return;
    }

    if (password.length < 6) {
      setError(t('password_short'));
      return;
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanUsername = username.trim();

    try {
      // 1. Перевірити чи email вже є у Firestore
      const q = query(
        collection(firestore, 'users'),
        where('email', '==', cleanEmail),
      );
      const existing = await getDocs(q);
      if (!existing.empty) {
        setError(t('email_exists'));
        return;
      }

      // 2. Зберегти у Firestore (хмара — доступно з будь-якого пристрою)
      await addDoc(collection(firestore, 'users'), {
        username: cleanUsername,
        email: cleanEmail,
        password,
        created_at: new Date().toISOString(),
      });

      // 3. Зберегти у SQLite (локально — для швидкого доступу без мережі)
      sqliteDb.runSync(
        `INSERT OR IGNORE INTO users (username, email, password) VALUES (?, ?, ?)`,
        [cleanUsername, cleanEmail, password],
      );

      const user = sqliteDb.getFirstSync(
        `SELECT * FROM users WHERE email = ?`,
        [cleanEmail],
      );

      await AsyncStorage.setItem('user', JSON.stringify(user));
      await AsyncStorage.removeItem('lastRoute');
      router.replace('/(tabs)/home');
    } catch (e) {
      console.error('❌ [Register]:', e);
      setError(t('email_exists'));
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
          <Text style={styles.title}>{t('registration')}</Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity onPress={() => setError('')}>
                <Text style={styles.errorClose}>✕</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>{t('username')}</Text>
            <TextInput
              style={styles.input}
              placeholder={t('enter_name')}
              placeholderTextColor="#9CA3AF"
              value={username}
              onChangeText={(v) => {
                setUsername(v);
                setError('');
              }}
            />
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>{t('email')}</Text>
            <TextInput
              style={styles.input}
              placeholder="email@gmail.com"
              placeholderTextColor="#9CA3AF"
              value={email}
              onChangeText={(v) => {
                setEmail(v);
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
                onChangeText={(v) => {
                  setPassword(v);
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

          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>{t('confirm_password')}</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="••••••••"
                placeholderTextColor="#9CA3AF"
                value={confirmPassword}
                onChangeText={(v) => {
                  setConfirmPassword(v);
                  setError('');
                }}
                secureTextEntry={!showConfirm}
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShowConfirm(!showConfirm)}
              >
                <Image
                  source={require('../assets/images/eye.png')}
                  style={[styles.eyeIcon, { opacity: showConfirm ? 1 : 0.4 }]}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.bottom}>
          <TouchableOpacity
            style={styles.btnRegister}
            onPress={handleRegister}
            activeOpacity={0.8}
          >
            <Text style={styles.btnText}>{t('register')}</Text>
          </TouchableOpacity>

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>{t('have_account')}</Text>
            <TouchableOpacity onPress={() => router.push('/login')}>
              <Text style={styles.loginLink}>{t('login')}</Text>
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
    height: height * 0.25,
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
    top: -70,
    left: -50,
  },
  circle2: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.18)',
    top: -30,
    right: -30,
  },
  circle3: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.35)',
    top: 60,
    right: 80,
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
    paddingTop: 24,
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
  btnRegister: {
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
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  loginText: {
    color: '#2C374F',
    fontSize: 14,
  },
  loginLink: {
    color: '#6970DF',
    fontSize: 14,
    fontWeight: '600',
  },
});