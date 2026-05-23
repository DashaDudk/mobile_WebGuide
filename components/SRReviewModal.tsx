import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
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
import { getSRDueItems, updateSRItem } from '../database/db';

const SR_COLOR = '#6970DF';
export const SR_SNOOZE_KEY = 'sr_snoozed_date';

type SRItem = {
  id: number;
  question_text: string;
  options: string;
  correct_index: number;
  fails_during_sr: number;
  topic_id: string;
};

interface SRReviewModalProps {
  userId: number;
  visible: boolean;
  onClose: () => void;
}

export default function SRReviewModal({
  userId,
  visible,
  onClose,
}: SRReviewModalProps) {
  const { t } = useTranslation();

  const [items, setItems] = useState<SRItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [finished, setFinished] = useState(false);
  const [lastWasCorrect, setLastWasCorrect] = useState<boolean | null>(null);

  const correctCount = useRef(0);
  const totalCount = useRef(0);

  useEffect(() => {
    if (visible && userId) {
      const due = getSRDueItems(userId) as SRItem[];
      setItems(due);
      totalCount.current = due.length;
      setCurrentIndex(0);
      setSelected(null);
      setConfirmed(false);
      setFinished(false);
      setLastWasCorrect(null);
      correctCount.current = 0;
    }
  }, [visible, userId]);

  const current = items[currentIndex];
  const parsedOptions: string[] = current ? JSON.parse(current.options) : [];

  const handleSnooze = async () => {
    const today = new Date().toISOString().slice(0, 10);
    await AsyncStorage.setItem(SR_SNOOZE_KEY, today);
    onClose();
  };

  const handleConfirm = () => {
    if (selected === null || !current) return;
    const isCorrect = selected === current.correct_index;
    setLastWasCorrect(isCorrect);
    setConfirmed(true);
    if (isCorrect) correctCount.current += 1;
    updateSRItem(current.id, isCorrect);
  };

  const handleNext = () => {
    if (currentIndex + 1 >= items.length) {
      setFinished(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelected(null);
      setConfirmed(false);
      setLastWasCorrect(null);
    }
  };

  const getOptionBorderStyle = (index: number) => {
    if (!confirmed)
      return selected === index
        ? { borderColor: SR_COLOR, backgroundColor: SR_COLOR + '12' }
        : {};
    if (index === current.correct_index)
      return { borderColor: '#22C55E', backgroundColor: '#F0FDF4' };
    if (index === selected && index !== current.correct_index)
      return { borderColor: '#EF4444', backgroundColor: '#FEF2F2' };
    return {};
  };

  const getLetterBg = (index: number) => {
    if (!confirmed) return selected === index ? SR_COLOR : SR_COLOR + '20';
    if (index === current.correct_index) return '#22C55E';
    if (index === selected && index !== current.correct_index) return '#EF4444';
    return SR_COLOR + '20';
  };

  const getLetterColor = (index: number) => {
    if (!confirmed) return selected === index ? '#fff' : SR_COLOR;
    if (index === current.correct_index) return '#fff';
    if (index === selected && index !== current.correct_index) return '#fff';
    return SR_COLOR;
  };

  const getOptionTextStyle = (index: number) => {
    if (!confirmed) return styles.optionText;
    if (index === current.correct_index)
      return [styles.optionText, styles.optionTextCorrect];
    if (index === selected && index !== current.correct_index)
      return [styles.optionText, styles.optionTextWrong];
    return styles.optionText;
  };

  const progressPct =
    totalCount.current > 0 ? (currentIndex / totalCount.current) * 100 : 0;

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} />

        <View style={styles.sheet}>
          {/* ── Хедер ── */}
          <View style={styles.header}>
            <View style={[styles.iconCircle, { backgroundColor: SR_COLOR + '18' }]}>
              <Image
                source={require('../assets/images/statistic.png')}
                style={[styles.headerIcon, { tintColor: SR_COLOR }]}
                resizeMode="contain"
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.headerTitle, { color: SR_COLOR }]}>
                {finished ? t('sr_done_title') : t('sr_title')}
              </Text>
              {!finished && (
                <Text style={styles.headerSub}>
                  {currentIndex + 1} / {totalCount.current}
                </Text>
              )}
            </View>

            {!finished && (
              <TouchableOpacity
                onPress={handleSnooze}
                style={styles.snoozeBtn}
                activeOpacity={0.8}
              >
                <Text style={styles.snoozeBtnText}>{t('sr_snooze')}</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* ── Progress bar ── */}
          {!finished && (
            <View style={styles.progressBg}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${progressPct}%`, backgroundColor: SR_COLOR },
                ]}
              />
            </View>
          )}

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {finished ? (
              /* ── Екран завершення ── */
              <View style={styles.resultBlock}>
                <View style={[styles.resultIconWrap, { backgroundColor: SR_COLOR + '15' }]}>
                  <Image
                    source={require('../assets/images/tick.png')}
                    style={[styles.resultIcon, { tintColor: SR_COLOR }]}
                    resizeMode="contain"
                  />
                </View>

                <Text style={styles.resultTitle}>{t('sr_done_title')}</Text>

                <Text style={styles.resultScore}>
                  {correctCount.current}/{totalCount.current}{' '}
                  <Text style={styles.resultScoreSub}>{t('sr_correct_label')}</Text>
                </Text>

                <View
                  style={[
                    styles.hintBox,
                    { backgroundColor: SR_COLOR + '10', borderColor: SR_COLOR + '25' },
                  ]}
                >
                  <Text style={[styles.hintText, { color: SR_COLOR }]}>
                    {t('sr_result_hint')}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={onClose}
                  activeOpacity={0.8}
                >
                  <Text style={styles.closeBtnText}>{t('sr_close')}</Text>
                  <Image
                    source={require('../assets/images/arrow.png')}
                    style={styles.closeBtnIcon}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              </View>
            ) : (
              /* ── Питання ── */
              <>
                {current && current.fails_during_sr > 0 && (
                  <View style={styles.hardBadge}>
                    <Text style={styles.hardBadgeText}>
                      {t('sr_hard_badge')}
                    </Text>
                  </View>
                )}

                <Text style={styles.questionText}>{current?.question_text}</Text>

                <View style={styles.options}>
                  {parsedOptions.map((opt, i) => (
                    <TouchableOpacity
                      key={i}
                      style={[styles.option, getOptionBorderStyle(i)]}
                      onPress={() => !confirmed && setSelected(i)}
                      activeOpacity={confirmed ? 1 : 0.75}
                    >
                      <View style={styles.optionInner}>
                        <View
                          style={[
                            styles.optionLetter,
                            { backgroundColor: getLetterBg(i) },
                          ]}
                        >
                          <Text
                            style={[
                              styles.optionLetterText,
                              { color: getLetterColor(i) },
                            ]}
                          >
                            {['A', 'B', 'C', 'D'][i]}
                          </Text>
                        </View>
                        <Text style={getOptionTextStyle(i)}>{opt}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>

                {confirmed && lastWasCorrect !== null && (
                  <View
                    style={[
                      styles.feedbackBox,
                      lastWasCorrect ? styles.feedbackCorrect : styles.feedbackWrong,
                    ]}
                  >
                    <Text
                      style={[
                        styles.feedbackText,
                        { color: lastWasCorrect ? '#166534' : '#991B1B' },
                      ]}
                    >
                      {lastWasCorrect
                        ? t('sr_feedback_correct')
                        : t('sr_feedback_wrong')}
                    </Text>
                  </View>
                )}

                <View style={styles.actionRow}>
                  {!confirmed ? (
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        {
                          backgroundColor:
                            selected !== null ? SR_COLOR : '#E5E7EB',
                        },
                      ]}
                      onPress={handleConfirm}
                      disabled={selected === null}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.actionBtnText,
                          { color: selected !== null ? '#fff' : '#9CA3AF' },
                        ]}
                      >
                        {t('quiz_confirm')}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: SR_COLOR }]}
                      onPress={handleNext}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.actionBtnText, { color: '#fff' }]}>
                        {currentIndex + 1 >= items.length
                          ? t('quiz_finish')
                          : t('quiz_next')}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '88%',
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
    gap: 12,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIcon: { width: 22, height: 22 },
  headerTitle: { fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },
  headerSub: { fontSize: 12, color: '#9CA3AF', marginTop: 1 },
  snoozeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
  },
  snoozeBtnText: { fontSize: 13, color: '#6B7280', fontWeight: '600' },
  progressBg: {
    height: 5,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 20,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: { height: 5, borderRadius: 3 },
  scroll: { flex: 1 },
  scrollContent: { padding: 20, paddingTop: 12 },

  // ── Результат ──
  resultBlock: {
    alignItems: 'center',
    paddingTop: 20,
    gap: 16,
  },
  resultIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  resultIcon: { width: 38, height: 38 },
  resultTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0F141E',
    textAlign: 'center',
  },
  resultScore: {
    fontSize: 28,
    fontWeight: '800',
    color: SR_COLOR,
  },
  resultScoreSub: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
  },
  hintBox: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginHorizontal: 4,
    alignSelf: 'stretch',
  },
  hintText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    fontWeight: '500',
  },
  closeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: SR_COLOR,
    paddingVertical: 15,
    borderRadius: 16,
    alignSelf: 'stretch',
    elevation: 3,
    shadowColor: SR_COLOR,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  closeBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  closeBtnIcon: { width: 16, height: 16, tintColor: '#FFFFFF' },

  // ── Питання ──
  hardBadge: {
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  hardBadgeText: { fontSize: 12, fontWeight: '600', color: '#DC2626' },
  questionText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F141E',
    lineHeight: 26,
    marginBottom: 20,
  },
  options: { gap: 10, marginBottom: 16 },
  option: {
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    backgroundColor: '#FAFAFA',
  },
  optionInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 10,
  },
  optionLetter: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLetterText: { fontSize: 13, fontWeight: '700' },
  optionText: { flex: 1, fontSize: 14, color: '#374151', lineHeight: 20 },
  optionTextCorrect: { color: '#166534', fontWeight: '600' },
  optionTextWrong: { color: '#991B1B', fontWeight: '600' },
  feedbackBox: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
    borderWidth: 1,
  },
  feedbackCorrect: { backgroundColor: '#F0FDF4', borderColor: '#86EFAC' },
  feedbackWrong: { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' },
  feedbackText: { fontSize: 13, fontWeight: '600', lineHeight: 20 },
  actionRow: { gap: 10 },
  actionBtn: {
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
  },
  actionBtnText: { fontSize: 15, fontWeight: '700' },
});