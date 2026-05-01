import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  TextInput,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import db from '../database/db';

export default function SupportScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [errorText, setErrorText] = useState('');

  const FAQ = [
    { q: 'support_faq2_q', a: 'support_faq2_a' },
    { q: 'support_faq4_q', a: 'support_faq4_a' },
    { q: 'support_faq5_q', a: 'support_faq5_a' },
  ];

  const handleSend = async () => {
    if (!subject.trim() || !message.trim()) {
      setErrorText(t('support_form_error_text'));
      setShowErrorModal(true);
      return;
    }

    setSending(true);
    try {
      const userStr = await AsyncStorage.getItem('user');
      const userId = userStr ? JSON.parse(userStr).id : null;
      const now = new Date().toISOString();

      db.runSync(
        `INSERT INTO feedback (user_id, subject, message, created_at)
         VALUES (?, ?, ?, ?)`,
        [userId, subject.trim(), message.trim(), now],
      );

      setSubject('');
      setMessage('');
      setShowSuccessModal(true);
    } catch {
      setErrorText(t('support_form_db_error'));
      setShowErrorModal(true);
    } finally {
      setSending(false);
    }
  };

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
        <Text style={styles.headerTitle}>{t('support')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Email картка */}
        <View style={styles.emailCard}>
          <View style={styles.emailIconWrap}>
            <Image
              source={require('../assets/images/support.png')}
              style={styles.emailIcon}
              resizeMode="contain"
            />
          </View>
          <View style={styles.emailTexts}>
            <Text style={styles.emailTitle}>{t('support_email_title')}</Text>
            <Text style={styles.emailAddr}>support@webguide.app</Text>
          </View>
          <View style={styles.emailBtnDisabled}>
            <Text style={styles.emailBtnText}>{t('support_write')}</Text>
          </View>
        </View>

        {/* FAQ */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('support_faq_title')}</Text>
          <View style={styles.faqList}>
            {FAQ.map((item, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.faqItem, i < FAQ.length - 1 && styles.faqBorder]}
                onPress={() => setOpenFaq(openFaq === i ? null : i)}
                activeOpacity={0.7}
              >
                <View style={styles.faqRow}>
                  <Text style={styles.faqQ}>{t(item.q)}</Text>
                  <Image
                    source={require('../assets/images/exit.png')}
                    style={[
                      styles.faqChevronIcon,
                      openFaq === i && styles.faqChevronOpen,
                    ]}
                    resizeMode="contain"
                  />
                </View>
                {openFaq === i && <Text style={styles.faqA}>{t(item.a)}</Text>}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Форма зворотного зв'язку */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('support_form_title')}</Text>
          <Text style={styles.cardSubtitle}>{t('support_form_subtitle')}</Text>

          <View style={styles.inputWrap}>
            <Text style={styles.inputLabel}>{t('support_form_subject')}</Text>
            <TextInput
              style={styles.input}
              placeholder={t('support_form_subject_placeholder')}
              placeholderTextColor="#9CA3AF"
              value={subject}
              onChangeText={setSubject}
            />
          </View>

          <View style={styles.inputWrap}>
            <Text style={styles.inputLabel}>{t('support_form_message')}</Text>
            <TextInput
              style={[styles.input, styles.inputMulti]}
              placeholder={t('support_form_message_placeholder')}
              placeholderTextColor="#9CA3AF"
              value={message}
              onChangeText={setMessage}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          <TouchableOpacity
            style={[styles.sendBtn, sending && styles.sendBtnDisabled]}
            onPress={handleSend}
            activeOpacity={0.8}
            disabled={sending}
          >
            <Text style={styles.sendBtnText}>
              {sending ? t('support_form_sending') : t('support_form_send')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Інфо картка */}
        <View style={styles.infoCard}>
          <Image
            source={require('../assets/images/conversation.png')}
            style={styles.infoIcon}
            resizeMode="contain"
          />
          <Text style={styles.infoText}>{t('support_response_info')}</Text>
        </View>
      </ScrollView>

      {/* Модалка помилки */}
      <Modal
        visible={showErrorModal}
        transparent
        animationType="fade"
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.errorIconWrap}>
              <Image
                source={require('../assets/images/exit.png')}
                style={styles.modalIcon}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.modalTitle}>
              {t('support_form_error_title')}
            </Text>
            <Text style={styles.modalSubtitle}>{errorText}</Text>
            <TouchableOpacity
              style={styles.modalBtnPrimary}
              onPress={() => setShowErrorModal(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.modalBtnPrimaryText}>{t('done')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Модалка успіху */}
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
                style={styles.modalIcon}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.modalTitle}>
              {t('support_form_sent_title')}
            </Text>
            <Text style={styles.modalSubtitle}>
              {t('support_form_sent_text')}
            </Text>
            <TouchableOpacity
              style={styles.modalBtnPrimary}
              onPress={() => setShowSuccessModal(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.modalBtnPrimaryText}>{t('done')}</Text>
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
    gap: 16,
  },
  emailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  emailIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F0F0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emailIcon: {
    width: 22,
    height: 22,
    tintColor: '#6970DF',
  },
  emailTexts: {
    flex: 1,
  },
  emailTitle: {
    fontSize: 13,
    color: '#9CA3AF',
    marginBottom: 2,
  },
  emailAddr: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F141E',
  },
  emailBtnDisabled: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  emailBtnText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    gap: 14,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F141E',
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: -8,
  },
  faqList: {
    gap: 0,
  },
  faqItem: {
    paddingVertical: 14,
  },
  faqBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  faqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  faqQ: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F141E',
    flex: 1,
    lineHeight: 20,
  },
  faqChevronIcon: {
    width: 16,
    height: 16,
    tintColor: '#9CA3AF',
  },
  faqChevronOpen: {
    transform: [{ rotate: '180deg' }],
    tintColor: '#6970DF',
  },
  faqA: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 20,
    marginTop: 8,
  },
  inputWrap: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  input: {
    backgroundColor: '#F5F5FF',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0F141E',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  inputMulti: {
    height: 110,
    paddingTop: 12,
  },
  sendBtn: {
    backgroundColor: '#6970DF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 2,
  },
  sendBtnDisabled: {
    backgroundColor: '#A5A8E8',
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  infoCard: {
    backgroundColor: '#F0F0FF',
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoIcon: {
    width: 28,
    height: 28,
    tintColor: '#6970DF',
    flexShrink: 0,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 19,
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
  errorIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(223,68,68,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  successIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(105,112,223,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalIcon: {
    width: 30,
    height: 30,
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
  modalBtnPrimary: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#6970DF',
  },
  modalBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
