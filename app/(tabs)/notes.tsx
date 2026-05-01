import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import db from '../../database/db';
import {
  getLessonsForTopic,
  getTopics,
} from '../../data/services/firebaseService';

const MODULE_COLORS: Record<string, string> = {
  html: '#FF694B',
  css: '#7B78E8',
  js: '#D4A800',
};

const MODULES = ['html', 'css', 'js'];

type Note = {
  id: number;
  topic_id: string;
  content: string;
  created_at: string;
  updated_at: string;
};

type FlatLesson = {
  id: string;
  title: string;
  topicId: string;
  moduleId: string;
};

type FlatTopic = {
  id: string;
  title: string;
  moduleId: string;
};

export default function NotesScreen() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [editNote, setEditNote] = useState<Note | null>(null);
  const [editText, setEditText] = useState('');
  const [userId, setUserId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [activeModules, setActiveModules] = useState<string[]>([]);
  const { t, i18n } = useTranslation();

  const [menuVisible, setMenuVisible] = useState(false);
  const [createVisible, setCreateVisible] = useState(false);
  const [newModule, setNewModule] = useState<string>('html');
  const [newTopicId, setNewTopicId] = useState<string>('');
  const [newLessonId, setNewLessonId] = useState<string>('');
  const [newContent, setNewContent] = useState('');

  const [allTopics, setAllTopics] = useState<FlatTopic[]>([]);
  const [allLessons, setAllLessons] = useState<FlatLesson[]>([]);

  const lang = i18n.language.startsWith('uk') ? 'uk' : 'en';

  useEffect(() => {
    const loadFirebase = async () => {
      try {
        const flatTopics: FlatTopic[] = [];
        const flatLessons: FlatLesson[] = [];

        for (const moduleId of MODULES) {
          const topics = await getTopics(moduleId);
          for (const topic of topics) {
            flatTopics.push({
              id: topic.id,
              title: lang === 'uk' ? topic.title_uk : topic.title_en,
              moduleId,
            });
            const lessons = await getLessonsForTopic(moduleId, topic.id);
            for (const lesson of lessons) {
              flatLessons.push({
                id: lesson.id,
                title: lang === 'uk' ? lesson.title_uk : lesson.title_en,
                topicId: topic.id,
                moduleId,
              });
            }
          }
        }

        setAllTopics(flatTopics);
        setAllLessons(flatLessons);
      } catch (e) {
        console.error('Notes Firebase load error:', e);
      }
    };
    loadFirebase();
  }, [lang]);

  const moduleTopics = useMemo(
    () => allTopics.filter((tp) => tp.moduleId === newModule),
    [allTopics, newModule],
  );

  const topicLessons = useMemo(
    () => (newTopicId ? allLessons.filter((l) => l.topicId === newTopicId) : []),
    [allLessons, newTopicId],
  );

  const toggleModule = (mod: string) => {
    setActiveModules((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod],
    );
  };

  const loadNotes = async () => {
    const userStr = await AsyncStorage.getItem('user');
    if (!userStr) return;
    const u = JSON.parse(userStr);
    setUserId(u.id);
    const rows = db.getAllSync(
      `SELECT * FROM notes WHERE user_id = ? ORDER BY updated_at DESC`,
      [u.id],
    ) as Note[];
    setNotes(rows);
  };

  useFocusEffect(
    useCallback(() => {
      loadNotes();
    }, []),
  );

  const getLessonTitle = useCallback(
    (topicId: string) => {
      const lesson = allLessons.find((l) => l.id === topicId);
      if (lesson) return lesson.title;
      const topic = allTopics.find((tp) => tp.id === topicId);
      return topic?.title ?? topicId;
    },
    [allLessons, allTopics],
  );

  const getModuleColor = useCallback(
    (topicId: string) => {
      const lesson = allLessons.find((l) => l.id === topicId);
      if (lesson) return MODULE_COLORS[lesson.moduleId] ?? '#6970DF';
      const topic = allTopics.find((tp) => tp.id === topicId);
      return MODULE_COLORS[topic?.moduleId ?? 'html'] ?? '#6970DF';
    },
    [allLessons, allTopics],
  );

  const getModuleName = useCallback(
    (topicId: string) => {
      const lesson = allLessons.find((l) => l.id === topicId);
      if (lesson) return lesson.moduleId;
      const topic = allTopics.find((tp) => tp.id === topicId);
      return topic?.moduleId ?? 'html';
    },
    [allLessons, allTopics],
  );

  const filteredNotes = useMemo(() => {
    return notes.filter((note) => {
      const matchSearch =
        search.trim() === '' ||
        note.content.toLowerCase().includes(search.toLowerCase()) ||
        getLessonTitle(note.topic_id).toLowerCase().includes(search.toLowerCase());
      const moduleName = getModuleName(note.topic_id);
      const matchModule =
        activeModules.length === 0 || activeModules.includes(moduleName);
      return matchSearch && matchModule;
    });
  }, [notes, search, activeModules, getLessonTitle, getModuleName]);

  const handleSave = () => {
    if (!editNote || !userId) return;
    db.runSync(
      `UPDATE notes SET content = ?, updated_at = datetime('now') WHERE id = ?`,
      [editText, editNote.id],
    );
    setNotes((prev) =>
      prev.map((n) =>
        n.id === editNote.id
          ? { ...n, content: editText, updated_at: new Date().toISOString() }
          : n,
      ),
    );
    setEditNote(null);
  };

  const handleDelete = (noteId: number) => {
    Alert.alert(t('notes_delete_title'), t('notes_delete_text'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          db.runSync(`DELETE FROM notes WHERE id = ?`, [noteId]);
          setNotes((prev) => prev.filter((n) => n.id !== noteId));
        },
      },
    ]);
  };

  const openCreate = () => {
    setMenuVisible(false);
    setNewModule('html');
    setNewTopicId('');
    setNewLessonId('');
    setNewContent('');
    setCreateVisible(true);
  };

  const handleCreate = () => {
    if (!userId) return;
    if (!newContent.trim()) {
      Alert.alert(t('notes_create_title'), t('notes_create_content_required'));
      return;
    }
    const topicId = newLessonId || newTopicId || newModule;
    db.runSync(
      `INSERT INTO notes (user_id, topic_id, content, created_at, updated_at)
       VALUES (?, ?, ?, datetime('now'), datetime('now'))`,
      [userId, topicId, newContent.trim()],
    );
    const newRows = db.getAllSync(
      `SELECT * FROM notes WHERE user_id = ? ORDER BY updated_at DESC`,
      [userId],
    ) as Note[];
    setNotes(newRows);
    setCreateVisible(false);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('uk-UA', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const isEdited = (note: Note) => {
    const created = new Date(note.created_at).getTime();
    const updated = new Date(note.updated_at).getTime();
    return Math.abs(updated - created) > 5000;
  };

  const notesCountLabel = () => {
    if (notes.length === 0) return t('notes_empty_subtitle');
    if (notes.length === 1) return `1 ${t('notes_count_one')}`;
    if (notes.length < 5) return `${notes.length} ${t('notes_count_few')}`;
    return `${notes.length} ${t('notes_count_many')}`;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.circle1} />
        <View style={styles.circle2} />
        <View style={styles.headerTopRow}>
          <View style={styles.headerTitleRow}>
            <Image
              source={require('../../assets/images/note_lesson.png')}
              style={styles.headerTitleIcon}
              resizeMode="contain"
            />
            <Text style={styles.headerTitle}>{t('notes')}</Text>
          </View>
          <TouchableOpacity
            style={styles.menuBtn}
            onPress={() => setMenuVisible(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.menuBtnText}>⋮</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.headerSubtitle}>{notesCountLabel()}</Text>
      </View>

      {/* Пошук + фільтри */}
      <View style={styles.filterBar}>
        <View style={styles.searchRow}>
          <Image
            source={require('../../assets/images/search.png')}
            style={styles.searchIcon}
            resizeMode="contain"
          />
          <TextInput
            style={styles.searchInput}
            placeholder={t('search') ?? 'Пошук...'}
            placeholderTextColor="#9CA3AF"
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.searchClear}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.checkboxRow}>
          {MODULES.map((mod) => {
            const active = activeModules.includes(mod);
            const color = MODULE_COLORS[mod];
            return (
              <TouchableOpacity
                key={mod}
                style={[
                  styles.checkbox,
                  active
                    ? { backgroundColor: color, borderColor: color }
                    : { borderColor: color },
                ]}
                onPress={() => toggleModule(mod)}
                activeOpacity={0.75}
              >
                {active && (
                  <View style={styles.checkMark}>
                    <Text style={styles.checkMarkText}>✓</Text>
                  </View>
                )}
                <Text
                  style={[
                    styles.checkboxLabel,
                    { color: active ? '#fff' : color },
                  ]}
                >
                  {mod.toUpperCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {filteredNotes.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Image
            source={require('../../assets/images/note_lesson.png')}
            style={styles.emptyIcon}
            resizeMode="contain"
          />
          <Text style={styles.emptyTitle}>
            {notes.length === 0
              ? t('notes_empty_title')
              : t('notes_no_results')}
          </Text>
          <Text style={styles.emptyText}>
            {notes.length === 0
              ? t('notes_empty_text')
              : t('notes_no_results_text')}
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {filteredNotes.map((note) => {
            const color = getModuleColor(note.topic_id);
            const moduleName = getModuleName(note.topic_id);
            const lessonTitle = getLessonTitle(note.topic_id);
            const edited = isEdited(note);

            return (
              <View key={note.id} style={styles.noteCard}>
                <View style={[styles.noteAccent, { backgroundColor: color }]} />
                <View style={styles.noteContent}>
                  <View style={styles.noteTopRow}>
                    <View
                      style={[
                        styles.moduleBadge,
                        { backgroundColor: color + '20' },
                      ]}
                    >
                      <Text style={[styles.moduleBadgeText, { color }]}>
                        {moduleName.toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.datesCol}>
                      <View style={styles.dateRow}>
                        <Image
                          source={require('../../assets/images/created-time.png')}
                          style={styles.dateIcon}
                          resizeMode="contain"
                        />
                        <Text style={styles.noteDate}>
                          {formatDate(note.created_at)}
                        </Text>
                      </View>
                      {edited && (
                        <View style={styles.dateRow}>
                          <Image
                            source={require('../../assets/images/edit-text.png')}
                            style={[styles.dateIcon, { tintColor: '#6970DF' }]}
                            resizeMode="contain"
                          />
                          <Text style={[styles.noteDate, styles.editedDate]}>
                            {formatDate(note.updated_at)}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <Text style={styles.noteLessonTitle} numberOfLines={1}>
                    {lessonTitle}
                  </Text>

                  <Text style={styles.noteText} numberOfLines={4}>
                    {note.content}
                  </Text>

                  <View style={styles.noteActions}>
                    <TouchableOpacity
                      style={styles.noteEditBtn}
                      onPress={() => {
                        setEditNote(note);
                        setEditText(note.content);
                      }}
                      activeOpacity={0.7}
                    >
                      <Image
                        source={require('../../assets/images/edit.png')}
                        style={[
                          styles.noteActionIcon,
                          { tintColor: '#6970DF' },
                        ]}
                        resizeMode="contain"
                      />
                      <Text style={styles.noteEditText}>{t('edit')}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.noteDeleteBtn}
                      onPress={() => handleDelete(note.id)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.noteDeleteText}>{t('delete')}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}
          <View style={{ height: 100 }} />
        </ScrollView>
      )}

      {/* Модалка редагування */}
      <Modal visible={!!editNote} transparent animationType="slide">
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            onPress={() => setEditNote(null)}
            activeOpacity={1}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{t('notes_edit_title')}</Text>
                {editNote && (
                  <Text style={styles.modalSubtitle} numberOfLines={1}>
                    {getLessonTitle(editNote.topic_id)}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setEditNote(null)}
              >
                <Text style={styles.modalCloseBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalInput}
              value={editText}
              onChangeText={setEditText}
              multiline
              textAlignVertical="top"
              autoFocus
              placeholder={t('note_placeholder')}
              placeholderTextColor="#9CA3AF"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditNote(null)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalCancelText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSave}
                activeOpacity={0.8}
              >
                <Text style={styles.modalSaveText}>{t('save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Меню три крапки */}
      <Modal visible={menuVisible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.menuBackdrop}
          onPress={() => setMenuVisible(false)}
          activeOpacity={1}
        >
          <View style={styles.menuSheet}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={openCreate}
              activeOpacity={0.7}
            >
              <View
                style={[styles.menuItemIcon, { backgroundColor: '#6970DF20' }]}
              >
                <Text style={styles.menuItemEmoji}>✏️</Text>
              </View>
              <Text style={styles.menuItemText}>{t('notes_menu_create')}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Модалка "Створити нотатку" */}
      <Modal visible={createVisible} transparent animationType="slide">
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            onPress={() => setCreateVisible(false)}
            activeOpacity={1}
          />
          <View style={[styles.modalSheet, { maxHeight: '85%' }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{t('notes_create_title')}</Text>
                <Text style={styles.modalSubtitle}>
                  {t('notes_create_subtitle')}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setCreateVisible(false)}
              >
                <Text style={styles.modalCloseBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Вибір модуля */}
              <Text style={styles.fieldLabel}>
                {t('notes_field_module')}
                <Text style={styles.fieldRequired}> *</Text>
              </Text>
              <View style={styles.moduleRow}>
                {MODULES.map((mod) => {
                  const active = newModule === mod;
                  const color = MODULE_COLORS[mod];
                  return (
                    <TouchableOpacity
                      key={mod}
                      style={[
                        styles.moduleChip,
                        active
                          ? { backgroundColor: color, borderColor: color }
                          : { borderColor: color },
                      ]}
                      onPress={() => {
                        setNewModule(mod);
                        setNewTopicId('');
                        setNewLessonId('');
                      }}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.moduleChipText,
                          { color: active ? '#fff' : color },
                        ]}
                      >
                        {mod.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Вибір теми */}
              <Text style={styles.fieldLabel}>
                {t('notes_field_topic')}
                <Text style={styles.fieldOptional}> ({t('optional')})</Text>
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.chipScroll}
                contentContainerStyle={{ gap: 8, paddingHorizontal: 2 }}
              >
                <TouchableOpacity
                  style={[
                    styles.topicChip,
                    !newTopicId && styles.topicChipActive,
                  ]}
                  onPress={() => {
                    setNewTopicId('');
                    setNewLessonId('');
                  }}
                >
                  <Text
                    style={[
                      styles.topicChipText,
                      !newTopicId && styles.topicChipTextActive,
                    ]}
                  >
                    {t('notes_topic_any')}
                  </Text>
                </TouchableOpacity>
                {moduleTopics.map((tp) => (
                  <TouchableOpacity
                    key={tp.id}
                    style={[
                      styles.topicChip,
                      newTopicId === tp.id && styles.topicChipActive,
                    ]}
                    onPress={() => {
                      setNewTopicId(tp.id);
                      setNewLessonId('');
                    }}
                  >
                    <Text
                      style={[
                        styles.topicChipText,
                        newTopicId === tp.id && styles.topicChipTextActive,
                      ]}
                    >
                      {tp.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Вибір уроку */}
              {newTopicId !== '' && topicLessons.length > 0 && (
                <>
                  <Text style={styles.fieldLabel}>
                    {t('notes_field_lesson')}
                    <Text style={styles.fieldOptional}> ({t('optional')})</Text>
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.chipScroll}
                    contentContainerStyle={{ gap: 8, paddingHorizontal: 2 }}
                  >
                    <TouchableOpacity
                      style={[
                        styles.topicChip,
                        !newLessonId && styles.topicChipActive,
                      ]}
                      onPress={() => setNewLessonId('')}
                    >
                      <Text
                        style={[
                          styles.topicChipText,
                          !newLessonId && styles.topicChipTextActive,
                        ]}
                      >
                        {t('notes_topic_any')}
                      </Text>
                    </TouchableOpacity>
                    {topicLessons.map((l) => (
                      <TouchableOpacity
                        key={l.id}
                        style={[
                          styles.topicChip,
                          newLessonId === l.id && styles.topicChipActive,
                        ]}
                        onPress={() => setNewLessonId(l.id)}
                      >
                        <Text
                          style={[
                            styles.topicChipText,
                            newLessonId === l.id && styles.topicChipTextActive,
                          ]}
                        >
                          {l.title}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </>
              )}

              {/* Текст нотатки */}
              <Text style={styles.fieldLabel}>
                {t('notes_field_content')}
                <Text style={styles.fieldRequired}> *</Text>
              </Text>
              <TextInput
                style={[styles.modalInput, { marginBottom: 0 }]}
                value={newContent}
                onChangeText={setNewContent}
                multiline
                textAlignVertical="top"
                placeholder={t('note_placeholder')}
                placeholderTextColor="#9CA3AF"
              />

              <View style={[styles.modalActions, { marginTop: 16 }]}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setCreateVisible(false)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalCancelText}>{t('cancel')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalSaveBtn}
                  onPress={handleCreate}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalSaveText}>
                    {t('notes_create_btn')}
                  </Text>
                </TouchableOpacity>
              </View>
              <View style={{ height: 24 }} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5FF' },
  header: {
    backgroundColor: '#6970DF',
    paddingTop: 56,
    paddingBottom: 20,
    paddingHorizontal: 24,
    overflow: 'hidden',
  },
  circle1: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -60,
    right: -40,
  },
  circle2: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.06)',
    bottom: -50,
    left: 20,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerTitleIcon: { width: 28, height: 28, tintColor: '#FFFFFF' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.75)' },
  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBtnText: {
    fontSize: 22,
    color: '#FFFFFF',
    fontWeight: '700',
    lineHeight: 26,
  },
  filterBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 38,
    gap: 8,
  },
  searchIcon: { width: 15, height: 15, tintColor: '#9CA3AF' },
  searchInput: { flex: 1, fontSize: 14, color: '#0F141E' },
  searchClear: { fontSize: 13, color: '#9CA3AF', paddingHorizontal: 4 },
  checkboxRow: { flexDirection: 'row', gap: 8 },
  checkbox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  checkMark: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMarkText: { fontSize: 9, color: '#fff', fontWeight: '700' },
  checkboxLabel: { fontSize: 12, fontWeight: '700' },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyIcon: { width: 56, height: 56, marginBottom: 16, tintColor: '#D1D5DB' },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F141E',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 22,
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
  noteCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    flexDirection: 'row',
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  noteAccent: { width: 4 },
  noteContent: { flex: 1, padding: 14 },
  noteTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  moduleBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  moduleBadgeText: { fontSize: 11, fontWeight: '700' },
  datesCol: { alignItems: 'flex-end', gap: 2 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  dateIcon: { width: 11, height: 11, tintColor: '#9CA3AF' },
  noteDate: { fontSize: 10, color: '#9CA3AF' },
  editedDate: { color: '#6970DF' },
  noteLessonTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F141E',
    marginBottom: 6,
  },
  noteText: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  noteActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  noteEditBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  noteActionIcon: { width: 14, height: 14 },
  noteEditText: { fontSize: 12, color: '#6970DF', fontWeight: '600' },
  noteDeleteBtn: {},
  noteDeleteText: { fontSize: 12, color: '#DF4444', fontWeight: '600' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F141E',
    marginBottom: 2,
  },
  modalSubtitle: { fontSize: 12, color: '#9CA3AF', maxWidth: 240 },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseBtnText: { fontSize: 14, color: '#6B7280', fontWeight: '600' },
  modalInput: {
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
  modalActions: { flexDirection: 'row', gap: 12 },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#F0F0FF',
    borderWidth: 1.5,
    borderColor: '#6970DF',
  },
  modalCancelText: { color: '#6970DF', fontSize: 15, fontWeight: '600' },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#6970DF',
  },
  modalSaveText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 100,
    paddingRight: 16,
  },
  menuSheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 8,
    minWidth: 240,
    elevation: 16,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  menuItemIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuItemEmoji: { fontSize: 18 },
  menuItemBody: { flex: 1 },
  menuItemText: { fontSize: 14, fontWeight: '600', color: '#0F141E' },
  menuItemSub: { fontSize: 11, color: '#9CA3AF', marginTop: 1 },
  menuDivider: { height: 1, backgroundColor: '#F3F4F6', marginHorizontal: 16 },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    marginTop: 14,
  },
  fieldRequired: { color: '#EF4444' },
  fieldOptional: { color: '#9CA3AF', fontWeight: '400' },
  moduleRow: { flexDirection: 'row', gap: 8 },
  moduleChip: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  moduleChipText: { fontSize: 13, fontWeight: '700' },
  chipScroll: { marginBottom: 4 },
  topicChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9F9FF',
  },
  topicChipActive: { backgroundColor: '#6970DF', borderColor: '#6970DF' },
  topicChipText: { fontSize: 12, color: '#374151', fontWeight: '500' },
  topicChipTextActive: { color: '#FFFFFF', fontWeight: '700' },
});
