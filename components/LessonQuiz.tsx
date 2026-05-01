import { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { QuizQuestion } from '../data/types';

const OPENAI_KEY = 'd8a03ae499msh8e6f7d32dcc1359p1844cbjsn35f0cf7c7535';
const OPENAI_URL = 'https://chatgpt-42.p.rapidapi.com/conversationgpt4-2';

interface LessonQuizProps {
  questions: QuizQuestion[];
  color: string;
  visible: boolean;
  onClose: () => void;
  onComplete: (
    correct: number,
    total: number,
    weakSections: WeakSection[],
  ) => void;
  alreadyCompleted?: boolean;
  onNavigateToSection?: (sectionTitle: string) => void;
}

type ActiveQuestion = QuizQuestion & {
  _originalSection: string;
  _retryCount: number;
};

type RetryStatus = 'pending' | 'fixed' | 'still_wrong';

type SectionData = {
  missCount: number;
  retryStatus: RetryStatus;
};

export type WeakSection = {
  sectionTitle: string;
  missCount: number;
  retryStatus: RetryStatus;
};

async function rephraseQuestion(
  original: QuizQuestion,
  language: string,
): Promise<QuizQuestion> {
  const isUk = language === 'uk' || language?.startsWith('uk');

  const prompt = isUk
    ? `Перефразуй це тестове питання та його варіанти відповідей іншими словами, зберігаючи той самий зміст і правильну відповідь.
Правильний індекс відповіді: ${original.correct}
Питання: ${original.question}
Варіанти: ${original.options.join(' | ')}

Відповідай ТІЛЬКИ JSON без будь-яких пояснень і без markdown-блоків у такому форматі:
{"question":"...", "options":["...","...","...","..."], "correct": ${original.correct}}`
    : `Rephrase this quiz question and its answer options in different words, keeping the same meaning and correct answer.
Correct answer index: ${original.correct}
Question: ${original.question}
Options: ${original.options.join(' | ')}

Reply ONLY with JSON, no explanations, no markdown, in this format:
{"question":"...", "options":["...","...","...","..."], "correct": ${original.correct}}`;

  try {
    const response = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-rapidapi-host': 'chatgpt-42.p.rapidapi.com',
        'x-rapidapi-key': OPENAI_KEY,
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: prompt }],
        system_prompt: '',
        temperature: 0.7,
        top_k: 5,
        top_p: 0.9,
        max_tokens: 300,
        web_access: false,
      }),
    });

    const data = await response.json();

    if (!response.ok) return original;

    const text =
      data?.choices?.[0]?.message?.content ||
      data?.result ||
      data?.message ||
      data?.response ||
      data?.text ||
      data?.output ||
      data?.answer ||
      (typeof data === 'string' ? data : '');

    if (!text) return original;

    const clean = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);

    return {
      ...original,
      question: parsed.question ?? original.question,
      options: parsed.options ?? original.options,
      correct: parsed.correct ?? original.correct,
    };
  } catch {
    return original;
  }
}

export default function LessonQuiz({
  questions,
  color,
  visible,
  onClose,
  onComplete,
  alreadyCompleted = false,
  onNavigateToSection,
}: LessonQuizProps) {
  const { t, i18n } = useTranslation();

  const isRetakeRef = useRef<boolean>(alreadyCompleted);

  useEffect(() => {
    if (alreadyCompleted) {
      isRetakeRef.current = true;
    }
  }, [alreadyCompleted]);

  const [queue, setQueue] = useState<ActiveQuestion[]>(() =>
    questions.map((q) => ({
      ...q,
      _originalSection: q.sectionTitle ?? '',
      _retryCount: 0,
    })),
  );
  const queueRef = useRef<ActiveQuestion[]>(
    questions.map((q) => ({
      ...q,
      _originalSection: q.sectionTitle ?? '',
      _retryCount: 0,
    })),
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const weakSectionsMapRef = useRef<Map<string, SectionData>>(new Map());
  const [weakSections, setWeakSections] = useState<WeakSection[]>([]);

  const [finished, setFinished] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [rephrasing, setRephrasing] = useState(false);

  // Стан кастомного Exit Modal
  const [showExitModal, setShowExitModal] = useState(false);
  const [exitIsPractice, setExitIsPractice] = useState(false);

  const analysisTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const current = queue[currentIndex];
  const totalOriginal = questions.length;
  const correctCount = useRef(0);

  const syncWeakSections = () => {
    setWeakSections(
      Array.from(weakSectionsMapRef.current.entries()).map(
        ([sectionTitle, data]) => ({
          sectionTitle,
          missCount: data.missCount,
          retryStatus: data.retryStatus,
        }),
      ),
    );
  };

  const getWeakSectionsArray = (): WeakSection[] =>
    Array.from(weakSectionsMapRef.current.entries()).map(
      ([sectionTitle, data]) => ({
        sectionTitle,
        missCount: data.missCount,
        retryStatus: data.retryStatus,
      }),
    );

  const fireOnComplete = () => {
    if (isRetakeRef.current) return;
    isRetakeRef.current = true;
    onComplete(correctCount.current, totalOriginal, getWeakSectionsArray());
  };

  const handleSelect = (index: number) => {
    if (confirmed || rephrasing) return;
    setSelected(index);
  };

  const handleConfirm = async () => {
    if (selected === null || rephrasing) return;
    setConfirmed(true);

    const isCorrect = selected === current.correct;
    const section = current._originalSection;
    const isRetryQuestion = current._retryCount > 0;

    if (isCorrect) {
      correctCount.current += 1;

      if (isRetryQuestion && section) {
        const existing = weakSectionsMapRef.current.get(section);
        if (existing && existing.retryStatus === 'pending') {
          weakSectionsMapRef.current.set(section, {
            ...existing,
            retryStatus: 'fixed',
          });
          syncWeakSections();
        }
      }
    } else {
      if (section) {
        if (isRetryQuestion) {
          const existing = weakSectionsMapRef.current.get(section);
          if (existing) {
            weakSectionsMapRef.current.set(section, {
              missCount: existing.missCount + 1,
              retryStatus: 'still_wrong',
            });
          }
        } else {
          const existing = weakSectionsMapRef.current.get(section);
          weakSectionsMapRef.current.set(section, {
            missCount: (existing?.missCount ?? 0) + 1,
            retryStatus: 'pending',
          });
        }
        syncWeakSections();
      }

      if (!isRetryQuestion) {
        setRephrasing(true);
        const rephrased = await rephraseQuestion(current, i18n.language);
        setRephrasing(false);

        const retryQuestion: ActiveQuestion = {
          ...rephrased,
          _originalSection: current._originalSection,
          _retryCount: current._retryCount + 1,
        };

        const newQueue = [...queueRef.current, retryQuestion];
        queueRef.current = newQueue;
        setQueue(newQueue);
      }
    }
  };

  const handleNext = () => {
    const nextIndex = currentIndex + 1;

    if (nextIndex >= queueRef.current.length) {
      setFinished(true);

      if (!isRetakeRef.current && weakSectionsMapRef.current.size > 0) {
        setShowAnalysis(true);
      }
    } else {
      setCurrentIndex(nextIndex);
      setSelected(null);
      setConfirmed(false);
    }
  };

  const resetQuiz = () => {
    if (analysisTimerRef.current) {
      clearTimeout(analysisTimerRef.current);
      analysisTimerRef.current = null;
    }

    isRetakeRef.current = true;

    weakSectionsMapRef.current = new Map();
    correctCount.current = 0;
    setWeakSections([]);
    const initial = questions.map((q) => ({
      ...q,
      _originalSection: q.sectionTitle ?? '',
      _retryCount: 0,
    }));
    queueRef.current = initial;
    setQueue(initial);
    setCurrentIndex(0);
    setSelected(null);
    setConfirmed(false);
    setFinished(false);
    setShowAnalysis(false);
    setRephrasing(false);
  };

  // Замінено Alert.alert — відкриваємо кастомний оверлей всередині Modal
  const handleBackdropPress = () => {
    if (finished) {
      fireOnComplete();
      onClose();
      return;
    }
    setExitIsPractice(!!isRetakeRef.current);
    setShowExitModal(true);
  };

  const handleExitCancel = () => {
    setShowExitModal(false);
  };

  const handleExitConfirm = () => {
    setShowExitModal(false);
    resetQuiz();
    onClose();
  };

  const getOptionStyle = (index: number) => {
    if (!confirmed)
      return [
        styles.option,
        selected === index && {
          borderColor: color,
          backgroundColor: color + '12',
        },
      ];
    if (index === current.correct) return [styles.option, styles.optionCorrect];
    if (index === selected && index !== current.correct)
      return [styles.option, styles.optionWrong];
    return styles.option;
  };

  const getOptionTextStyle = (index: number) => {
    if (!confirmed) return styles.optionText;
    if (index === current.correct)
      return [styles.optionText, styles.optionTextCorrect];
    if (index === selected && index !== current.correct)
      return [styles.optionText, styles.optionTextWrong];
    return styles.optionText;
  };

  const getLetterBg = (index: number) => {
    if (!confirmed) return selected === index ? color : color + '20';
    if (index === current.correct) return '#22C55E';
    if (index === selected && index !== current.correct) return '#EF4444';
    return color + '20';
  };

  const getLetterColor = (index: number) => {
    if (!confirmed) return selected === index ? '#fff' : color;
    if (index === current.correct) return '#fff';
    if (index === selected && index !== current.correct) return '#fff';
    return color;
  };

  const getIconType = (index: number): 'correct' | 'wrong' | null => {
    if (!confirmed) return null;
    if (index === current.correct) return 'correct';
    if (index === selected && index !== current.correct) return 'wrong';
    return null;
  };

  const isLastInQueue = currentIndex === queueRef.current.length - 1;
  const isRetryPhase = (current?._retryCount ?? 0) > 0;
  const progressFill = isRetryPhase
    ? 100
    : confirmed
      ? ((currentIndex + 1) / totalOriginal) * 100
      : (currentIndex / totalOriginal) * 100;

  const highPrioritySections = weakSections.filter(
    (ws) => ws.retryStatus === 'still_wrong',
  );
  const lowPrioritySections = weakSections.filter(
    (ws) => ws.retryStatus === 'fixed',
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />

        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={
                currentIndex > 0 && !finished ? undefined : handleBackdropPress
              }
              disabled={currentIndex > 0 && !finished}
            >
              <Text style={[styles.closeBtnText, { color }]}>✕</Text>
            </TouchableOpacity>

            <Text style={[styles.sheetTitle, { color }]}>
              {finished
                ? t('quiz_result_title')
                : isRetryPhase
                  ? t('quiz_retry_phase_title')
                  : isRetakeRef.current
                    ? t('quiz_practice_mode')
                    : t('quiz_title')}
            </Text>

            <View style={styles.headerRight}>
              {!finished && !isRetryPhase && (
                <Text style={[styles.counterText, { color }]}>
                  {currentIndex + 1}/{totalOriginal}
                </Text>
              )}
            </View>
          </View>

          {!finished && (
            <View style={styles.progressBarBg}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    backgroundColor: isRetakeRef.current
                      ? color + '80'
                      : isRetryPhase
                        ? '#F59E0B'
                        : color,
                    width: `${progressFill}%`,
                  },
                ]}
              />
            </View>
          )}

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {finished ? (
              <View style={styles.resultBlock}>
                {isRetakeRef.current && (
                  <View
                    style={[
                      styles.practiceBadge,
                      { borderColor: color, backgroundColor: color + '12' },
                    ]}
                  >
                    <Text style={[styles.practiceBadgeText, { color }]}>
                      {t('quiz_practice_mode')}
                    </Text>
                  </View>
                )}

                <View style={[styles.resultCircle, { borderColor: color }]}>
                  <Text style={[styles.resultScore, { color }]}>
                    {correctCount.current}/{totalOriginal}
                  </Text>
                  <Text style={styles.resultPct}>
                    {Math.round((correctCount.current / totalOriginal) * 100)}%
                  </Text>
                </View>

                <Text style={styles.resultMsg}>
                  {correctCount.current === totalOriginal
                    ? t('quiz_perfect')
                    : correctCount.current / totalOriginal >= 0.7
                      ? t('quiz_good')
                      : t('quiz_tryagain')}
                </Text>

                <View style={styles.retakeWrapper}>
                  <TouchableOpacity
                    style={[styles.retakeBtn, { borderColor: color }]}
                    onPress={resetQuiz}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.retakeBtnText, { color }]}>
                      {t('quiz_retake')}
                    </Text>
                  </TouchableOpacity>
                  <Text style={styles.retakeInfoText}>
                    {t('quiz_retake_info')}
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.doneBtn, { backgroundColor: color }]}
                  onPress={() => {
                    fireOnComplete();
                    onClose();
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.doneBtnText}>{t('quiz_close')}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {current._retryCount > 0 && (
                  <View
                    style={[
                      styles.retryBadge,
                      {
                        backgroundColor: color + '15',
                        borderColor: color + '40',
                      },
                    ]}
                  >
                    <Text style={[styles.retryBadgeText, { color }]}>
                      {t('quiz_retry_badge')}
                    </Text>
                  </View>
                )}

                <Text style={styles.questionText}>{current.question}</Text>

                {rephrasing && (
                  <View style={styles.rephrasingRow}>
                    <ActivityIndicator size="small" color={color} />
                    <Text style={[styles.rephrasingText, { color }]}>
                      {t('quiz_rephrasing')}
                    </Text>
                  </View>
                )}

                <View style={styles.options}>
                  {current.options.map((opt, i) => {
                    const iconType = getIconType(i);
                    return (
                      <TouchableOpacity
                        key={i}
                        style={getOptionStyle(i)}
                        onPress={() => handleSelect(i)}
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
                          {iconType === 'correct' && (
                            <Image
                              source={require('../assets/images/tick.png')}
                              style={styles.optionIcon}
                              resizeMode="contain"
                            />
                          )}
                          {iconType === 'wrong' && (
                            <Image
                              source={require('../assets/images/cross.png')}
                              style={styles.optionIcon}
                              resizeMode="contain"
                            />
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.actionRow}>
                  {!confirmed ? (
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        {
                          backgroundColor:
                            selected !== null ? color : '#E5E7EB',
                        },
                      ]}
                      onPress={handleConfirm}
                      activeOpacity={0.8}
                      disabled={selected === null || rephrasing}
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
                      style={[styles.actionBtn, { backgroundColor: color }]}
                      onPress={handleNext}
                      activeOpacity={0.8}
                      disabled={rephrasing}
                    >
                      {rephrasing ? (
                        <ActivityIndicator color="#fff" />
                      ) : (
                        <Text style={[styles.actionBtnText, { color: '#fff' }]}>
                          {isLastInQueue ? t('quiz_finish') : t('quiz_next')}
                        </Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              </>
            )}
          </ScrollView>
        </View>

        {/* Analysis Overlay */}
        {showAnalysis && (
          <View style={styles.analysisOverlay}>
            <ScrollView
              style={styles.analysisScrollWrap}
              contentContainerStyle={styles.analysisScrollContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.analysisSheet}>
                <Text style={[styles.analysisTitle, { color }]}>
                  {t('quiz_analysis_title')}
                </Text>

                <Text style={styles.analysisIntro}>
                  {t('quiz_analysis_intro')}
                </Text>

                {highPrioritySections.length > 0 && (
                  <>
                    <View style={styles.priorityLabelRow}>
                      <View
                        style={[
                          styles.priorityDot,
                          { backgroundColor: '#EF4444' },
                        ]}
                      />
                      <Text
                        style={[styles.priorityLabelText, { color: '#EF4444' }]}
                      >
                        {t('quiz_priority_high_hint')}
                      </Text>
                    </View>
                    {highPrioritySections.map((ws, i) => (
                      <View
                        key={`high-${i}`}
                        style={[styles.weakSectionItem, styles.weakSectionHigh]}
                      >
                        <Text style={styles.weakSectionTitle}>
                          {ws.sectionTitle}
                        </Text>
                      </View>
                    ))}
                  </>
                )}

                {lowPrioritySections.length > 0 && (
                  <>
                    <View style={styles.priorityLabelRow}>
                      <View
                        style={[
                          styles.priorityDot,
                          { backgroundColor: '#F59E0B' },
                        ]}
                      />
                      <Text
                        style={[styles.priorityLabelText, { color: '#F59E0B' }]}
                      >
                        {t('quiz_priority_low_hint')}
                      </Text>
                    </View>
                    {lowPrioritySections.map((ws, i) => (
                      <View
                        key={`low-${i}`}
                        style={[styles.weakSectionItem, styles.weakSectionLow]}
                      >
                        <Text style={styles.weakSectionTitle}>
                          {ws.sectionTitle}
                        </Text>
                      </View>
                    ))}
                  </>
                )}

                <Text style={styles.analysisAnalyticsHint}>
                  {t('quiz_analysis_analytics_hint')}
                </Text>

                <TouchableOpacity
                  style={[styles.analysisCloseBtn, { backgroundColor: color }]}
                  onPress={() => setShowAnalysis(false)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.analysisCloseBtnText}>
                    {t('quiz_analysis_close')}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        )}

        {/* ─── Кастомний Exit Modal — оверлей всередині основного Modal ──── */}
        {showExitModal && (
          <View style={exitStyles.overlay}>
            <View style={exitStyles.card}>
              <View
                style={[
                  exitStyles.iconCircle,
                  { backgroundColor: color + '18' },
                ]}
              >
                <View
                  style={[
                    exitStyles.iconInner,
                    { backgroundColor: color + '28' },
                  ]}
                >
                  <Text style={[exitStyles.iconText, { color }]}>!</Text>
                </View>
              </View>

              <Text style={exitStyles.title}>
                {exitIsPractice
                  ? t('quiz_exit_practice_title')
                  : t('quiz_exit_title')}
              </Text>

              <Text style={exitStyles.message}>
                {exitIsPractice
                  ? t('quiz_exit_practice_text')
                  : t('quiz_exit_text')}
              </Text>

              <View style={exitStyles.divider} />

              <View style={exitStyles.btnRow}>
                <TouchableOpacity
                  style={[exitStyles.btnCancel, { borderColor: color }]}
                  onPress={handleExitCancel}
                  activeOpacity={0.8}
                >
                  <Text style={[exitStyles.btnCancelText, { color }]}>
                    {exitIsPractice
                      ? t('quiz_exit_practice_cancel')
                      : t('quiz_exit_cancel')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[exitStyles.btnConfirm, { backgroundColor: color }]}
                  onPress={handleExitConfirm}
                  activeOpacity={0.8}
                >
                  <Text style={exitStyles.btnConfirmText}>
                    {exitIsPractice
                      ? t('quiz_exit_practice_confirm')
                      : t('quiz_exit_confirm')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const exitStyles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    zIndex: 999,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  iconInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 26,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F141E',
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 21,
    paddingHorizontal: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    alignSelf: 'stretch',
    marginVertical: 4,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    alignSelf: 'stretch',
  },
  btnCancel: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  btnCancelText: {
    fontSize: 14,
    fontWeight: '700',
  },
  btnConfirm: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  btnConfirmText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '92%',
    paddingBottom: 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
  },
  closeBtnText: { fontSize: 18, fontWeight: '700' },
  sheetTitle: { fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },
  headerRight: { width: 36, alignItems: 'flex-end' },
  counterText: { fontSize: 13, fontWeight: '700' },
  progressBarBg: {
    height: 5,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 20,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressBarFill: { height: 5, borderRadius: 3 },
  scrollArea: { flexGrow: 1 },
  scrollContent: { padding: 20, paddingTop: 12 },
  retryBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  retryBadgeText: { fontSize: 12, fontWeight: '600' },
  practiceBadge: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 7,
    alignSelf: 'center',
    marginBottom: 8,
  },
  practiceBadgeText: { fontSize: 13, fontWeight: '700' },
  questionText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F141E',
    lineHeight: 26,
    marginBottom: 20,
  },
  rephrasingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  rephrasingText: { fontSize: 13, fontWeight: '500' },
  options: { gap: 10, marginBottom: 24 },
  option: {
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    backgroundColor: '#FAFAFA',
  },
  optionCorrect: { borderColor: '#22C55E', backgroundColor: '#F0FDF4' },
  optionWrong: { borderColor: '#EF4444', backgroundColor: '#FEF2F2' },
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
  optionIcon: { width: 20, height: 20 },
  actionRow: { gap: 10 },
  actionBtn: {
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
  },
  actionBtnText: { fontSize: 15, fontWeight: '700' },
  resultBlock: { alignItems: 'center', paddingTop: 16, gap: 16 },
  resultCircle: {
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  resultScore: { fontSize: 32, fontWeight: '800' },
  resultPct: { fontSize: 16, fontWeight: '600', color: '#6B7280' },
  resultMsg: {
    fontSize: 15,
    color: '#374151',
    textAlign: 'center',
    lineHeight: 23,
    paddingHorizontal: 12,
  },
  retakeWrapper: { alignItems: 'center', gap: 6 },
  retakeBtn: {
    paddingVertical: 13,
    paddingHorizontal: 32,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  retakeBtnText: { fontSize: 14, fontWeight: '700' },
  retakeInfoText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  doneBtn: {
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  doneBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  analysisOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  analysisScrollWrap: { width: '100%', flexGrow: 0 },
  analysisScrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 40,
    alignItems: 'center',
  },
  analysisSheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    gap: 10,
  },
  analysisTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 4,
  },
  analysisIntro: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 4,
  },
  priorityLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    marginBottom: 2,
  },
  priorityDot: { width: 8, height: 8, borderRadius: 4 },
  priorityLabelText: { fontSize: 12, fontWeight: '700', flex: 1 },
  weakSectionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 3,
    paddingLeft: 12,
    paddingRight: 10,
    paddingVertical: 10,
    borderRadius: 10,
  },
  weakSectionHigh: { borderLeftColor: '#EF4444', backgroundColor: '#FEF2F2' },
  weakSectionLow: { borderLeftColor: '#F59E0B', backgroundColor: '#FFFBEB' },
  weakSectionContent: { flex: 1 },
  weakSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F141E',
    marginBottom: 2,
  },
  weakSectionHint: { fontSize: 12 },
  arrowIcon: { width: 16, height: 16, resizeMode: 'contain', marginLeft: 8 },
  analysisCloseBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  analysisCloseBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  analysisAnalyticsHint: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
});
