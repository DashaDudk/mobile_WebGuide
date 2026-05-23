import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import db from '../../database/db';
import {
  FireModule,
  getLessonsForTopic,
  getModules,
  getTopics,
  loc,
} from '../../data/services/firebaseService';

const DEFAULT_COLOR = '#7c6ef5';
const DEFAULT_BG_LIGHT = '#f5f5ff';
const DEFAULT_LEVEL_COLOR = '#7c6ef5';

const MODULE_FALLBACK_IMAGES: Record<string, any> = {
  html: require('../../assets/images/html.png'),
  css: require('../../assets/images/css.png'),
  js: require('../../assets/images/js.png'),
};

const DEFAULT_MODULE_IMAGE = require('../../assets/images/modules.png');

const GUEST_PROGRESS_KEY = 'guest_visited_first_lesson';
const FAVORITE_MODULES_PREFIX = 'wg_favorite_modules';
const REMOVED_FAVORITE_MODULES_PREFIX = 'wg_removed_favorite_modules';

type CourseTab = 'my' | 'all';

type ModuleWithAdminFields = FireModule & {
  levelColor?: string;
  topicCount?: number;
};

type ModuleProgress = {
  percent: number;
  lessonPercent: number;
  completedTopics: number;
  completedLessons: number;
  totalTopics: number;
  totalLessons: number;
};

function getFavoritesKey(userId?: string | number | null) {
  return `${FAVORITE_MODULES_PREFIX}_${userId || 'guest'}`;
}

function getRemovedFavoritesKey(userId?: string | number | null) {
  return `${REMOVED_FAVORITE_MODULES_PREFIX}_${userId || 'guest'}`;
}

function hexToRgba(hex: string | undefined, alpha: number) {
  const value = String(hex || '').replace('#', '').trim();

  if (!/^[0-9a-fA-F]{6}$/.test(value)) {
    return `rgba(124, 110, 245, ${alpha})`;
  }

  const r = parseInt(value.substring(0, 2), 16);
  const g = parseInt(value.substring(2, 4), 16);
  const b = parseInt(value.substring(4, 6), 16);

  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getLevelText(level: string | undefined, t: any) {
  const normalized = String(level || 'beginner').toLowerCase();

  if (normalized === 'intermediate') {
    return t('intermediate', { defaultValue: 'Intermediate' });
  }

  if (normalized === 'advanced') {
    return t('advanced', { defaultValue: 'Advanced' });
  }

  return t('beginner', { defaultValue: 'Beginner' });
}

function getModuleImage(module: ModuleWithAdminFields) {
  if (module.imageUrl) {
    return { uri: module.imageUrl };
  }

  return MODULE_FALLBACK_IMAGES[module.id] ?? DEFAULT_MODULE_IMAGE;
}

function uniqueIds(ids: string[]) {
  return Array.from(new Set(ids));
}

export default function HomeScreen() {
  const [user, setUser] = useState<any>(null);
  const [modules, setModules] = useState<ModuleWithAdminFields[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [removedFavoriteIds, setRemovedFavoriteIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<CourseTab>('my');
  const [progress, setProgress] = useState<Record<string, ModuleProgress>>({});
  const [guestStarted, setGuestStarted] = useState(false);
  const [loading, setLoading] = useState(true);

  const router = useRouter();
  const { t } = useTranslation();

  const saveFavoriteIds = async (
    nextFavoriteIds: string[],
    targetUserId?: string | number | null,
  ) => {
    const normalizedIds = uniqueIds(nextFavoriteIds);

    setFavoriteIds(normalizedIds);

    const key = getFavoritesKey(targetUserId ?? user?.id);

    await AsyncStorage.setItem(key, JSON.stringify(normalizedIds));
  };

  const saveRemovedFavoriteIds = async (
    nextRemovedIds: string[],
    targetUserId?: string | number | null,
  ) => {
    const normalizedIds = uniqueIds(nextRemovedIds);

    setRemovedFavoriteIds(normalizedIds);

    const key = getRemovedFavoritesKey(targetUserId ?? user?.id);

    await AsyncStorage.setItem(key, JSON.stringify(normalizedIds));
  };

  const addToMyCourses = async (moduleId: string) => {
    const nextRemovedIds = removedFavoriteIds.filter((id) => id !== moduleId);

    await saveRemovedFavoriteIds(nextRemovedIds);

    if (!favoriteIds.includes(moduleId)) {
      await saveFavoriteIds([...favoriteIds, moduleId]);
    }
  };

  const removeFromMyCourses = async (moduleId: string) => {
    const nextFavoriteIds = favoriteIds.filter((id) => id !== moduleId);

    await saveFavoriteIds(nextFavoriteIds);

    if (!removedFavoriteIds.includes(moduleId)) {
      await saveRemovedFavoriteIds([...removedFavoriteIds, moduleId]);
    }
  };

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        const showInitialLoader = modules.length === 0;

        if (showInitialLoader) {
          setLoading(true);
        }

        try {
          const fbModules = (await getModules()) as ModuleWithAdminFields[];
          const moduleIds = new Set(fbModules.map((module) => module.id));

          setModules(fbModules);

          const userData = await AsyncStorage.getItem('user');

          if (userData) {
            const u = JSON.parse(userData);
            setUser(u);

            const favoritesKey = getFavoritesKey(u.id);
            const removedKey = getRemovedFavoritesKey(u.id);

            const savedFavoritesRaw = await AsyncStorage.getItem(favoritesKey);
            const savedRemovedRaw = await AsyncStorage.getItem(removedKey);

            const savedFavorites: string[] = savedFavoritesRaw
              ? JSON.parse(savedFavoritesRaw)
              : [];

            const savedRemoved: string[] = savedRemovedRaw
              ? JSON.parse(savedRemovedRaw)
              : [];

            const validSavedFavorites = savedFavorites.filter((id) =>
              moduleIds.has(id),
            );

            const validSavedRemoved = savedRemoved.filter((id) =>
              moduleIds.has(id),
            );

            setFavoriteIds(validSavedFavorites);
            setRemovedFavoriteIds(validSavedRemoved);

            if (showInitialLoader) {
              setLoading(false);
            }

            const result: Record<string, ModuleProgress> = {};
            const autoFavoriteIds: string[] = [];

            for (const mod of fbModules) {
              const moduleTopics = await getTopics(mod.id);
              const totalTopics = mod.topicCount || moduleTopics.length;

              const allProgress = db.getAllSync(
                `SELECT topic_id, is_completed FROM progress WHERE user_id = ? AND module_id = ?`,
                [u.id, mod.id],
              ) as { topic_id: string; is_completed: number }[];

              const completedLessonIds = new Set(
                allProgress
                  .filter((row) => row.is_completed === 1)
                  .map((row) => row.topic_id),
              );

              const lessonsByTopic = await Promise.all(
                moduleTopics.map(async (topic) => {
                  const lessons = await getLessonsForTopic(mod.id, topic.id);

                  return {
                    topic,
                    lessons,
                  };
                }),
              );

              let totalLessons = mod.lessonCount || 0;

              if (!totalLessons) {
                totalLessons = lessonsByTopic.reduce(
                  (acc, item) => acc + item.lessons.length,
                  0,
                );
              }

              const completedLessons = completedLessonIds.size;

              if (
                completedLessons > 0 &&
                !validSavedRemoved.includes(mod.id)
              ) {
                autoFavoriteIds.push(mod.id);
              }

              let completedTopics = 0;

              for (const item of lessonsByTopic) {
                const lessonIds = item.lessons.map((lesson) => lesson.id);

                const topicIsCompleted =
                  lessonIds.length > 0 &&
                  lessonIds.every((lessonId) =>
                    completedLessonIds.has(lessonId),
                  );

                if (topicIsCompleted) {
                  completedTopics += 1;
                }
              }

              const lessonPercent =
                totalLessons > 0
                  ? Math.min(
                      100,
                      Math.round((completedLessons / totalLessons) * 100),
                    )
                  : 0;

              result[mod.id] = {
                percent: lessonPercent,
                lessonPercent,
                completedTopics,
                completedLessons,
                totalTopics,
                totalLessons,
              };
            }

            const mergedFavoriteIds = uniqueIds([
              ...validSavedFavorites,
              ...autoFavoriteIds,
            ]);

            setFavoriteIds(mergedFavoriteIds);

            if (
              JSON.stringify(mergedFavoriteIds) !==
              JSON.stringify(validSavedFavorites)
            ) {
              await AsyncStorage.setItem(
                favoritesKey,
                JSON.stringify(mergedFavoriteIds),
              );
            }

            setProgress(result);
          } else {
            setUser(null);
            setProgress({});

            const favoritesKey = getFavoritesKey('guest');
            const removedKey = getRemovedFavoritesKey('guest');

            const savedFavoritesRaw = await AsyncStorage.getItem(favoritesKey);
            const savedRemovedRaw = await AsyncStorage.getItem(removedKey);

            const savedFavorites: string[] = savedFavoritesRaw
              ? JSON.parse(savedFavoritesRaw)
              : [];

            const savedRemoved: string[] = savedRemovedRaw
              ? JSON.parse(savedRemovedRaw)
              : [];

            setFavoriteIds(savedFavorites.filter((id) => moduleIds.has(id)));
            setRemovedFavoriteIds(savedRemoved.filter((id) => moduleIds.has(id)));

            const visitedStr = await AsyncStorage.getItem(GUEST_PROGRESS_KEY);

            setGuestStarted(
              visitedStr ? JSON.parse(visitedStr).length > 0 : false,
            );

            if (showInitialLoader) {
              setLoading(false);
            }
          }
        } catch (e) {
          console.error('Home load error:', e);

          if (showInitialLoader) {
            setLoading(false);
          }
        }
      };

      loadData();
    }, [modules.length]),
  );

  const getMotivation = (percent: number) => {
    if (percent === 0) return t('motivation_0');
    if (percent < 30) return t('motivation_30');
    if (percent < 60) return t('motivation_60');
    if (percent < 100) return t('motivation_100');
    return t('motivation_done');
  };

  const totalProgress =
    modules.reduce(
      (acc, item) => acc + (progress[item.id]?.lessonPercent || 0),
      0,
    ) / (modules.length || 1);

  const myModules = modules.filter((module) => favoriteIds.includes(module.id));

  const allModulesSorted = [...modules].sort((a, b) => {
    const aFav = favoriteIds.includes(a.id) ? 1 : 0;
    const bFav = favoriteIds.includes(b.id) ? 1 : 0;

    if (aFav !== bFav) return bFav - aFav;

    return (a.order || 0) - (b.order || 0);
  });

  const visibleModules = activeTab === 'my' ? myModules : allModulesSorted;

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: 'center', alignItems: 'center' },
        ]}
      >
        <ActivityIndicator size="large" color="#6970DF" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.circle1} />
        <View style={styles.circle2} />

        <View style={styles.headerTop}>
          <View style={styles.greetingRow}>
            <View style={styles.greetingTexts}>
              <Text style={styles.greeting}>
                {t('greeting', { name: user?.username || t('user') })}
              </Text>

              <Text style={styles.subGreeting}>
                {getMotivation(Math.round(totalProgress))}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.settingsBtn}
              onPress={() => router.push('/settings' as any)}
              activeOpacity={0.7}
            >
              <Image
                source={require('../../assets/images/settings.png')}
                style={styles.settingsIcon}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.contentHeader}>
        <Text style={styles.screenTitle}>
          {t('courses_title', { defaultValue: 'Курси' })}
        </Text>

        <Text style={styles.screenSubtitle}>
          {t('courses_subtitle', {
            defaultValue: 'Оберіть модулі, які хочете опанувати',
          })}
        </Text>
      </View>

      <View style={styles.tabsWrap}>
        <TouchableOpacity
          style={[styles.courseTab, activeTab === 'my' && styles.courseTabActive]}
          onPress={() => setActiveTab('my')}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.courseTabIcon,
              activeTab === 'my' && styles.courseTabIconActive,
            ]}
          >
            ★
          </Text>

          <Text
            style={[
              styles.courseTabText,
              activeTab === 'my' && styles.courseTabTextActive,
            ]}
          >
            {t('my_courses', { defaultValue: 'Мої курси' })}
          </Text>

          <View
            style={[
              styles.courseTabCount,
              activeTab === 'my' && styles.courseTabCountActive,
            ]}
          >
            <Text
              style={[
                styles.courseTabCountText,
                activeTab === 'my' && styles.courseTabCountTextActive,
              ]}
            >
              {myModules.length}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.courseTab,
            activeTab === 'all' && styles.courseTabActive,
          ]}
          onPress={() => setActiveTab('all')}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.courseTabIcon,
              activeTab === 'all' && styles.courseTabIconActive,
            ]}
          >
            ▦
          </Text>

          <Text
            style={[
              styles.courseTabText,
              activeTab === 'all' && styles.courseTabTextActive,
            ]}
          >
            {t('all_courses', { defaultValue: 'Усі' })}
          </Text>

          <View
            style={[
              styles.courseTabCount,
              activeTab === 'all' && styles.courseTabCountActive,
            ]}
          >
            <Text
              style={[
                styles.courseTabCountText,
                activeTab === 'all' && styles.courseTabCountTextActive,
              ]}
            >
              {modules.length}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {activeTab === 'my' && myModules.length === 0 ? (
        <View style={styles.emptyMyCourses}>
          <View style={styles.emptyIconCircle}>
            <Text style={styles.emptyIcon}>☆</Text>
          </View>

          <Text style={styles.emptyTitle}>
            {t('my_courses_empty_title', {
              defaultValue: 'Мої курси поки порожні',
            })}
          </Text>

          <Text style={styles.emptyText}>
            {t('my_courses_empty_text', {
              defaultValue:
                'Оберіть та додайте з вкладки “Усі” модуль, який хочете опанувати.',
            })}
          </Text>

          <TouchableOpacity
            style={styles.emptyBtn}
            onPress={() => setActiveTab('all')}
            activeOpacity={0.8}
          >
            <Text style={styles.emptyBtnText}>
              {t('go_to_all_courses', { defaultValue: 'Перейти до всіх' })}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.cardsContainer}>
          {visibleModules.map((module) => {
            const moduleColor = module.color || DEFAULT_COLOR;
            const moduleBgLight = module.bgLight || DEFAULT_BG_LIGHT;
            const levelColor =
              module.levelColor || module.color || DEFAULT_LEVEL_COLOR;

            const levelText = getLevelText(module.level, t);
            const badgeBg = hexToRgba(levelColor, 0.16);
            const badgeBorder = hexToRgba(levelColor, 0.28);
            const moduleImage = getModuleImage(module);
            const isFavorite = favoriteIds.includes(module.id);

            const prog = progress[module.id] || {
              percent: 0,
              lessonPercent: 0,
              completedTopics: 0,
              completedLessons: 0,
              totalTopics: module.topicCount || 0,
              totalLessons: module.lessonCount || 0,
            };

            const isStarted = (prog.completedLessons || 0) > 0;

            const isCompleted =
              (prog.totalLessons || 0) > 0 &&
              (prog.completedLessons || 0) >= (prog.totalLessons || 0);

            const guestInProgress =
              !user && guestStarted && module.id === 'html';

            return (
              <TouchableOpacity
                key={module.id}
                style={styles.moduleCard}
                onPress={() => router.push(`/modules/${module.id}` as any)}
                activeOpacity={0.85}
              >
                <View
                  style={[
                    styles.innerCard,
                    {
                      backgroundColor: moduleBgLight,
                    },
                  ]}
                >
                  <View style={styles.cardTop}>
                    <View style={styles.cardLeft}>
                      <View
                        style={[
                          styles.badge,
                          {
                            backgroundColor: badgeBg,
                            borderColor: badgeBorder,
                          },
                        ]}
                      >
                        <Text style={[styles.badgeText, { color: levelColor }]}>
                          {levelText}
                        </Text>
                      </View>

                      <Text style={[styles.cardTitle, { color: moduleColor }]}>
                        {loc(module, 'title')}
                      </Text>

                      <Text style={styles.cardDescription}>
                        {loc(module, 'description')}
                      </Text>
                    </View>

                    <Image
                      source={moduleImage}
                      style={styles.cardImage}
                      resizeMode="contain"
                    />
                  </View>

                  <View style={styles.statsRow}>
                    <Image
                      source={require('../../assets/images/task.png')}
                      style={styles.statIcon}
                      resizeMode="contain"
                    />

                    <Text style={styles.statText}>
                      {module.lessonCount || 0} {t('lessons_count')}
                    </Text>

                    <Text style={styles.statDot}>·</Text>

                    <Image
                      source={require('../../assets/images/project.png')}
                      style={styles.statIcon}
                      resizeMode="contain"
                    />

                    <Text style={styles.statText}>
                      {module.projectCount || 0} {t('projects')}
                    </Text>
                  </View>

                  <View style={styles.progressRow}>
                    <Text style={styles.progressLabelCard}>
                      {user
                        ? t('lessons_completed', {
                            done: prog.completedLessons,
                            total: prog.totalLessons,
                          })
                        : t('progress')}
                    </Text>

                    <Text
                      style={[
                        styles.progressPercentCard,
                        {
                          color: moduleColor,
                        },
                      ]}
                    >
                      {user
                        ? `${prog.lessonPercent}%`
                        : guestInProgress
                          ? t('in_progress_home')
                          : '—'}
                    </Text>
                  </View>

                  <View style={styles.progressBarBg2}>
                    <View
                      style={[
                        styles.progressBarFill2,
                        {
                          width:
                            user && prog.lessonPercent > 0
                              ? `${prog.lessonPercent}%`
                              : '1.5%',
                          backgroundColor: moduleColor,
                        },
                      ]}
                    />
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <Text style={styles.topicsLabel}>
                    {t('topics')}:{' '}
                    <Text style={styles.topicsValue}>
                      {user
                        ? `${prog.completedTopics}/${prog.totalTopics}`
                        : `0/${module.topicCount || 0}`}
                    </Text>
                  </Text>

                  <View style={styles.footerActions}>
                    <TouchableOpacity
                      style={[
                        styles.favoriteBtn,
                        isFavorite && {
                          backgroundColor: hexToRgba(moduleColor, 0.14),
                          borderColor: hexToRgba(moduleColor, 0.3),
                        },
                      ]}
                      onPress={() =>
                        isFavorite
                          ? removeFromMyCourses(module.id)
                          : addToMyCourses(module.id)
                      }
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.favoriteBtnText,
                          isFavorite && { color: moduleColor },
                        ]}
                      >
                        {isFavorite ? '★' : '☆'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.btnContinue,
                        {
                          backgroundColor: moduleColor,
                        },
                      ]}
                      onPress={() => router.push(`/modules/${module.id}` as any)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.btnContinueText}>
                        {user
                          ? isCompleted
                            ? t('done')
                            : isStarted
                              ? t('continue')
                              : t('start')
                          : guestInProgress
                            ? t('continue')
                            : t('start')}
                      </Text>

                      <Image
                        source={require('../../assets/images/arrow.png')}
                        style={styles.arrowIcon}
                        resizeMode="contain"
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5FF',
  },

  header: {
    backgroundColor: '#6970DF',
    padding: 24,
    paddingTop: 56,
    paddingBottom: 28,
    overflow: 'hidden',
    marginBottom: 16,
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

  circle2: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: 40,
    right: 80,
  },

  headerTop: {
    zIndex: 1,
  },

  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  greetingTexts: {
    flex: 1,
    paddingRight: 12,
  },

  greeting: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },

  subGreeting: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
  },

  settingsBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  settingsIcon: {
    width: 20,
    height: 20,
    tintColor: '#FFFFFF',
  },

  contentHeader: {
    paddingHorizontal: 20,
    marginBottom: 14,
  },

  screenTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0F141E',
    marginBottom: 4,
  },

  screenSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
  },

  tabsWrap: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 10,
  },

  courseTab: {
    flex: 1,
    minHeight: 46,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    gap: 7,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },

  courseTabActive: {
    backgroundColor: '#6970DF',
    borderColor: '#6970DF',
  },

  courseTabIcon: {
    fontSize: 15,
    color: '#9CA3AF',
    fontWeight: '700',
  },

  courseTabIconActive: {
    color: '#FFFFFF',
  },

  courseTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
  },

  courseTabTextActive: {
    color: '#FFFFFF',
  },

  courseTabCount: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },

  courseTabCountActive: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },

  courseTabCountText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6B7280',
  },

  courseTabCountTextActive: {
    color: '#FFFFFF',
  },

  emptyMyCourses: {
    marginHorizontal: 20,
    marginTop: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },

  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F0F0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  emptyIcon: {
    fontSize: 34,
    color: '#6970DF',
    fontWeight: '700',
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F141E',
    textAlign: 'center',
    marginBottom: 8,
  },

  emptyText: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
  },

  emptyBtn: {
    backgroundColor: '#6970DF',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },

  emptyBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  cardsContainer: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 16,
  },

  moduleCard: {
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    backgroundColor: '#FFFFFF',
    padding: 6,
    paddingBottom: 12,
    gap: 8,
  },

  innerCard: {
    borderRadius: 14,
    padding: 14,
  },

  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },

  cardLeft: {
    flex: 1,
    paddingRight: 8,
  },

  badge: {
    alignSelf: 'flex-start',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 8,
    borderWidth: 1,
  },

  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },

  cardTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 6,
  },

  cardDescription: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 18,
  },

  cardImage: {
    width: 100,
    height: 100,
    marginTop: -4,
  },

  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
    marginBottom: 10,
  },

  statIcon: {
    width: 14,
    height: 14,
  },

  statText: {
    fontSize: 11,
    color: '#6B7280',
  },

  statDot: {
    color: '#D1D5DB',
    fontSize: 14,
    marginHorizontal: 2,
  },

  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
    gap: 8,
  },

  progressLabelCard: {
    flex: 1,
    fontSize: 12,
    color: '#9CA3AF',
  },

  progressPercentCard: {
    fontSize: 12,
    fontWeight: '600',
  },

  progressBarBg2: {
    height: 5,
    backgroundColor: 'rgba(0,0,0,0.08)',
    borderRadius: 3,
    overflow: 'hidden',
  },

  progressBarFill2: {
    height: 5,
    borderRadius: 3,
  },

  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 6,
    gap: 10,
  },

  topicsLabel: {
    flex: 1,
    fontSize: 12,
    color: '#9CA3AF',
  },

  topicsValue: {
    fontWeight: '600',
    color: '#0F141E',
  },

  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  favoriteBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },

  favoriteBtnText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#9CA3AF',
    marginTop: -1,
  },

  btnContinue: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    gap: 6,
  },

  btnContinueText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },

  arrowIcon: {
    width: 14,
    height: 14,
    tintColor: '#FFFFFF',
  },
});