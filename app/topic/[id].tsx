import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import LessonQuiz from '../../components/LessonQuiz';
import PracticeBlock from '../../components/PracticeBlock';
import db, {
  createProgress,
  recordDailyActivity,
  recordQuizPassed,
  saveQuizResult,
  saveQuizWeakSections,
} from '../../database/db';
import {
  FireLesson,
  FireQuizQuestion,
  FireTopic,
  getLesson,
  getLessonsForTopic,
  getTopic,
  loc,
} from '../../data/services/firebaseService';

const moduleColors: Record<string, string> = {
  html: '#FF694B',
  css: '#7B78E8',
  js: '#D4A800',
};

type LessonDoneModalState = {
  visible: boolean;
  hasNext: boolean;
  nextLessonId: string | null;
};

function convertQuizQuestions(fireQuiz: FireQuizQuestion[], language: string) {
  const l = language.startsWith('uk') ? 'uk' : 'en';
  return fireQuiz.map((q) => ({
    question: l === 'uk' ? q.question_uk : q.question_en,
    options: l === 'uk' ? q.options_uk : q.options_en,
    correct: q.correct,
    sectionTitle: q.sectionTitle,
    rephrased_uk: q.rephrased_uk ?? null,
    rephrased_en: q.rephrased_en ?? null,
  }));
}

function getParam(val: string | string[] | undefined): string | undefined {
  if (Array.isArray(val)) return val[0];
  return val;
}

export default function TopicScreen() {
  const rawParams = useLocalSearchParams<{
    id: string;
    moduleId: string;
    topicId: string;
  }>();

  const id = getParam(rawParams.id);
  const moduleId = getParam(rawParams.moduleId);
  const topicId = getParam(rawParams.topicId);

  const router = useRouter();
  const { t, i18n } = useTranslation();

  const [loading, setLoading] = useState(true);
  const [lesson, setLesson] = useState<FireLesson | null>(null);
  const [parentTopic, setParentTopic] = useState<FireTopic | null>(null);
  const [topicLessons, setTopicLessons] = useState<FireLesson[]>([]);

  const [isCompleted, setIsCompleted] = useState(false);
  const [userId, setUserId] = useState<number | null>(null);
  const [isGuest, setIsGuest] = useState(false);

  const [showNotes, setShowNotes] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [savedNote, setSavedNote] = useState('');

  const [showQuiz, setShowQuiz] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);

  const [lessonDoneModal, setLessonDoneModal] = useState<LessonDoneModalState>({
    visible: false,
    hasNext: false,
    nextLessonId: null,
  });

  const color = moduleColors[moduleId ?? ''] ?? '#6970DF';
  const hasQuiz = !!(lesson?.quiz && lesson.quiz.length > 0);
  const displayTitle = lesson ? loc(lesson, 'title') : '';
  const parentTopicTitle = parentTopic ? loc(parentTopic, 'title') : '';

  const handleBack = () => {
    router.push(`/modules/${moduleId}` as any);
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        if (!moduleId || !topicId || !id) {
          console.warn('TopicScreen: missing params', { moduleId, topicId, id });
          setLoading(false);
          return;
        }

        const fbLesson = await getLesson(moduleId, topicId, id);
        setLesson(fbLesson);

        const fbTopic = await getTopic(moduleId, topicId);
        setParentTopic(fbTopic);

        const fbLessons = await getLessonsForTopic(moduleId, topicId);
        setTopicLessons(fbLessons);

        const userData = await AsyncStorage.getItem('user');
        if (!userData) {
          setIsGuest(true);
          return;
        }
        const u = JSON.parse(userData);
        setUserId(u.id);
        setIsGuest(false);

        const row = db.getFirstSync(
          'SELECT is_completed FROM progress WHERE user_id = ? AND topic_id = ?',
          [u.id, id],
        ) as { is_completed: number } | null;
        if (row) setIsCompleted(row.is_completed === 1);

        const note = db.getFirstSync(
          'SELECT content FROM notes WHERE user_id = ? AND topic_id = ?',
          [u.id, id],
        ) as { content: string } | null;
        if (note) {
          setSavedNote(note.content);
          setNoteText(note.content);
        }

        const quizRow = db.getFirstSync(
          `SELECT topic_id FROM quiz_results WHERE user_id = ? AND topic_id = ? LIMIT 1`,
          [u.id, id],
        ) as { topic_id: string } | null;
        if (quizRow) setQuizCompleted(true);
      } catch (e) {
        console.error('TopicScreen load error:', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, moduleId, topicId]);

  useEffect(() => {
    if (!userId || !moduleId || !id) return;
    const existing = db.getFirstSync(
      'SELECT id FROM progress WHERE user_id = ? AND topic_id = ?',
      [userId, id],
    );
    if (!existing) {
      createProgress(userId, moduleId, id);
    } else {
      db.runSync(
        "UPDATE progress SET last_opened = datetime('now') WHERE user_id = ? AND topic_id = ?",
        [userId, id],
      );
    }
  }, [userId, id, moduleId]);

  const handleSaveNote = () => {
    if (!userId || !id) return;
    const existing = db.getFirstSync(
      'SELECT id FROM notes WHERE user_id = ? AND topic_id = ?',
      [userId, id],
    );
    if (existing) {
      db.runSync(
        "UPDATE notes SET content = ?, updated_at = datetime('now') WHERE user_id = ? AND topic_id = ?",
        [noteText, userId, id],
      );
    } else {
      db.runSync(
        'INSERT INTO notes (user_id, topic_id, content) VALUES (?, ?, ?)',
        [userId, id, noteText],
      );
    }
    setSavedNote(noteText);
    setShowNotes(false);
  };

  const markLessonDone = () => {
    if (!userId || !id) return;
    db.runSync(
      'UPDATE progress SET is_completed = 1 WHERE user_id = ? AND topic_id = ?',
      [userId, id],
    );
    setIsCompleted(true);
    recordDailyActivity(userId);

    const lessonIndex = topicLessons.findIndex((l) => l.id === id);
    const nextLesson = topicLessons[lessonIndex + 1];
    setLessonDoneModal({
      visible: true,
      hasNext: !!nextLesson,
      nextLessonId: nextLesson?.id ?? null,
    });
  };

  const handleMarkCompleted = () => {
    if (!userId) return;
    markLessonDone();
  };

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: 'center', alignItems: 'center' },
        ]}
      >
        <ActivityIndicator size="large" color={color} />
      </View>
    );
  }

  if (!lesson) {
    return (
      <View style={styles.container}>
        <Text style={{ padding: 20 }}>{t('not_found')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={[styles.header, { backgroundColor: color }]}>
        <View style={styles.circle1} />
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
            <Image
              source={require('../../assets/images/arrow-back.png')}
              style={styles.backIcon}
              resizeMode="contain"
            />
          </TouchableOpacity>

          {!isGuest && (
            <TouchableOpacity
              style={styles.notesBtn}
              onPress={() => setShowNotes(true)}
              activeOpacity={0.8}
            >
              <Image
                source={require('../../assets/images/edit.png')}
                style={styles.notesBtnIcon}
                resizeMode="contain"
              />
              <Text style={styles.notesBtnText}>{t('note')}</Text>
            </TouchableOpacity>
          )}
        </View>

        {parentTopicTitle ? (
          <Text style={styles.breadcrumb}>{parentTopicTitle}</Text>
        ) : null}
        <Text style={styles.mainTitle}>{displayTitle}</Text>

        {isCompleted && (
          <View style={styles.completedBadge}>
            <Text style={styles.completedBadgeText}>
              {'✓ ' + t('completed')}
            </Text>
          </View>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {lesson.sections && lesson.sections.length > 0 ? (
          <>
            {lesson.sections.map((section, sIdx) => (
              <View key={sIdx}>
                <Text style={styles.contentHeading}>
                  {loc(section, 'sectionTitle')}
                </Text>

                {section.blocks.map((block, bIdx) => {
                  if (block.type === 'practice') {
                    return (
                      <PracticeBlock
                        key={bIdx}
                        task={loc(block, 'task')}
                        startCode={block.startCode}
                        color={color}
                      />
                    );
                  }
                  if (block.type === 'code') {
                    return (
                      <View key={bIdx} style={styles.codeBlock}>
                        <Text style={styles.codeText}>
                          {loc(block, 'content')}
                        </Text>
                      </View>
                    );
                  }
                  if (block.type === 'heading') {
                    return (
                      <Text key={bIdx} style={styles.contentSubheading}>
                        {loc(block, 'content')}
                      </Text>
                    );
                  }
                  return (
                    <Text key={bIdx} style={styles.contentText}>
                      {loc(block, 'content')}
                    </Text>
                  );
                })}
              </View>
            ))}

            {hasQuiz && !isGuest && (
              <TouchableOpacity
                style={[styles.quizBtn, { backgroundColor: color }]}
                onPress={() => setShowQuiz(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.quizBtnText}>
                  {quizCompleted ? t('quiz_retake') : t('quiz_start')}
                </Text>
              </TouchableOpacity>
            )}

            {hasQuiz && (
              <LessonQuiz
                questions={convertQuizQuestions(lesson.quiz!, i18n.language)}
                color={color}
                visible={showQuiz}
                onClose={() => setShowQuiz(false)}
                alreadyCompleted={quizCompleted}
                topicId={id}
                userId={userId ?? undefined}
                onComplete={(correct, total, weakSections) => {
                  setQuizCompleted(true);
                  setShowQuiz(false);
                  if (userId && id) {
                    saveQuizResult(userId, id, correct, total);
                    saveQuizWeakSections(userId, id, weakSections);
                    recordQuizPassed(userId);
                    markLessonDone();
                  }
                }}
              />
            )}
          </>
        ) : (
          <View style={styles.emptyContent}>
            <Text style={styles.emptyText}>{t('content_coming_soon')}</Text>
          </View>
        )}

        <View style={styles.bottomButtons}>
          {isGuest ? (
            <View style={styles.guestFinishBlock}>
              <Text style={styles.guestFinishText}>
                {t('guest_finish_text')}
              </Text>
              <TouchableOpacity
                style={[styles.completeBtn, { backgroundColor: '#6970DF' }]}
                onPress={() => router.push('/(tabs)/profile' as any)}
                activeOpacity={0.8}
              >
                <Text style={styles.completeBtnText}>{t('login') + ' →'}</Text>
              </TouchableOpacity>
            </View>
          ) : isCompleted ? (
            <View style={styles.alreadyCompleted}>
              <Text style={styles.alreadyCompletedText}>
                {'✓ ' + t('completed')}
              </Text>
            </View>
          ) : !hasQuiz ? (
            <TouchableOpacity
              style={[styles.completeBtn, { backgroundColor: color }]}
              onPress={handleMarkCompleted}
              activeOpacity={0.8}
            >
              <Text style={styles.completeBtnText}>
                {'✓ ' + t('mark_completed')}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* ─── Модал "Урок завершено" ── */}
      <Modal visible={lessonDoneModal.visible} transparent animationType="fade">
        <View style={styles.doneOverlay}>
          <View
            style={[
              styles.doneBox,
              { borderTopColor: color, borderTopWidth: 4 },
            ]}
          >
            <View
              style={[styles.doneIconWrap, { backgroundColor: color + '18' }]}
            >
              <Image
                source={require('../../assets/images/tick.png')}
                style={[styles.doneIcon, { tintColor: color }]}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.doneTitle}>{t('congrats')}</Text>
            <Text style={styles.doneSubtitle}>{t('lesson_done')}</Text>

            <View style={styles.doneButtons}>
              <TouchableOpacity
                style={[styles.doneStayBtn, { borderColor: color }]}
                onPress={() =>
                  setLessonDoneModal({
                    visible: false,
                    hasNext: false,
                    nextLessonId: null,
                  })
                }
                activeOpacity={0.8}
              >
                <Text style={[styles.doneStayText, { color }]}>
                  {t('stay')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.doneNextBtn, { backgroundColor: color }]}
                onPress={() => {
                  setLessonDoneModal({
                    visible: false,
                    hasNext: false,
                    nextLessonId: null,
                  });
                  if (lessonDoneModal.nextLessonId) {
                    router.replace(
                      `/topic/${lessonDoneModal.nextLessonId}?moduleId=${moduleId}&topicId=${topicId}` as any,
                    );
                  } else {
                    handleBack();
                  }
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.doneNextText}>
                  {lessonDoneModal.hasNext
                    ? t('next_lesson')
                    : t('back_to_topic')}
                </Text>
                <Image
                  source={require('../../assets/images/arrow.png')}
                  style={styles.doneArrow}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ─── Нотатки ── */}
      <Modal visible={showNotes} transparent animationType="slide">
        <KeyboardAvoidingView
          style={styles.notesOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableOpacity
            style={styles.notesBackdrop}
            onPress={() => setShowNotes(false)}
            activeOpacity={1}
          />
          <View style={styles.notesSheet}>
            <View style={styles.notesHeader}>
              <View>
                <View style={styles.notesTitleRow}>
                  <Image
                    source={require('../../assets/images/note_lesson.png')}
                    style={styles.notesTitleIcon}
                    resizeMode="contain"
                  />
                  <Text style={styles.notesTitle}>{t('note')}</Text>
                </View>
                <Text style={styles.notesSubtitle} numberOfLines={1}>
                  {displayTitle}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.notesCloseBtn}
                onPress={() => setShowNotes(false)}
              >
                <Text style={styles.notesCloseBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.notesInput}
              value={noteText}
              onChangeText={setNoteText}
              placeholder={t('note_placeholder')}
              placeholderTextColor="#9CA3AF"
              multiline
              textAlignVertical="top"
              autoFocus
            />

            <View style={styles.notesActions}>
              <TouchableOpacity
                style={styles.notesCancelBtn}
                onPress={() => {
                  setNoteText(savedNote);
                  setShowNotes(false);
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.notesCancelText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.notesSaveBtn, { backgroundColor: color }]}
                onPress={handleSaveNote}
                activeOpacity={0.8}
              >
                <Text style={styles.notesSaveText}>{t('save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5FF' },
  header: {
    paddingTop: 52,
    paddingBottom: 20,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  circle1: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.1)',
    top: -60,
    right: -40,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center' },
  backIcon: { width: 22, height: 22, tintColor: '#FFFFFF' },
  notesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 6,
  },
  notesBtnIcon: { width: 14, height: 14, tintColor: '#FFFFFF' },
  notesBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  breadcrumb: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  mainTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 26,
  },
  completedBadge: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  completedBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  scroll: { flex: 1 },
  scrollContent: { padding: 20 },
  contentHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F141E',
    marginTop: 20,
    marginBottom: 8,
  },
  contentSubheading: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 14,
    marginBottom: 6,
  },
  contentText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 23,
    marginBottom: 10,
  },
  codeBlock: {
    backgroundColor: '#1E1E2E',
    borderRadius: 12,
    padding: 14,
    marginVertical: 10,
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 13,
    color: '#A6E3A1',
    lineHeight: 22,
  },
  emptyContent: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 15, color: '#9CA3AF' },
  quizBtn: {
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  quizBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  bottomButtons: { gap: 10, marginTop: 6 },
  guestFinishBlock: {
    backgroundColor: '#F0F0FF',
    borderRadius: 14,
    padding: 16,
    gap: 12,
    borderWidth: 1.5,
    borderColor: '#C7C9F5',
  },
  guestFinishText: {
    fontSize: 13,
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 20,
  },
  completeBtn: { paddingVertical: 16, borderRadius: 14, alignItems: 'center' },
  completeBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  alreadyCompleted: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: '#E8F5E9',
    borderWidth: 1,
    borderColor: '#BFE8C2',
  },
  alreadyCompletedText: {
    color: '#2E7D32',
    fontSize: 14,
    fontWeight: '700',
  },
  doneOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  doneBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 28,
    width: '100%',
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    gap: 8,
  },
  doneIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  doneIcon: { width: 36, height: 36 },
  doneTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0F141E',
    textAlign: 'center',
  },
  doneSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 8,
  },
  doneButtons: { flexDirection: 'row', gap: 12, width: '100%', marginTop: 8 },
  doneStayBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    backgroundColor: 'transparent',
  },
  doneStayText: { fontSize: 14, fontWeight: '600' },
  doneNextBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  doneNextText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  doneArrow: { width: 14, height: 14, tintColor: '#FFFFFF' },
  notesOverlay: { flex: 1, justifyContent: 'flex-end' },
  notesBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  notesSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
    elevation: 20,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  notesTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  notesTitleIcon: { width: 20, height: 20, tintColor: '#6970DF' },
  notesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F141E',
    marginBottom: 2,
  },
  notesSubtitle: { fontSize: 12, color: '#9CA3AF', maxWidth: 240 },
  notesCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notesCloseBtnText: { fontSize: 14, color: '#6B7280', fontWeight: '600' },
  notesInput: {
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    color: '#0F141E',
    backgroundColor: '#F9F9FF',
    height: 160,
    marginBottom: 16,
  },
  notesActions: { flexDirection: 'row', gap: 12 },
  notesCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#F0F0FF',
    borderWidth: 1.5,
    borderColor: '#6970DF',
  },
  notesCancelText: { color: '#6970DF', fontSize: 15, fontWeight: '600' },
  notesSaveBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  notesSaveText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});