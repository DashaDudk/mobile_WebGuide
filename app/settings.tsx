import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import db from '../database/db';
import i18nInstance from '../i18n';

type SettingsItem = {
  icon: any;
  label: string;
  sublabel?: string;
  onPress: () => void;
  danger?: boolean;
};

export default function SettingsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [showResetModal, setShowResetModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);
  const [currentLang, setCurrentLang] = useState(i18nInstance.language || 'uk');
  const [selectedLang, setSelectedLang] = useState(
    i18nInstance.language || 'uk',
  );

  const LANGUAGES = [
    { code: 'uk', label: 'Українська', flag: '🇺🇦' },
    { code: 'en', label: 'English', flag: '🇬🇧' },
  ];

  const handleLanguageChange = async (code: string) => {
    await i18nInstance.changeLanguage(code);
    await AsyncStorage.setItem('language', code);
    setCurrentLang(code);
    setShowLangModal(false);
  };

  const handleResetProgress = async () => {
    const userStr = await AsyncStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      db.runSync(`DELETE FROM progress WHERE user_id = ?`, [user.id]);
      db.runSync(`DELETE FROM quiz_results WHERE user_id = ?`, [user.id]);
      db.runSync(`DELETE FROM quiz_weak_sections WHERE user_id = ?`, [user.id]);
      db.runSync(`DELETE FROM flashcards WHERE user_id = ?`, [user.id]);
      db.runSync(`DELETE FROM learning_activity WHERE user_id = ?`, [user.id]);
      db.runSync(`DELETE FROM notes WHERE user_id = ?`, [user.id]); // ← додай цей рядок
    }
    // скидаємо прогрес усіх міні-ігор
    await AsyncStorage.removeItem('control_the_city_completed');
    await AsyncStorage.removeItem('style_city_completed_levels');
    await AsyncStorage.removeItem('dom_metro_completed_routes');

    setShowResetModal(false);
    setShowSuccessModal(true);
  };

  const SECTIONS: { title: string; items: SettingsItem[] }[] = [
    {
      title: t('settings_general'),
      items: [
        {
          icon: require('../assets/images/world.png'),
          label: t('language'),
          sublabel: t('language_sublabel'),
          onPress: () => {
            setSelectedLang(currentLang);
            setShowLangModal(true);
          },
        },
      ],
    },
    {
      title: t('settings_data'),
      items: [
        {
          icon: require('../assets/images/undo.png'),
          label: t('reset_progress'),
          sublabel: t('reset_progress_sublabel'),
          onPress: () => setShowResetModal(true),
          danger: true,
        },
      ],
    },
    {
      title: t('settings_info'),
      items: [
        {
          icon: require('../assets/images/information.png'),
          label: t('about_app'),
          sublabel: t('about_app_sublabel'),
          onPress: () => router.push('/about' as any),
        },
        {
          icon: require('../assets/images/support.png'),
          label: t('support'),
          sublabel: t('support_sublabel'),
          onPress: () => router.push('/support' as any),
        },
      ],
    },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Image
            source={require('../assets/images/arrow.png')}
            style={styles.backIcon}
            resizeMode="contain"
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('settings')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {SECTIONS.map((section, si) => (
          <View key={si} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.sectionCard}>
              {section.items.map((item, ii) => (
                <TouchableOpacity
                  key={ii}
                  style={[
                    styles.item,
                    ii < section.items.length - 1 && styles.itemBorder,
                  ]}
                  onPress={item.onPress}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.itemIconWrap,
                      item.danger && styles.itemIconDanger,
                    ]}
                  >
                    <Image
                      source={item.icon}
                      style={[
                        styles.itemIcon,
                        { tintColor: item.danger ? '#DF4444' : '#6970DF' },
                      ]}
                      resizeMode="contain"
                    />
                  </View>
                  <View style={styles.itemTexts}>
                    <Text
                      style={[
                        styles.itemLabel,
                        item.danger && styles.itemLabelDanger,
                      ]}
                    >
                      {item.label}
                    </Text>
                    {item.sublabel ? (
                      <Text style={styles.itemSublabel}>{item.sublabel}</Text>
                    ) : null}
                  </View>
                  <Image
                    source={require('../assets/images/arrow.png')}
                    style={styles.chevron}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Модалка вибору мови */}
      <Modal
        visible={showLangModal}
        transparent
        animationType="fade"
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{t('language')}</Text>
            <Text style={styles.modalSubtitle}>{t('language_sublabel')}</Text>
            <View style={styles.langList}>
              {LANGUAGES.map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.langItem,
                    selectedLang === lang.code && styles.langItemActive,
                  ]}
                  onPress={() => setSelectedLang(lang.code)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.langFlag}>{lang.flag}</Text>
                  <Text
                    style={[
                      styles.langLabel,
                      selectedLang === lang.code && styles.langLabelActive,
                    ]}
                  >
                    {lang.label}
                  </Text>
                  {selectedLang === lang.code && (
                    <View style={styles.langCheck}>
                      <Text style={styles.langCheckText}>✓</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalBtnCancel}
                onPress={() => setShowLangModal(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalBtnCancelText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnSelect}
                onPress={() => handleLanguageChange(selectedLang)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalBtnSelectText}>{t('select')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Модалка підтвердження скидання прогресу */}
      <Modal
        visible={showResetModal}
        transparent
        animationType="fade"
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalIconWrap}>
              <Image
                source={require('../assets/images/undo.png')}
                style={styles.modalIcon}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.modalTitle}>
              {t('reset_progress_confirm_title')}
            </Text>
            <Text style={styles.modalSubtitle}>
              {t('reset_progress_confirm_text')}
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalBtnCancel}
                onPress={() => setShowResetModal(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalBtnCancelText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnReset}
                onPress={handleResetProgress}
                activeOpacity={0.8}
              >
                <Text style={styles.modalBtnResetText}>{t('reset')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Модалка успішного скидання */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.successIconWrap}>
              <Image
                source={require('../assets/images/tick.png')}
                style={styles.successIcon}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.modalTitle}>{t('done')}</Text>
            <Text style={styles.modalSubtitle}>
              {t('progress_reset_success')}
            </Text>
            <TouchableOpacity
              style={styles.modalBtnSuccess}
              onPress={() => setShowSuccessModal(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.modalBtnSelectText}>{t('done')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5FF',
  },
  header: {
    backgroundColor: '#6970DF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 48,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    width: 18,
    height: 18,
    tintColor: '#FFFFFF',
    transform: [{ rotate: '180deg' }],
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  content: {
    padding: 20,
    paddingBottom: 100,
    gap: 24,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 4,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  itemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  itemIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F0F0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemIconDanger: {
    backgroundColor: '#FFF0F0',
  },
  itemIcon: {
    width: 20,
    height: 20,
  },
  itemTexts: {
    flex: 1,
  },
  itemLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F141E',
  },
  itemLabelDanger: {
    color: '#DF4444',
  },
  itemSublabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  chevron: {
    width: 16,
    height: 16,
    tintColor: '#D1D5DB',
  },
  langList: {
    width: '100%',
    gap: 8,
    marginBottom: 20,
  },
  langItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#F5F5FF',
    borderWidth: 1.5,
    borderColor: 'transparent',
    gap: 12,
  },
  langItemActive: {
    borderColor: '#6970DF',
    backgroundColor: '#F0F0FF',
  },
  langFlag: {
    fontSize: 22,
  },
  langLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: '#0F141E',
  },
  langLabelActive: {
    color: '#6970DF',
    fontWeight: '700',
  },
  langCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#6970DF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  langCheckText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 28,
    width: '100%',
    alignItems: 'center',
    elevation: 10,
  },
  modalIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(223,68,68,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalIcon: {
    width: 28,
    height: 28,
    tintColor: '#DF4444',
  },
  successIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(105,112,223,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  successIcon: {
    width: 32,
    height: 32,
    tintColor: '#6970DF',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F141E',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalBtnCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#F0F0FF',
    borderWidth: 1.5,
    borderColor: '#6970DF',
  },
  modalBtnCancelText: {
    color: '#6970DF',
    fontSize: 15,
    fontWeight: '600',
  },
  modalBtnSelect: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#6970DF',
  },
  modalBtnSelectText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  modalBtnReset: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#DF4444',
  },
  modalBtnResetText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  modalBtnSuccess: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#6970DF',
  },
});
