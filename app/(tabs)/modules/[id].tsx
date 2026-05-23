import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import {
  FireLesson,
  FireModule,
  FireTopic,
  getLessonsForTopic,
  getModule,
  getTopics,
  loc,
} from '../../../data/services/firebaseService';
import db from '../../../database/db';

const DEFAULT_IMAGE = require('../../../assets/images/modules.png');
const DEFAULT_COLOR = '#7c6ef5';
const DEFAULT_BG_LIGHT = '#f5f5ff';

interface SearchIndexItem {
  type: 'topic' | 'lesson';
  id: string;
  title: string;
  subtitle?: string;
  topicTitle?: string;
  topicId?: string;
  lessonOrder?: number;
}

function buildSearchIndex(
  topics: FireTopic[],
  lessonsByTopic: Record<string, FireLesson[]>,
): SearchIndexItem[] {
  const items: SearchIndexItem[] = [];

  for (const topic of topics) {
    items.push({
      type: 'topic',
      id: topic.id,
      title: topic.title_uk,
      subtitle: topic.subtitle_uk,
    });

    for (const lesson of lessonsByTopic[topic.id] ?? []) {
      items.push({
        type: 'lesson',
        id: lesson.id,
        title: lesson.title_uk,
        topicTitle: topic.title_uk,
        topicId: topic.id,
        lessonOrder: lesson.order,
      });
    }
  }

  return items;
}

function highlight(text: string, query: string) {
  if (!query) return [{ text, match: false }];

  const lower = text.toLowerCase();
  const lowerQ = query.toLowerCase();
  const idx = lower.indexOf(lowerQ);

  if (idx === -1) return [{ text, match: false }];

  return [
    { text: text.slice(0, idx), match: false },
    { text: text.slice(idx, idx + query.length), match: true },
    { text: text.slice(idx + query.length), match: false },
  ];
}

function hexToRgba(hex: string | undefined, alpha: number) {
  const clean = String(hex || '')
    .replace('#', '')
    .trim();

  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `rgba(124, 110, 245, ${alpha})`;
  }

  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);

  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const GUEST_PROGRESS_KEY = 'guest_visited_first_lesson';

function SearchIcon() {
  return (
    <View style={styles.searchIconWrap}>
      <View style={styles.searchIconCircle} />
      <View style={styles.searchIconHandle} />
    </View>
  );
}

export default function ModuleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t } = useTranslation();

  const [loading, setLoading] = useState(true);
  const [moduleData, setModuleData] = useState<FireModule | null>(null);
  const [topics, setTopics] = useState<FireTopic[]>([]);
  const [lessonsByTopic, setLessonsByTopic] = useState<
    Record<string, FireLesson[]>
  >({});

  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([]);
  const [expandedTopics, setExpandedTopics] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [isGuest, setIsGuest] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [guestVisitedFirstLessons, setGuestVisitedFirstLessons] = useState<
    string[]
  >([]);

  const uiColor = moduleData?.color ?? DEFAULT_COLOR;
  const uiBgLight = moduleData?.bgLight ?? DEFAULT_BG_LIGHT;

  const uiImage = moduleData?.imageUrl
    ? { uri: moduleData.imageUrl }
    : DEFAULT_IMAGE;

  const firstLessonId = (lessonsByTopic[topics[0]?.id] ?? [])[0]?.id ?? null;

  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        setLoading(true);

        try {
          const fbModule = await getModule(id as string);
          setModuleData(fbModule);

          const fbTopics = await getTopics(id as string);
          setTopics(fbTopics);

          const lessonsMap: Record<string, FireLesson[]> = {};

          await Promise.all(
            fbTopics.map(async (topic) => {
              const lessons = await getLessonsForTopic(id as string, topic.id);
              lessonsMap[topic.id] = lessons;
            }),
          );

          setLessonsByTopic(lessonsMap);

          const userData = await AsyncStorage.getItem('user');

          if (!userData) {
            setIsGuest(true);

            const visitedStr = await AsyncStorage.getItem(GUEST_PROGRESS_KEY);
            const visited: string[] = visitedStr ? JSON.parse(visitedStr) : [];

            setGuestVisitedFirstLessons(visited);
          } else {
            setIsGuest(false);

            const u = JSON.parse(userData);

            const rows = db.getAllSync(
              `SELECT topic_id FROM progress WHERE user_id = ? AND module_id = ? AND is_completed = 1`,
              [u.id, id],
            ) as { topic_id: string }[];

            setCompletedLessonIds(rows.map((r) => r.topic_id));
          }
        } catch (e) {
          console.error('ModuleScreen load error:', e);
        } finally {
          setLoading(false);
        }
      };

      load();
    }, [id]),
  );

  const searchIndex = useMemo(
    () => buildSearchIndex(topics, lessonsByTopic),
    [topics, lessonsByTopic],
  );

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return [];

    return searchIndex.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle?.toLowerCase().includes(q) ||
        item.topicTitle?.toLowerCase().includes(q),
    );
  }, [search, searchIndex]);

  const isSearchActive = search.trim().length > 0;

  const toggleExpand = (topicId: string) => {
    setExpandedTopics((prev) =>
      prev.includes(topicId)
        ? prev.filter((t) => t !== topicId)
        : [...prev, topicId],
    );
  };

  const getTopicStatus = (topic: FireTopic) => {
    const lessons = lessonsByTopic[topic.id] ?? [];

    if (isGuest) {
      const topicFirstLessonId = lessons[0]?.id;

      if (
        topicFirstLessonId &&
        guestVisitedFirstLessons.includes(topicFirstLessonId)
      ) {
        return 'in_progress';
      }

      return 'not_started';
    }

    const allIds = lessons.map((l) => l.id);
    const completedCount = allIds.filter((lid) =>
      completedLessonIds.includes(lid),
    ).length;

    if (completedCount === allIds.length && allIds.length > 0) {
      return 'completed';
    }

    if (completedCount > 0) return 'in_progress';

    return 'not_started';
  };

  const totalLessonsCount = Object.values(lessonsByTopic).reduce(
    (acc, ls) => acc + ls.length,
    0,
  );

  const completedLessonsCount = isGuest
    ? 0
    : Object.values(lessonsByTopic).reduce(
        (acc, ls) =>
          acc + ls.filter((l) => completedLessonIds.includes(l.id)).length,
        0,
      );

  const lessonProgressPercent =
    totalLessonsCount > 0
      ? Math.min(
          100,
          Math.round((completedLessonsCount / totalLessonsCount) * 100),
        )
      : 0;

  const handleLessonPress = async (lessonId: string, topicId: string) => {
    if (isGuest) {
      if (lessonId === firstLessonId) {
        const visitedStr = await AsyncStorage.getItem(GUEST_PROGRESS_KEY);
        const visited: string[] = visitedStr ? JSON.parse(visitedStr) : [];

        if (!visited.includes(lessonId)) {
          visited.push(lessonId);

          await AsyncStorage.setItem(
            GUEST_PROGRESS_KEY,
            JSON.stringify(visited),
          );

          setGuestVisitedFirstLessons(visited);
        }

        router.push(
          `/topic/${lessonId}?moduleId=${id}&topicId=${topicId}` as any,
        );
      } else {
        setShowAuthModal(true);
      }

      return;
    }

    router.push(`/topic/${lessonId}?moduleId=${id}&topicId=${topicId}` as any);
  };

  const handleGoToTopicPress = async (topic: FireTopic) => {
    const lessons = lessonsByTopic[topic.id] ?? [];
    const isFirstTopic = topic.id === topics[0]?.id;

    if (lessons.length === 0) return;

    if (isGuest) {
      if (isFirstTopic) {
        const firstLesson = lessons[0];

        if (firstLesson) {
          await handleLessonPress(firstLesson.id, topic.id);
        }
      } else {
        setShowAuthModal(true);
      }

      return;
    }

    const completedIds = new Set(completedLessonIds);

    const firstLesson = lessons[0];

    const nextLesson = lessons.find((lesson) => !completedIds.has(lesson.id));

    const targetLesson = nextLesson ?? firstLesson;

    router.push(
      `/topic/${targetLesson.id}?moduleId=${id}&topicId=${topic.id}` as any,
    );
  };

  const handleSearchResultPress = (item: SearchIndexItem) => {
    if (item.type === 'lesson') {
      handleLessonPress(item.id, item.topicId!);
    } else {
      setSearch('');

      setExpandedTopics((prev) =>
        prev.includes(item.id) ? prev : [...prev, item.id],
      );
    }
  };

  const renderHighlight = (
    text: string,
    query: string,
    style: any,
    matchStyle: any,
  ) => {
    const parts = highlight(text, query);

    return (
      <Text style={style}>
        {parts.map((p, i) =>
          p.match ? (
            <Text key={i} style={matchStyle}>
              {p.text}
            </Text>
          ) : (
            <Text key={i}>{p.text}</Text>
          ),
        )}
      </Text>
    );
  };

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: 'center', alignItems: 'center' },
        ]}
      >
        <ActivityIndicator size="large" color={uiColor} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Image
            source={require('../../../assets/images/arrow-back.png')}
            style={styles.backIcon}
            resizeMode="contain"
          />
        </TouchableOpacity>

        <View style={styles.searchBox}>
          <SearchIcon />

          <TextInput
            style={styles.searchInput}
            placeholder={t('search_topics')}
            placeholderTextColor="#9CA3AF"
            value={search}
            onChangeText={setSearch}
          />

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearBtn}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {!isSearchActive && (
          <View
            style={[
              styles.moduleCard,
              {
                backgroundColor: uiBgLight,
                borderColor: hexToRgba(uiColor, 0.16),
              },
            ]}
          >
            <View
              style={[
                styles.moduleCardCircle1,
                { backgroundColor: hexToRgba(uiColor, 0.12) },
              ]}
            />

            <View
              style={[
                styles.moduleCardCircle2,
                { backgroundColor: hexToRgba(uiColor, 0.08) },
              ]}
            />

            <View style={styles.moduleCardRow}>
              <Image
                source={uiImage}
                style={styles.moduleIcon}
                resizeMode="contain"
              />

              <View style={styles.moduleCardText}>
                <Text style={[styles.moduleTitle, { color: uiColor }]}>
                  {moduleData
                    ? loc(moduleData, 'title') || id?.toString().toUpperCase()
                    : id?.toString().toUpperCase()}
                </Text>
              </View>
            </View>

            <View style={styles.progressRow}>
              <View style={styles.progressBg}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: isGuest ? '0%' : `${lessonProgressPercent}%`,
                      backgroundColor: uiColor,
                    },
                  ]}
                />
              </View>
            </View>

            <Text style={styles.progressLabel}>
              {isGuest
                ? t('login_to_track')
                : t('lessons_completed', {
                    done: completedLessonsCount,
                    total: totalLessonsCount,
                  })}
            </Text>
          </View>
        )}

        {isSearchActive ? (
          <>
            <View style={styles.searchResultsHeader}>
              <Text style={styles.searchResultsTitle}>
                {t('search_results') ?? 'Результати пошуку'}
              </Text>

              <Text style={styles.searchResultsCount}>
                {searchResults.length}
              </Text>
            </View>

            {searchResults.length === 0 ? (
              <View style={styles.searchEmpty}>
                <Text style={styles.searchEmptyIcon}>🔍</Text>

                <Text style={styles.searchEmptyText}>
                  {t('search_no_results') ?? 'Нічого не знайдено'}
                </Text>

                <Text style={styles.searchEmptyHint}>
                  {t('search_try_other') ?? 'Спробуй інший запит'}
                </Text>
              </View>
            ) : (
              searchResults.map((item) => {
                const isLessonCompleted =
                  !isGuest &&
                  item.type === 'lesson' &&
                  completedLessonIds.includes(item.id);

                const isLockedForGuest =
                  isGuest &&
                  item.type === 'lesson' &&
                  item.id !== firstLessonId;

                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.searchResultCard,
                      item.type === 'topic' && {
                        borderLeftColor: uiColor,
                        borderLeftWidth: 3,
                      },
                      item.type === 'lesson' &&
                        isLessonCompleted &&
                        styles.searchResultCompleted,
                      item.type === 'lesson' &&
                        isLockedForGuest &&
                        styles.searchResultLocked,
                    ]}
                    onPress={() => handleSearchResultPress(item)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.searchResultLeft}>
                      <View
                        style={[
                          styles.searchResultBadge,
                          item.type === 'topic'
                            ? { backgroundColor: uiColor }
                            : isLessonCompleted
                              ? { backgroundColor: '#388E3C' }
                              : isLockedForGuest
                                ? { backgroundColor: '#E5E7EB' }
                                : { backgroundColor: uiColor + '30' },
                        ]}
                      >
                        {item.type === 'topic' ? (
                          <Text style={styles.searchResultBadgeText}>📚</Text>
                        ) : isLessonCompleted ? (
                          <Text style={styles.searchResultBadgeText}>✓</Text>
                        ) : isLockedForGuest ? (
                          <Image
                            source={require('../../../assets/images/lock.png')}
                            style={styles.searchResultLockIcon}
                            resizeMode="contain"
                          />
                        ) : (
                          <Text
                            style={[
                              styles.searchResultBadgeText,
                              { color: uiColor },
                            ]}
                          >
                            ▶
                          </Text>
                        )}
                      </View>

                      <View style={styles.searchResultContent}>
                        <Text
                          style={[
                            styles.searchResultType,
                            {
                              color:
                                item.type === 'topic' ? uiColor : '#9CA3AF',
                            },
                          ]}
                        >
                          {item.type === 'topic'
                            ? (t('topic') ?? 'Тема')
                            : (t('lesson') ?? 'Урок')}

                          {item.type === 'lesson' && item.lessonOrder
                            ? ` ${item.lessonOrder}`
                            : ''}
                        </Text>

                        {renderHighlight(
                          item.title,
                          search.trim(),
                          styles.searchResultTitle,
                          [
                            styles.searchResultTitle,
                            styles.searchResultHighlight,
                          ],
                        )}

                        {item.type === 'topic' &&
                          item.subtitle &&
                          renderHighlight(
                            item.subtitle,
                            search.trim(),
                            styles.searchResultSubtitle,
                            [
                              styles.searchResultSubtitle,
                              styles.searchResultHighlight,
                            ],
                          )}

                        {item.type === 'lesson' && item.topicTitle && (
                          <Text
                            style={styles.searchResultSubtitle}
                            numberOfLines={1}
                          >
                            {item.topicTitle}
                          </Text>
                        )}
                      </View>
                    </View>

                    <Text style={styles.searchResultArrow}>›</Text>
                  </TouchableOpacity>
                );
              })
            )}
          </>
        ) : (
          <>
            {/* ── КНОПКА ГРИ — тільки для HTML-модуля ── */}
            {id === 'html' && (
              <TouchableOpacity
                style={[
                  styles.gameBtn,
                  {
                    borderColor: uiColor + '40',
                    backgroundColor: uiColor + '08',
                  },
                ]}
                onPress={() =>
                  router.push(`/games/dom-builder?moduleId=${id}` as any)
                }
                activeOpacity={0.85}
              >
                <View
                  style={[
                    styles.gameBtnIcon,
                    { backgroundColor: uiColor + '18' },
                  ]}
                >
                  <Svg width={26} height={26} viewBox="0 0 32 32">
                    <Circle
                      cx="16"
                      cy="5"
                      r="4"
                      fill="none"
                      stroke={uiColor}
                      strokeWidth={2.2}
                    />
                    <Circle
                      cx="6"
                      cy="24"
                      r="4"
                      fill="none"
                      stroke={uiColor}
                      strokeWidth={2.2}
                    />
                    <Circle
                      cx="26"
                      cy="24"
                      r="4"
                      fill="none"
                      stroke={uiColor}
                      strokeWidth={2.2}
                    />
                    <Path
                      d="M16 9 L6 20M16 9 L26 20"
                      stroke={uiColor}
                      strokeWidth={2.2}
                      strokeLinecap="round"
                      fill="none"
                    />
                  </Svg>
                </View>
                <View style={styles.gameBtnTextWrap}>
                  <Text style={[styles.gameBtnTitle, { color: uiColor }]}>
                    {t('game_tag_sorter_title')}
                  </Text>
                  <Text style={styles.gameBtnSub}>
                    {t('game_tag_sorter_desc')}
                  </Text>
                </View>
                <Text style={[styles.gameBtnArrow, { color: uiColor }]}>▶</Text>
              </TouchableOpacity>
            )}

            {/* ── КНОПКА ГРИ — тільки для CSS-модуля ── */}
            {id === 'css' && (
              <TouchableOpacity
                style={[
                  styles.gameBtn,
                  {
                    borderColor: uiColor + '40',
                    backgroundColor: uiColor + '08',
                  },
                ]}
                onPress={() =>
                  router.push(`/games/style-city?moduleId=${id}` as any)
                }
                activeOpacity={0.85}
              >
                <View
                  style={[
                    styles.gameBtnIcon,
                    { backgroundColor: uiColor + '18' },
                  ]}
                >
                  <Svg width={26} height={26} viewBox="0 0 32 32">
                    <Path
                      d="M4 6h24l-2 18-10 3-10-3L4 6z"
                      fill="none"
                      stroke={uiColor}
                      strokeWidth={2.2}
                      strokeLinejoin="round"
                    />
                    <Path
                      d="M10 12h12M11 17h10M13 22h6"
                      stroke={uiColor}
                      strokeWidth={2.2}
                      strokeLinecap="round"
                    />
                  </Svg>
                </View>
                <View style={styles.gameBtnTextWrap}>
                  <Text style={[styles.gameBtnTitle, { color: uiColor }]}>
                    Style the City
                  </Text>
                  <Text style={styles.gameBtnSub}>
                    Оживи місто за допомогою CSS
                  </Text>
                </View>
                <Text style={[styles.gameBtnArrow, { color: uiColor }]}>▶</Text>
              </TouchableOpacity>
            )}

            {/* ── КНОПКА ГРИ — тільки для JS-модуля ── */}
            {id === 'js' && (
              <TouchableOpacity
                style={[
                  styles.gameBtn,
                  {
                    borderColor: uiColor + '40',
                    backgroundColor: uiColor + '08',
                  },
                ]}
                onPress={() =>
                  router.push(`/games/control-the-city?moduleId=${id}` as any)
                }
                activeOpacity={0.85}
              >
                <View
                  style={[
                    styles.gameBtnIcon,
                    { backgroundColor: uiColor + '18' },
                  ]}
                >
                  <Svg width={26} height={26} viewBox="0 0 32 32">
                    <Rect
                      x="4"
                      y="14"
                      width="7"
                      height="14"
                      rx="1.5"
                      fill="none"
                      stroke={uiColor}
                      strokeWidth={2}
                    />
                    <Rect
                      x="12.5"
                      y="8"
                      width="7"
                      height="20"
                      rx="1.5"
                      fill="none"
                      stroke={uiColor}
                      strokeWidth={2}
                    />
                    <Rect
                      x="21"
                      y="11"
                      width="7"
                      height="17"
                      rx="1.5"
                      fill="none"
                      stroke={uiColor}
                      strokeWidth={2}
                    />
                  </Svg>
                </View>
                <View style={styles.gameBtnTextWrap}>
                  <Text style={[styles.gameBtnTitle, { color: uiColor }]}>
                    Control the City
                  </Text>
                  <Text style={styles.gameBtnSub}>
                    Оживи місто за допомогою JavaScript
                  </Text>
                </View>
                <Text style={[styles.gameBtnArrow, { color: uiColor }]}>▶</Text>
              </TouchableOpacity>
            )}

            <Text style={styles.sectionTitle}>{t('module_topics')}</Text>

            {topics.map((topic, index) => {
              const lessons = lessonsByTopic[topic.id] ?? [];
              const status = getTopicStatus(topic);
              const isExpanded = expandedTopics.includes(topic.id);

              const completedInTopic = isGuest
                ? 0
                : lessons.filter((l) => completedLessonIds.includes(l.id))
                    .length;

              const isFirstTopic = index === 0;
              const guestFirstTopicActive = isGuest && isFirstTopic;

              return (
                <View key={topic.id} style={styles.topicWrapper}>
                  <TouchableOpacity
                    style={[
                      styles.topicCard,
                      {
                        backgroundColor: '#FFFFFF',
                        borderColor: uiColor + '18',
                      },
                      status === 'completed' && styles.topicCardCompleted,
                      (status === 'in_progress' || guestFirstTopicActive) && [
                        styles.topicCardInProgress,
                        { borderColor: uiColor + '60' },
                      ],
                      topic.isProject && styles.topicCardProject,
                    ]}
                    onPress={() => toggleExpand(topic.id)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.topicCardLeft}>
                      <View
                        style={[
                          styles.topicNumber,
                          status === 'completed' && {
                            backgroundColor: '#388E3C',
                          },
                          (status === 'in_progress' ||
                            guestFirstTopicActive) && {
                            backgroundColor: uiColor,
                          },
                          status === 'not_started' &&
                            !guestFirstTopicActive && {
                              backgroundColor: '#E5E7EB',
                            },
                        ]}
                      >
                        {status === 'completed' ? (
                          <Text style={styles.topicNumberText}>✓</Text>
                        ) : topic.isProject ? (
                          <Text style={styles.topicNumberText}>🏆</Text>
                        ) : (
                          <Text
                            style={[
                              styles.topicNumberText,
                              status === 'not_started' &&
                                !guestFirstTopicActive && {
                                  color: '#9CA3AF',
                                },
                            ]}
                          >
                            {index + 1}
                          </Text>
                        )}
                      </View>

                      <View style={styles.topicInfo}>
                        <Text style={styles.topicTitle}>
                          {loc(topic, 'title')}
                        </Text>

                        <Text style={styles.topicSubtitle}>
                          {loc(topic, 'subtitle')}
                        </Text>

                        <View style={styles.topicMeta}>
                          <Text style={styles.topicMetaText}>
                            {lessons.length} {t('lessons_count')}
                          </Text>

                          {!isGuest && status !== 'not_started' && (
                            <Text style={styles.topicMetaText}>
                              · {completedInTopic}/{lessons.length}{' '}
                              {t('completed_short')}
                            </Text>
                          )}

                          {!isGuest && status === 'completed' && (
                            <View style={styles.badgeCompleted}>
                              <Text style={styles.badgeCompletedText}>
                                {t('completed')}
                              </Text>
                            </View>
                          )}

                          {(status === 'in_progress' ||
                            guestFirstTopicActive) && (
                            <View
                              style={[
                                styles.badgeInProgress,
                                { backgroundColor: uiColor + '20' },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.badgeInProgressText,
                                  { color: uiColor },
                                ]}
                              >
                                {t('in_progress')}
                              </Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>

                    <Text
                      style={[
                        styles.expandArrow,
                        isExpanded && styles.expandArrowOpen,
                      ]}
                    >
                      ›
                    </Text>
                  </TouchableOpacity>

                  {isExpanded && (
                    <View
                      style={[
                        styles.lessonsContainer,
                        {
                          backgroundColor: '#FFFFFF',
                          borderColor: uiColor + '25',
                        },
                      ]}
                    >
                      {lessons.map((lesson, lIndex) => {
                        const isLessonCompleted =
                          !isGuest && completedLessonIds.includes(lesson.id);

                        const isLast = lIndex === lessons.length - 1;

                        const isLockedForGuest =
                          isGuest && lesson.id !== firstLessonId;

                        const isGuestActiveLesson =
                          isGuest && lesson.id === firstLessonId;

                        return (
                          <View key={lesson.id} style={styles.lessonRow}>
                            <View style={styles.lessonTimeline}>
                              <View
                                style={[
                                  styles.lessonDot,
                                  isLessonCompleted && {
                                    backgroundColor: '#388E3C',
                                    borderColor: '#388E3C',
                                  },
                                  isGuestActiveLesson && {
                                    backgroundColor: uiColor,
                                    borderColor: uiColor,
                                  },
                                  !isLessonCompleted &&
                                    !isGuestActiveLesson && {
                                      borderColor: '#D1D5DB',
                                    },
                                ]}
                              >
                                {isLessonCompleted ? (
                                  <Text style={styles.lessonDotCheck}>✓</Text>
                                ) : isGuestActiveLesson ? (
                                  <View style={styles.lessonDotInner} />
                                ) : null}
                              </View>

                              {!isLast && (
                                <View
                                  style={[
                                    styles.lessonLine,
                                    isLessonCompleted && {
                                      backgroundColor: '#A5D6A7',
                                    },
                                  ]}
                                />
                              )}
                            </View>

                            <TouchableOpacity
                              style={[
                                styles.lessonCard,
                                isLessonCompleted && styles.lessonCardCompleted,
                                isLockedForGuest && styles.lessonCardLocked,
                                isGuestActiveLesson && [
                                  styles.lessonCardActive,
                                  { borderColor: uiColor + '80' },
                                ],
                              ]}
                              onPress={() =>
                                handleLessonPress(lesson.id, topic.id)
                              }
                              activeOpacity={0.8}
                            >
                              <View style={styles.lessonCardInner}>
                                <View style={styles.lessonCardContent}>
                                  <Text style={styles.lessonLabel}>
                                    {t('lesson')} {lIndex + 1}
                                  </Text>

                                  <Text
                                    style={[
                                      styles.lessonTitle,
                                      isLockedForGuest && { color: '#9CA3AF' },
                                    ]}
                                  >
                                    {loc(lesson, 'title')}
                                  </Text>

                                  {isLessonCompleted && (
                                    <Text style={styles.lessonCompletedText}>
                                      {t('completed')} ✓
                                    </Text>
                                  )}
                                </View>

                                {isLockedForGuest && (
                                  <Image
                                    source={require('../../../assets/images/lock.png')}
                                    style={styles.lockIcon}
                                    resizeMode="contain"
                                  />
                                )}
                              </View>
                            </TouchableOpacity>
                          </View>
                        );
                      })}

                      <TouchableOpacity
                        style={[
                          styles.goToTopicBtn,
                          {
                            backgroundColor:
                              isGuest && index !== 0 ? '#9CA3AF' : uiColor,
                          },
                        ]}
                        onPress={() => handleGoToTopicPress(topic)}
                        activeOpacity={0.8}
                      >
                        {isGuest && index !== 0 ? (
                          <View style={styles.goToTopicBtnInner}>
                            <Image
                              source={require('../../../assets/images/lock.png')}
                              style={styles.goToTopicLockIcon}
                              resizeMode="contain"
                            />

                            <Text style={styles.goToTopicBtnText}>
                              {t('needs_account')}
                            </Text>
                          </View>
                        ) : (
                          <Text style={styles.goToTopicBtnText}>
                            {status === 'completed'
                              ? t('repeat_topic')
                              : status === 'in_progress'
                                ? t('continue_topic')
                                : t('start_topic')}{' '}
                            →
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>

      <Modal visible={showAuthModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalIconWrap}>
              <Image
                source={require('../../../assets/images/lock.png')}
                style={styles.modalLockIcon}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.modalTitle}>{t('needs_account_title')}</Text>

            <Text style={styles.modalSubtitle}>{t('needs_account_text')}</Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalBtnCancel}
                onPress={() => setShowAuthModal(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalBtnCancelText}>{t('cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalBtnPrimary}
                onPress={() => {
                  setShowAuthModal(false);
                  router.push('/(tabs)/profile' as any);
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.modalBtnPrimaryText}>{t('login')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5FF' },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingTop: 52,
    paddingBottom: 12,
    paddingHorizontal: 16,
    gap: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },

  backBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },

  backIcon: { width: 22, height: 22, tintColor: '#0F141E' },

  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },

  searchIconWrap: {
    width: 16,
    height: 16,
    position: 'relative',
    marginRight: 2,
  },

  searchIconCircle: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 1.7,
    borderColor: '#9CA3AF',
    position: 'absolute',
    top: 1,
    left: 1,
  },

  searchIconHandle: {
    width: 7,
    height: 1.7,
    borderRadius: 2,
    backgroundColor: '#9CA3AF',
    position: 'absolute',
    right: 0,
    bottom: 1,
    transform: [{ rotate: '45deg' }],
  },

  searchInput: { flex: 1, fontSize: 14, color: '#0F141E', padding: 0 },

  clearBtn: { color: '#9CA3AF', fontSize: 14 },

  searchResultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 10,
    gap: 8,
  },

  searchResultsTitle: { fontSize: 15, fontWeight: '700', color: '#0F141E' },

  searchResultsCount: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6970DF',
    backgroundColor: '#EDEDFF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 20,
  },

  searchEmpty: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },

  searchEmptyIcon: { fontSize: 40, marginBottom: 12 },

  searchEmptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },

  searchEmptyHint: { fontSize: 13, color: '#9CA3AF', textAlign: 'center' },

  searchResultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 14,
    padding: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: 'transparent',
  },

  searchResultCompleted: { backgroundColor: '#F0FFF4', borderColor: '#C6F6D5' },

  searchResultLocked: { opacity: 0.7 },

  searchResultLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  searchResultBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },

  searchResultBadgeText: { fontSize: 14, color: '#FFFFFF', fontWeight: '700' },

  searchResultLockIcon: { width: 16, height: 16, opacity: 0.5 },

  searchResultContent: { flex: 1 },

  searchResultType: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 2,
  },

  searchResultTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F141E',
    lineHeight: 18,
  },

  searchResultSubtitle: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
    lineHeight: 16,
  },

  searchResultHighlight: { backgroundColor: '#FFF3CD', color: '#92400E' },

  searchResultArrow: { fontSize: 22, color: '#9CA3AF', marginLeft: 4 },

  scroll: { flex: 1 },

  scrollContent: { paddingBottom: 6 },

  moduleCard: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 20,
    borderRadius: 20,
    padding: 20,
    overflow: 'hidden',
    borderWidth: 1,
  },

  moduleCardCircle1: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    top: -50,
    right: -30,
  },

  moduleCardCircle2: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    bottom: -20,
    left: 20,
  },

  moduleCardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    marginBottom: 16,
  },

  moduleIcon: { width: 44, height: 44, marginTop: 2 },

  moduleCardText: { flex: 1 },

  moduleTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },

  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },

  progressBg: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(0,0,0,0.08)',
    borderRadius: 3,
    overflow: 'hidden',
  },

  progressFill: { height: 6, borderRadius: 3 },

  progressLabel: { fontSize: 11, color: '#6B7280' },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F141E',
    paddingHorizontal: 16,
    marginBottom: 10,
  },

  topicWrapper: { marginHorizontal: 16, marginBottom: 8 },

  topicCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },

  topicCardCompleted: { borderColor: '#A5D6A7' },

  topicCardInProgress: { borderWidth: 1.5 },

  topicCardProject: { borderColor: '#FFC107', borderWidth: 1.5 },

  topicCardLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },

  topicNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },

  topicNumberText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },

  topicInfo: { flex: 1 },

  topicTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F141E',
    lineHeight: 20,
    marginBottom: 3,
  },

  topicSubtitle: {
    fontSize: 11,
    color: '#6B7280',
    lineHeight: 16,
    marginBottom: 6,
  },

  topicMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },

  topicMetaText: { fontSize: 11, color: '#9CA3AF' },

  badgeCompleted: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 20,
  },

  badgeCompletedText: { fontSize: 10, fontWeight: '600', color: '#388E3C' },

  badgeInProgress: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 20,
  },

  badgeInProgressText: { fontSize: 10, fontWeight: '600' },

  expandArrow: {
    fontSize: 22,
    color: '#9CA3AF',
    transform: [{ rotate: '0deg' }],
  },

  expandArrowOpen: { transform: [{ rotate: '90deg' }] },

  lessonsContainer: {
    borderRadius: 14,
    padding: 14,
    marginTop: 4,
    borderWidth: 1,
  },

  lessonRow: { flexDirection: 'row' },

  lessonTimeline: { alignItems: 'center', width: 30 },

  lessonDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  lessonDotCheck: { color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' },

  lessonDotInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },

  lessonLine: {
    width: 2,
    flex: 1,
    minHeight: 12,
    backgroundColor: '#E5E7EB',
    marginVertical: 3,
  },

  lessonCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 10,
    marginLeft: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },

  lessonCardCompleted: { backgroundColor: '#F0FFF4', borderColor: '#C6F6D5' },

  lessonCardLocked: {
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderColor: '#E5E7EB',
  },

  lessonCardActive: { backgroundColor: '#FFFFFF', borderWidth: 1.5 },

  lessonCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  lessonCardContent: { flex: 1 },

  lessonLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '600',
    marginBottom: 3,
  },

  lessonTitle: { fontSize: 13, fontWeight: '600', color: '#0F141E' },

  lessonCompletedText: { fontSize: 10, color: '#388E3C', marginTop: 3 },

  lockIcon: { width: 18, height: 18, marginLeft: 8, opacity: 0.4 },

  goToTopicBtn: {
    marginTop: 6,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },

  goToTopicBtnInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },

  goToTopicLockIcon: { width: 16, height: 16, tintColor: '#FFFFFF' },

  goToTopicBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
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
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },

  modalIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F0F0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  modalLockIcon: { width: 36, height: 36 },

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

  modalButtons: { flexDirection: 'row', gap: 12, width: '100%' },

  modalBtnCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#F0F0FF',
    borderWidth: 1.5,
    borderColor: '#6970DF',
  },

  modalBtnCancelText: { color: '#6970DF', fontSize: 15, fontWeight: '600' },

  modalBtnPrimary: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#6970DF',
  },

  modalBtnPrimaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },

  // ── GAME BUTTON ──
  gameBtn: {
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
  },

  gameBtnIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  gameBtnTextWrap: { flex: 1 },

  gameBtnTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 },

  gameBtnSub: { fontSize: 12, color: '#6B7280' },

  gameBtnArrow: { fontSize: 18, flexShrink: 0 },
});
