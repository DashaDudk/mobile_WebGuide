import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';

export default function LanguageScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const { i18n } = useTranslation();

  const handleSelect = async () => {
    if (!selected) return;
    await AsyncStorage.setItem('language', selected);
    await i18n.changeLanguage(selected);
    router.replace('/(tabs)/home');
  };

  return (
    <View style={styles.container}>
      <View style={styles.circle1} />
      <View style={styles.circle2} />

      <Image
        source={require('../assets/images/favicon.png')}
        style={styles.globe}
        resizeMode="contain"
      />

      <Text style={styles.title}>Choose language</Text>

      <View style={styles.options}>
        <TouchableOpacity
          style={[styles.option, selected === 'uk' && styles.optionSelected]}
          onPress={() => setSelected('uk')}
          activeOpacity={0.8}
        >
          <Text style={styles.flag}>🇺🇦</Text>
          <Text
            style={[
              styles.optionText,
              selected === 'uk' && styles.optionTextSelected,
            ]}
          >
            Українська
          </Text>
          {selected === 'uk' && <Text style={styles.check}>✓</Text>}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.option, selected === 'en' && styles.optionSelected]}
          onPress={() => setSelected('en')}
          activeOpacity={0.8}
        >
          <Text style={styles.flag}>🇬🇧</Text>
          <Text
            style={[
              styles.optionText,
              selected === 'en' && styles.optionTextSelected,
            ]}
          >
            English
          </Text>
          {selected === 'en' && <Text style={styles.check}>✓</Text>}
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[styles.btnSelect, !selected && styles.btnDisabled]}
        onPress={handleSelect}
        activeOpacity={0.8}
        disabled={!selected}
      >
        <Text style={[styles.btnText, !selected && styles.btnTextDisabled]}>
          Select
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5FF',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 80,
    paddingBottom: 40,
    overflow: 'hidden',
  },
  circle1: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(105, 112, 223, 0.08)',
    top: -80,
    right: -80,
  },
  circle2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(105, 112, 223, 0.06)',
    bottom: 100,
    left: -60,
  },
  globe: {
    width: 120,
    height: 120,
    marginBottom: 24,
    opacity: 0.3,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#0F141E',
    marginBottom: 40,
  },
  options: {
    width: '100%',
    gap: 12,
    flex: 1,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    gap: 12,
  },
  optionSelected: {
    borderColor: '#6970DF',
    backgroundColor: '#F0F0FF',
  },
  flag: {
    fontSize: 28,
  },
  optionText: {
    fontSize: 16,
    color: '#0F141E',
    fontWeight: '500',
    flex: 1,
  },
  optionTextSelected: {
    color: '#6970DF',
    fontWeight: '600',
  },
  check: {
    fontSize: 18,
    color: '#6970DF',
    fontWeight: 'bold',
  },
  btnSelect: {
    width: '100%',
    backgroundColor: '#6970DF',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  btnDisabled: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#9CA3AF',
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  btnTextDisabled: {
    color: '#9CA3AF',
  },
});
