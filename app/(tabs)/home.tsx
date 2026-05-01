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
import { FireModule, getModules, loc } from '../../data/services/firebaseService';

// Локальна UI-конфігурація (кольори, іконки — не міняються)
const MODULE_UI: Record<
  string,
  {
    bgColor: string;
    badgeColor: string;
    badgeTextColor: string;
    image: any;
    descKey: string;
  }
> = {
  html: {
    bgColor: '#FFF0ED',
    badgeColor: '#FFD9D0',
    badgeTextColor: '#FF694B',
    image: require('../../assets/images/html.png'),
    descKey: 'html_desc',
  },
  css: {
    bgColor: '#F0EFFD',
    badgeColor: '#DDD9FF',
    badgeTextColor: '#7B78E8',
    image: require('../../assets/images/css.png'),
    descKey: 'css_desc',
  },
  js: {
    bgColor: '#FFFBEA',
    badgeColor: '#FFF0B3',
    badgeTextColor: '#D4A800',
    image: require('../../assets/images/js.png'),
    descKey: 'js_desc',
  },
};

const GUEST_PROGRESS_KEY = 'guest_visited_first_lesson';

export default function HomeScreen() {
  const [user, setUser] = useState<any>(null);
  const [modules, setModules] = useState<FireModule[]>([]);
  const [progress, setProgress] = useState<Record<string, any>>({});
  const [guestStarted, setGuestStarted] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { t } = useTranslation();

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        setLoading(true);
        try {
          // Завантажуємо модулі з Firebase
          const fbModules = await getModules();
          setModules(fbModules);

          const userData = await AsyncStorage.getItem('user');
          if (userData) {
            const u = JSON.parse(userData);
            setUser(u);

            const result: any = {};
            for (const mod of fbModules) {
              const totalTopics = mod.lessonCount || 0; // lessonCount зберігається в модулі
              const allProgress = db.getAllSync(
                `SELECT topic_id, is_completed FROM progress WHERE user_id = ? AND module_id = ?`,
                [u.id, mod.id],
              ) as { topic_id: string; is_completed: number }[];

              const topicMap: Record<
                string,
                { total: number; completed: number }
              > = {};
              allProgress.forEach((row) => {
                if (!topicMap[row.topic_id])
                  topicMap[row.topic_id] = { total: 0, completed: 0 };
                topicMap[row.topic_id].total += 1;
                if (row.is_completed === 1)
                  topicMap[row.topic_id].completed += 1;
              });
              const completedTopics = Object.values(topicMap).filter(
                (t) => t.total > 0 && t.completed === t.total,
              ).length;
              result[mod.id] = {
                percent:
                  totalTopics > 0
                    ? Math.round((completedTopics / totalTopics) * 100)
                    : 0,
                completedTopics,
                totalTopics,
              };
            }
            setProgress(result);
          } else {
            setUser(null);
            setProgress({});
            const visitedStr = await AsyncStorage.getItem(GUEST_PROGRESS_KEY);
            if (visitedStr) setGuestStarted(JSON.parse(visitedStr).length > 0);
          }
        } catch (e) {
          console.error('Home load error:', e);
        } finally {
          setLoading(false);
        }
      };
      loadData();
    }, []),
  );

  const getMotivation = (percent: number) => {
    if (percent === 0) return t('motivation_0');
    if (percent < 30) return t('motivation_30');
    if (percent < 60) return t('motivation_60');
    if (percent < 100) return t('motivation_100');
    return t('motivation_done');
  };

  const totalProgress =
    modules.reduce((acc, m) => acc + (progress[m.id]?.percent || 0), 0) /
    (modules.length || 1);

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

      <View style={styles.cardsContainer}>
        {modules.map((module) => {
          const ui = MODULE_UI[module.id] ?? MODULE_UI.html;
          const prog = progress[module.id] || {
            percent: 0,
            completedTopics: 0,
            totalTopics: 0,
          };
          const isStarted = prog.percent > 0;
          const isCompleted = prog.percent === 100;
          const guestInProgress = !user && guestStarted && module.id === 'html';

          return (
            <TouchableOpacity
              key={module.id}
              style={styles.moduleCard}
              onPress={() => router.push(`/modules/${module.id}` as any)}
              activeOpacity={0.85}
            >
              <View style={[styles.innerCard, { backgroundColor: ui.bgColor }]}>
                <View style={styles.cardTop}>
                  <View style={styles.cardLeft}>
                    <View
                      style={[styles.badge, { backgroundColor: ui.badgeColor }]}
                    >
                      <Text
                        style={[styles.badgeText, { color: ui.badgeTextColor }]}
                      >
                        {t('beginner')}
                      </Text>
                    </View>
                    <Text style={[styles.cardTitle, { color: module.color }]}>
                      {loc(module, 'title')}
                    </Text>
                    <Text style={styles.cardDescription}>
                      {loc(module, 'description')}
                    </Text>
                  </View>
                  <Image
                    source={ui.image}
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
                    {module.lessonCount} {t('tasks')}
                  </Text>
                  <Text style={styles.statDot}>·</Text>
                  <Image
                    source={require('../../assets/images/project.png')}
                    style={styles.statIcon}
                    resizeMode="contain"
                  />
                  <Text style={styles.statText}>
                    {module.projectCount} {t('projects')}
                  </Text>
                </View>

                <View style={styles.progressRow}>
                  <Text style={styles.progressLabelCard}>{t('progress')}</Text>
                  <Text
                    style={[
                      styles.progressPercentCard,
                      { color: module.color },
                    ]}
                  >
                    {user
                      ? `${prog.percent}%`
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
                          user && prog.percent > 0
                            ? `${prog.percent}%`
                            : '1.5%',
                        backgroundColor: module.color,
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
                      : `${module.lessonCount}`}
                  </Text>
                </Text>
                <TouchableOpacity
                  style={[
                    styles.btnContinue,
                    { backgroundColor: module.color },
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
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5FF' },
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
  headerTop: { zIndex: 1 },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greetingTexts: { flex: 1, paddingRight: 12 },
  greeting: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  subGreeting: { fontSize: 13, color: 'rgba(255,255,255,0.85)' },
  settingsBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsIcon: { width: 20, height: 20, tintColor: '#FFFFFF' },
  cardsContainer: { paddingHorizontal: 20, paddingBottom: 24, gap: 16 },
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
  innerCard: { borderRadius: 14, padding: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  cardLeft: { flex: 1, paddingRight: 8 },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 8,
  },
  badgeText: { fontSize: 11, fontWeight: '600' },
  cardTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 6 },
  cardDescription: { fontSize: 12, color: '#6B7280', lineHeight: 18 },
  cardImage: { width: 100, height: 100, marginTop: -4 },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
    marginBottom: 10,
  },
  statIcon: { width: 14, height: 14 },
  statText: { fontSize: 11, color: '#6B7280' },
  statDot: { color: '#D1D5DB', fontSize: 14, marginHorizontal: 2 },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  progressLabelCard: { fontSize: 12, color: '#9CA3AF' },
  progressPercentCard: { fontSize: 12, fontWeight: '600' },
  progressBarBg2: {
    height: 5,
    backgroundColor: 'rgba(0,0,0,0.08)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill2: { height: 5, borderRadius: 3 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  topicsLabel: { fontSize: 12, color: '#9CA3AF' },
  topicsValue: { fontWeight: '600', color: '#0F141E' },
  btnContinue: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    gap: 6,
  },
  btnContinueText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  arrowIcon: { width: 14, height: 14, tintColor: '#FFFFFF' },
});