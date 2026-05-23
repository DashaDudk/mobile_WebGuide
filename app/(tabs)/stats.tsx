import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dimensions,
  Image,
  LayoutAnimation,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import db from '../../database/db';
import {
  FireModule,
  getLessonsForTopic,
  getModules,
  getTopics,
  loc,
} from '../../data/services/firebaseService';

const { width: SCREEN_W } = Dimensions.get('window');

const FAVORITE_MODULES_PREFIX = 'wg_favorite_modules';

type StatsModule = FireModule & {
  levelColor?: string;
  topicCount?: number;
};

type FlatLesson = {
  lessonId: string;
  lessonTitle: string;
  topicId: string;
  moduleId: string;
};

type FlatTopic = {
  topicId: string;
  moduleId: string;
  lessons: FlatLesson[];
};

type WeakSection = {
  sectionTitle: string;
  missCount: number;
  retryStatus: 'pending' | 'fixed' | 'still_wrong';
};

type TopicQuizResult = {
  topicId: string;
  topicTitle: string;
  correct: number;
  total: number;
  percent: number;
  weakSections: WeakSection[];
};

type ModuleQuizData = {
  moduleId: string;
  moduleTitle: string;
  color: string;
  topics: TopicQuizResult[];
  avgPercent: number;
};

function getFavoritesKey(userId?: string | number | null) {
  return `${FAVORITE_MODULES_PREFIX}_${userId || 'guest'}`;
}

const getLastNDays = (n: number): string[] =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (n - 1 - i));
    return d.toISOString().slice(0, 10);
  });

const getDayLabel = (dateStr: string, short = true, lang = 'uk'): string => {
  const d = new Date(dateStr);
  const short7uk = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const short7en = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  if (short) return lang === 'en' ? short7en[d.getDay()] : short7uk[d.getDay()];

  return `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}`;
};

function DoughnutChart({
  data,
  overallPct,
  size = 160,
}: {
  data: { label: string; value: number; color: string }[];
  overallPct: number;
  size?: number;
}) {
  const { t } = useTranslation();
  const cx = size / 2;
  const cy = size / 2;
  const R = size / 2 - 10;
  const r = R * 0.62;
  const total = data.reduce((a, d) => a + d.value, 0) || 1;

  let startAngle = -Math.PI / 2;

  const slices = data.map((d) => {
    const angle = (d.value / total) * 2 * Math.PI;
    const endAngle = startAngle + angle;

    const x1 = cx + R * Math.cos(startAngle);
    const y1 = cy + R * Math.sin(startAngle);
    const x2 = cx + R * Math.cos(endAngle);
    const y2 = cy + R * Math.sin(endAngle);

    const ix1 = cx + r * Math.cos(startAngle);
    const iy1 = cy + r * Math.sin(startAngle);
    const ix2 = cx + r * Math.cos(endAngle);
    const iy2 = cy + r * Math.sin(endAngle);

    const large = angle > Math.PI ? 1 : 0;

    const path = [
      `M ${x1} ${y1}`,
      `A ${R} ${R} 0 ${large} 1 ${x2} ${y2}`,
      `L ${ix2} ${iy2}`,
      `A ${r} ${r} 0 ${large} 0 ${ix1} ${iy1}`,
      'Z',
    ].join(' ');

    startAngle = endAngle;

    return { ...d, path };
  });

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        {slices.map((s, i) => (
          <Path key={i} d={s.path} fill={s.color} />
        ))}

        {slices.map((_, i) => {
          let a = -Math.PI / 2;

          for (let j = 0; j < i; j++) {
            a += (data[j].value / total) * 2 * Math.PI;
          }

          return (
            <Path
              key={`div-${i}`}
              d={`M ${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)} L ${
                cx + R * Math.cos(a)
              } ${cy + R * Math.sin(a)}`}
              stroke="#FFFFFF"
              strokeWidth={2}
            />
          );
        })}
      </Svg>

      <View
        style={{
          position: 'absolute',
          alignItems: 'center',
          justifyContent: 'center',
          width: r * 2 - 8,
          height: r * 2 - 8,
          borderRadius: r,
        }}
      >
        <Text style={doughnutStyles.centerPct}>{overallPct}%</Text>

        <Text style={doughnutStyles.centerLabel}>
          {t('stats_overall_center')}
        </Text>
      </View>
    </View>
  );
}

const doughnutStyles = StyleSheet.create({
  centerPct: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F141E',
  },

  centerLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 1,
  },
});

function ProgressTab({
  data,
}: {
  data: {
    label: string;
    percent: number;
    color: string;
    completed: number;
    total: number;
  }[];
}) {
  const { t } = useTranslation();

  const totalDone = data.reduce((a, d) => a + d.completed, 0);
  const totalAll = data.reduce((a, d) => a + d.total, 0);

  const overallPct =
    totalAll > 0 ? Math.round((totalDone / totalAll) * 100) : 0;

  const filled = data.filter((d) => d.total > 0);

  const doughnutData =
    filled.length > 0
      ? [
          ...filled.map((d) => ({
            label: d.label,
            value: d.completed > 0 ? d.completed : 0.0001,
            color: d.color,
          })),
          {
            label: t('stats_not_done'),
            value: Math.max(0.0001, totalAll - totalDone),
            color: '#E5E7EB',
          },
        ]
      : [{ label: t('stats_not_done'), value: 1, color: '#E5E7EB' }];

  return (
    <View style={{ gap: 16 }}>
      <View style={progressStyles.doughnutRow}>
        <DoughnutChart data={doughnutData} overallPct={overallPct} size={160} />

        <View style={progressStyles.legendCol}>
          {filled.map((mod, i) => (
            <View key={i} style={progressStyles.legendItem}>
              <View
                style={[
                  progressStyles.legendDot,
                  { backgroundColor: mod.color },
                ]}
              />

              <View style={{ flex: 1 }}>
                <View style={progressStyles.legendLabelRow}>
                  <Text style={progressStyles.legendTitle}>{mod.label}</Text>

                  <Text
                    style={[progressStyles.legendPct, { color: mod.color }]}
                  >
                    {mod.percent}%
                  </Text>
                </View>

                <View
                  style={[
                    progressStyles.miniTrack,
                    { backgroundColor: mod.color + '22' },
                  ]}
                >
                  <View
                    style={[
                      progressStyles.miniFill,
                      {
                        width: `${mod.percent}%`,
                        backgroundColor: mod.color,
                      },
                    ]}
                  />
                </View>

                <Text style={progressStyles.legendSub}>
                  {mod.completed}/{mod.total} {t('topics')}
                </Text>
              </View>
            </View>
          ))}

          {data
            .filter((d) => d.total === 0)
            .map((mod, i) => (
              <View key={`cs-${i}`} style={progressStyles.legendItem}>
                <View
                  style={[
                    progressStyles.legendDot,
                    { backgroundColor: '#D1D5DB' },
                  ]}
                />

                <View>
                  <Text style={progressStyles.legendTitle}>{mod.label}</Text>

                  <Text style={progressStyles.legendComingSoon}>
                    {t('stats_coming_soon')}
                  </Text>
                </View>
              </View>
            ))}
        </View>
      </View>

      <View style={progressStyles.overallCard}>
        <View style={progressStyles.overallRow}>
          <Text style={progressStyles.overallLabel}>
            {t('stats_overall_label')}
          </Text>

          <Text style={progressStyles.overallPct}>{overallPct}%</Text>
        </View>

        <View style={progressStyles.overallTrack}>
          <View
            style={[progressStyles.overallFill, { width: `${overallPct}%` }]}
          />
        </View>

        <Text style={progressStyles.overallSub}>
          {t('stats_topics_done', { done: totalDone, total: totalAll })}
        </Text>
      </View>
    </View>
  );
}

const progressStyles = StyleSheet.create({
  doughnutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#FAFAFA',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },

  legendCol: {
    flex: 1,
    gap: 12,
  },

  legendItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },

  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 3,
    flexShrink: 0,
  },

  legendLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },

  legendTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F141E',
  },

  legendPct: {
    fontSize: 13,
    fontWeight: '700',
  },

  miniTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 3,
  },

  miniFill: {
    height: 6,
    borderRadius: 3,
  },

  legendSub: {
    fontSize: 10,
    color: '#9CA3AF',
  },

  legendComingSoon: {
    fontSize: 11,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },

  overallCard: {
    backgroundColor: '#F0EFFD',
    borderRadius: 16,
    padding: 16,
  },

  overallRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },

  overallLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F141E',
  },

  overallPct: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#6970DF',
  },

  overallTrack: {
    height: 10,
    backgroundColor: '#DDD9F9',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 8,
  },

  overallFill: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#6970DF',
  },

  overallSub: {
    fontSize: 12,
    color: '#6970DF',
  },
});
function TestingTab({ data }: { data: ModuleQuizData[] }) {
  const { t } = useTranslation();
  const [expandedModule, setExpandedModule] = useState<string | null>(null);
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);
  const [selectedBar, setSelectedBar] = useState<{
    moduleId: string;
    topicId: string;
  } | null>(null);

  const hasAny = data.some((m) => m.topics.length > 0);

  const toggleModule = (moduleId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedModule((prev) => (prev === moduleId ? null : moduleId));
    setExpandedTopic(null);
    setSelectedBar(null);
  };

  const toggleTopic = (topicId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedTopic((prev) => (prev === topicId ? null : topicId));
  };

  const getBarColor = (pct: number) =>
    pct >= 80 ? '#22C55E' : pct >= 60 ? '#F59E0B' : '#EF4444';

  if (!hasAny) {
    return (
      <View style={testStyles.empty}>
        <Image
          source={require('../../assets/images/search-statistic.png')}
          style={testStyles.emptyIcon}
          resizeMode="contain"
        />

        <Text style={testStyles.emptyText}>{t('stats_no_quiz')}</Text>

        <Text style={testStyles.emptyHint}>{t('stats_no_quiz_hint')}</Text>
      </View>
    );
  }

  const renderBarChart = (
    topics: TopicQuizResult[],
    color: string,
    moduleId: string,
  ) => {
    const BAR_H = 175;
    const svgW = SCREEN_W - 64 - 32;
    const BAR_W = 32;
    const BAR_GAP = 10;
    const STEP = BAR_W + BAR_GAP;
    const AXIS_Y = BAR_H - 20;
    const TOP_GUARD = 22;
    const totalW = Math.max(svgW, topics.length * STEP + 48);

    return (
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Svg width={totalW} height={BAR_H + 32}>
            {[0, 25, 50, 75, 100].map((val) => {
              const y = AXIS_Y - (val / 100) * (AXIS_Y - TOP_GUARD);

              return (
                <G key={val}>
                  <Path
                    d={`M 24 ${y} H ${totalW - 4}`}
                    stroke="#F0F0F0"
                    strokeWidth={1}
                  />

                  <SvgText
                    x={20}
                    y={y + 4}
                    fontSize={9}
                    fill="#C4C4C4"
                    textAnchor="end"
                  >
                    {val}
                  </SvgText>
                </G>
              );
            })}

            {topics.map((topic, i) => {
              const barH = Math.max(
                4,
                (topic.percent / 100) * (AXIS_Y - TOP_GUARD),
              );

              const x = 28 + i * STEP;
              const y = AXIS_Y - barH;
              const barColor = getBarColor(topic.percent);

              const isSelected =
                selectedBar?.moduleId === moduleId &&
                selectedBar?.topicId === topic.topicId;

              const shortLabel = topic.topicTitle.slice(0, 6);

              return (
                <G
                  key={i}
                  onPress={() =>
                    setSelectedBar(
                      isSelected ? null : { moduleId, topicId: topic.topicId },
                    )
                  }
                >
                  {isSelected && (
                    <Rect
                      x={x - 4}
                      y={TOP_GUARD}
                      width={BAR_W + 8}
                      height={AXIS_Y - TOP_GUARD}
                      rx={6}
                      fill={barColor}
                      opacity={0.1}
                    />
                  )}

                  <Rect
                    x={x}
                    y={y}
                    width={BAR_W}
                    height={barH}
                    rx={5}
                    fill={barColor}
                    opacity={isSelected ? 1 : 0.75}
                  />

                  <SvgText
                    x={x + BAR_W / 2}
                    y={y - 6}
                    fontSize={10}
                    fontWeight="bold"
                    fill={barColor}
                    textAnchor="middle"
                  >
                    {topic.percent}%
                  </SvgText>

                  <SvgText
                    x={x + BAR_W / 2}
                    y={AXIS_Y + 14}
                    fontSize={9}
                    fill={isSelected ? barColor : '#9CA3AF'}
                    fontWeight={isSelected ? 'bold' : 'normal'}
                    textAnchor="middle"
                  >
                    {shortLabel}
                  </SvgText>
                </G>
              );
            })}

            <Path
              d={`M 24 ${AXIS_Y} H ${totalW - 4}`}
              stroke="#E5E7EB"
              strokeWidth={1}
            />
          </Svg>
        </ScrollView>

        {selectedBar?.moduleId === moduleId &&
          (() => {
            const sel = topics.find((t) => t.topicId === selectedBar.topicId);

            if (!sel) return null;

            const barColor = getBarColor(sel.percent);

            return (
              <View style={[testStyles.tooltip, { borderLeftColor: barColor }]}>
                <Text style={[testStyles.tooltipPct, { color: barColor }]}>
                  {sel.percent}%
                </Text>

                <Text style={testStyles.tooltipTitle} numberOfLines={2}>
                  {sel.topicTitle}
                </Text>
              </View>
            );
          })()}
      </View>
    );
  };

  return (
    <View style={{ gap: 10 }}>
      <View style={testStyles.legend}>
        {[
          { color: '#22C55E', label: t('stats_legend_good') },
          { color: '#F59E0B', label: t('stats_legend_ok') },
          { color: '#EF4444', label: t('stats_legend_bad') },
        ].map((l, i) => (
          <View key={i} style={testStyles.legendItem}>
            <View
              style={[testStyles.legendDot, { backgroundColor: l.color }]}
            />

            <Text style={testStyles.legendText}>{l.label}</Text>
          </View>
        ))}
      </View>

      {data.map((mod) => {
        const isModOpen = expandedModule === mod.moduleId;
        const hasTopics = mod.topics.length > 0;

        return (
          <View
            key={mod.moduleId}
            style={[testStyles.modBlock, { borderLeftColor: mod.color }]}
          >
            <TouchableOpacity
              style={testStyles.modHeader}
              onPress={() => hasTopics && toggleModule(mod.moduleId)}
              activeOpacity={hasTopics ? 0.7 : 1}
            >
              <View
                style={[
                  testStyles.modBadge,
                  { backgroundColor: mod.color + '18' },
                ]}
              >
                <Text style={[testStyles.modBadgeText, { color: mod.color }]}>
                  {mod.moduleTitle}
                </Text>
              </View>

              {hasTopics ? (
                <View style={testStyles.modHeaderRight}>
                  <View
                    style={[
                      testStyles.avgBadge,
                      {
                        backgroundColor:
                          mod.avgPercent >= 80
                            ? '#DCFCE7'
                            : mod.avgPercent >= 60
                              ? '#FEF9C3'
                              : '#FEE2E2',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        testStyles.avgText,
                        {
                          color:
                            mod.avgPercent >= 80
                              ? '#166534'
                              : mod.avgPercent >= 60
                                ? '#92400E'
                                : '#991B1B',
                        },
                      ]}
                    >
                      {mod.avgPercent}%
                    </Text>
                  </View>

                  <Image
                    source={require('../../assets/images/arrow-back.png')}
                    style={[
                      testStyles.chevronIcon,
                      {
                        transform: [{ rotate: isModOpen ? '90deg' : '-90deg' }],
                      },
                    ]}
                    resizeMode="contain"
                  />
                </View>
              ) : (
                <Text style={testStyles.noQuizText}>{t('stats_no_tests')}</Text>
              )}
            </TouchableOpacity>

            {isModOpen && hasTopics && (
              <View style={testStyles.modBody}>
                <View style={testStyles.chartWrap}>
                  {renderBarChart(mod.topics, mod.color, mod.moduleId)}
                </View>

                {mod.topics.map((topic) => {
                  const isTopicOpen = expandedTopic === topic.topicId;
                  const pct = topic.percent;
                  const barColor = getBarColor(pct);
                  const bgColor =
                    pct >= 80 ? '#F0FDF4' : pct >= 60 ? '#FFFBEB' : '#FEF2F2';

                  return (
                    <View key={topic.topicId} style={testStyles.topicBlock}>
                      <TouchableOpacity
                        style={[
                          testStyles.topicHeader,
                          { backgroundColor: bgColor },
                        ]}
                        onPress={() => toggleTopic(topic.topicId)}
                        activeOpacity={0.75}
                      >
                        <View style={testStyles.topicHeaderLeft}>
                          <Text style={testStyles.topicTitle} numberOfLines={2}>
                            {topic.topicTitle}
                          </Text>

                          <View style={testStyles.topicTrackWrap}>
                            <View style={testStyles.topicTrack}>
                              <View
                                style={[
                                  testStyles.topicFill,
                                  {
                                    width: `${pct}%`,
                                    backgroundColor: barColor,
                                  },
                                ]}
                              />
                            </View>

                            <Text
                              style={[testStyles.topicPct, { color: barColor }]}
                            >
                              {pct}%
                            </Text>
                          </View>

                          <Text style={testStyles.topicSmall}>
                            {t('quiz_result_correct')} {topic.correct}/
                            {topic.total} {t('quiz_result_total')}
                          </Text>
                        </View>

                        <Image
                          source={require('../../assets/images/arrow-back.png')}
                          style={[
                            testStyles.topicChevronIcon,
                            {
                              tintColor: barColor,
                              transform: [
                                { rotate: isTopicOpen ? '90deg' : '-90deg' },
                              ],
                            },
                          ]}
                          resizeMode="contain"
                        />
                      </TouchableOpacity>

                      {isTopicOpen && (
                        <View style={testStyles.topicDetails}>
                          {topic.total - topic.correct > 0 ? (
                            <>
                              <Text style={testStyles.detailsLabel}>
                                {t('stats_errors_title')}
                              </Text>

                              {topic.weakSections.length > 0 ? (
                                (
                                  ['still_wrong', 'pending', 'fixed'] as (
                                    | 'still_wrong'
                                    | 'pending'
                                    | 'fixed'
                                  )[]
                                ).map((status) => {
                                  const group = topic.weakSections.filter(
                                    (ws) => ws.retryStatus === status,
                                  );

                                  if (group.length === 0) return null;

                                  const dotColor =
                                    status === 'still_wrong'
                                      ? '#EF4444'
                                      : status === 'fixed'
                                        ? '#22C55E'
                                        : '#F59E0B';

                                  const hint =
                                    status === 'still_wrong'
                                      ? t('quiz_priority_high_hint')
                                      : status === 'fixed'
                                        ? t('quiz_miss_one')
                                        : t('quiz_priority_low_hint');

                                  return (
                                    <View key={status}>
                                      <View style={testStyles.groupLabelRow}>
                                        <View
                                          style={[
                                            testStyles.groupLabelDot,
                                            { backgroundColor: dotColor },
                                          ]}
                                        />

                                        <Text
                                          style={[
                                            testStyles.groupLabelText,
                                            { color: dotColor },
                                          ]}
                                        >
                                          {hint}
                                        </Text>
                                      </View>

                                      {group.map((ws, wi) => (
                                        <View
                                          key={wi}
                                          style={[
                                            testStyles.weakItem,
                                            status === 'still_wrong'
                                              ? testStyles.weakHigh
                                              : status === 'fixed'
                                                ? testStyles.weakFixed
                                                : testStyles.weakLow,
                                          ]}
                                        >
                                          <Text style={testStyles.weakTitle}>
                                            {ws.sectionTitle}
                                          </Text>
                                        </View>
                                      ))}
                                    </View>
                                  );
                                })
                              ) : (
                                <View style={testStyles.weakItem}>
                                  <Text style={testStyles.weakHint}>
                                    {t('stats_repeat_hint')}
                                  </Text>
                                </View>
                              )}
                            </>
                          ) : (
                            <View style={testStyles.perfectRow}>
                              <Text style={testStyles.perfectText}>
                                {t('stats_all_correct')}
                              </Text>
                            </View>
                          )}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const testStyles = StyleSheet.create({
  empty: { paddingVertical: 32, alignItems: 'center', gap: 8 },
  emptyIcon: { width: 48, height: 48, marginBottom: 8 },
  emptyText: { fontSize: 14, fontWeight: '600', color: '#374151' },

  emptyHint: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    paddingHorizontal: 16,
  },

  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 9, height: 9, borderRadius: 2 },
  legendText: { fontSize: 11, color: '#6B7280' },

  modBlock: {
    borderLeftWidth: 3,
    borderRadius: 14,
    backgroundColor: '#FAFAFA',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },

  modHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },

  modBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  modBadgeText: { fontSize: 13, fontWeight: '700' },
  modHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avgBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  avgText: { fontSize: 13, fontWeight: '700' },
  chevronIcon: { width: 14, height: 14, tintColor: '#374151' },
  noQuizText: { fontSize: 12, color: '#9CA3AF' },
  modBody: { paddingHorizontal: 12, paddingBottom: 12, gap: 8 },

  chartWrap: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 8,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },

  topicBlock: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },

  topicHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 8,
  },

  topicHeaderLeft: { flex: 1 },

  topicTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F141E',
    marginBottom: 6,
  },

  topicTrackWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },

  topicTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(0,0,0,0.08)',
    borderRadius: 3,
    overflow: 'hidden',
  },

  topicFill: { height: 6, borderRadius: 3 },

  topicPct: {
    fontSize: 13,
    fontWeight: '800',
    minWidth: 36,
    textAlign: 'right',
  },

  topicSmall: { fontSize: 11, color: '#6B7280' },
  topicChevronIcon: { width: 12, height: 12, flexShrink: 0 },
  topicDetails: { padding: 12, backgroundColor: '#FFFFFF', gap: 6 },

  detailsLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 4,
  },

  groupLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    marginBottom: 4,
  },

  groupLabelDot: { width: 7, height: 7, borderRadius: 4, flexShrink: 0 },
  groupLabelText: { fontSize: 11, fontWeight: '700', flex: 1 },

  weakItem: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 4,
  },

  weakHigh: {
    backgroundColor: '#FEF2F2',
    borderLeftWidth: 3,
    borderLeftColor: '#EF4444',
  },

  weakLow: {
    backgroundColor: '#FFFBEB',
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
  },

  weakFixed: {
    backgroundColor: '#F0FDF4',
    borderLeftWidth: 3,
    borderLeftColor: '#22C55E',
  },

  weakTitle: { fontSize: 13, fontWeight: '600', color: '#0F141E' },
  weakHint: { fontSize: 11, color: '#6B7280' },

  perfectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
  },

  perfectText: { fontSize: 12, color: '#166534', fontWeight: '600' },

  tooltip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F9F9FF',
    borderLeftWidth: 3,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 6,
  },

  tooltipPct: { fontSize: 18, fontWeight: 'bold', minWidth: 44 },

  tooltipTitle: {
    flex: 1,
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
    lineHeight: 17,
  },
});
function ActivityTab({
  data7,
  data30,
}: {
  data7: { date: string; count: number }[];
  data30: { date: string; count: number }[];
}) {
  const { t, i18n } = useTranslation();
  const [period, setPeriod] = useState<'7' | '30'>('7');

  const data = period === '7' ? data7 : data30;
  const CHART_W = SCREEN_W - 64;
  const maxVal = Math.max(...data.map((d) => d.count), 1);
  const H = 110;
  const W = CHART_W - 40;
  const step = data.length > 1 ? W / (data.length - 1) : W;

  const points = data.map((d, i) => ({
    x: i * step,
    y: H - (d.count / maxVal) * (H * 0.85),
    count: d.count,
    label: getDayLabel(d.date, period === '7', i18n.language),
    showLabel: period === '7' || i % 5 === 0 || i === data.length - 1,
  }));

  const totalActivity = data.reduce((a, d) => a + d.count, 0);
  const activeDays = data.filter((d) => d.count > 0).length;

  const linePath =
    points.length > 1
      ? points
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${30 + p.x} ${p.y}`)
          .join(' ')
      : '';

  const areaPath =
    points.length > 1
      ? `${linePath} L ${30 + points[points.length - 1].x} ${H} L ${
          30 + points[0].x
        } ${H} Z`
      : '';

  return (
    <View style={{ gap: 16 }}>
      <View style={actStyles.periodRow}>
        {(['7', '30'] as ('7' | '30')[]).map((p) => (
          <TouchableOpacity
            key={p}
            style={[
              actStyles.periodBtn,
              period === p && actStyles.periodBtnActive,
            ]}
            onPress={() => setPeriod(p)}
          >
            <Text
              style={[
                actStyles.periodText,
                period === p && actStyles.periodTextActive,
              ]}
            >
              {p === '7' ? t('stats_days_7') : t('stats_days_30')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={actStyles.miniMetrics}>
        <View style={actStyles.miniMetric}>
          <Text style={actStyles.miniMetricVal}>{totalActivity}</Text>

          <Text style={actStyles.miniMetricLabel}>
            {t('stats_lessons_period')}
          </Text>
        </View>

        <View style={actStyles.miniMetricDivider} />

        <View style={actStyles.miniMetric}>
          <Text style={actStyles.miniMetricVal}>{activeDays}</Text>

          <Text style={actStyles.miniMetricLabel}>
            {t('stats_active_days')}
          </Text>
        </View>

        <View style={actStyles.miniMetricDivider} />

        <View style={actStyles.miniMetric}>
          <Text style={actStyles.miniMetricVal}>
            {activeDays > 0 ? Math.round(totalActivity / activeDays) : 0}
          </Text>

          <Text style={actStyles.miniMetricLabel}>
            {t('stats_lessons_per_day')}
          </Text>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Svg width={Math.max(CHART_W, data.length * 22 + 40)} height={H + 36}>
          {[0, 0.33, 0.66, 1].map((frac, i) => (
            <Path
              key={i}
              d={`M 30 ${H * (1 - frac) * 0.85} H ${
                Math.max(CHART_W, data.length * 22 + 40) - 4
              }`}
              stroke="#E5E7EB"
              strokeWidth={1}
            />
          ))}

          {[0, Math.ceil(maxVal / 2), maxVal].map((val, i) => (
            <SvgText
              key={i}
              x={26}
              y={H - (val / maxVal) * (H * 0.85) + 4}
              fontSize={9}
              fill="#9CA3AF"
              textAnchor="end"
            >
              {val}
            </SvgText>
          ))}

          {areaPath ? (
            <Path d={areaPath} fill="#6970DF" opacity={0.08} />
          ) : null}

          {linePath ? (
            <Path
              d={linePath}
              stroke="#6970DF"
              strokeWidth={2.5}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}

          {points.map((p, i) => (
            <G key={i}>
              <Circle
                cx={30 + p.x}
                cy={p.y}
                r={5}
                fill={p.count > 0 ? '#6970DF' : '#E5E7EB'}
                stroke="#FFFFFF"
                strokeWidth={2}
              />

              {p.showLabel && (
                <SvgText
                  x={30 + p.x}
                  y={H + 24}
                  fontSize={9}
                  fill="#9CA3AF"
                  textAnchor="middle"
                >
                  {p.label}
                </SvgText>
              )}

              {p.count > 0 && (
                <SvgText
                  x={30 + p.x}
                  y={p.y - 9}
                  fontSize={10}
                  fontWeight="bold"
                  fill="#6970DF"
                  textAnchor="middle"
                >
                  {p.count}
                </SvgText>
              )}
            </G>
          ))}
        </Svg>
      </ScrollView>

      {totalActivity === 0 && (
        <Text style={{ fontSize: 13, color: '#9CA3AF', textAlign: 'center' }}>
          {t('stats_no_activity')}
        </Text>
      )}
    </View>
  );
}

const actStyles = StyleSheet.create({
  periodRow: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    padding: 3,
    alignSelf: 'flex-start',
    gap: 3,
  },

  periodBtn: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 8 },

  periodBtnActive: {
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },

  periodText: { fontSize: 13, color: '#9CA3AF', fontWeight: '600' },
  periodTextActive: { color: '#6970DF' },

  miniMetrics: {
    flexDirection: 'row',
    backgroundColor: '#F5F5FF',
    borderRadius: 14,
    padding: 14,
  },

  miniMetric: { flex: 1, alignItems: 'center' },
  miniMetricDivider: { width: 1, backgroundColor: '#E5E7EB' },

  miniMetricVal: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#6970DF',
    marginBottom: 2,
  },

  miniMetricLabel: { fontSize: 10, color: '#9CA3AF', textAlign: 'center' },
});

function MetricCard({
  value,
  label,
  sub,
  color,
}: {
  value: string;
  label: string;
  sub?: string;
  color: string;
}) {
  return (
    <View style={metricStyles.card}>
      <Text style={[metricStyles.value, { color }]}>{value}</Text>

      <Text style={metricStyles.label}>{label}</Text>

      {sub ? <Text style={metricStyles.sub}>{sub}</Text> : null}
    </View>
  );
}

const metricStyles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },

  value: { fontSize: 24, fontWeight: 'bold', marginBottom: 4 },
  label: { fontSize: 11, color: '#6B7280', lineHeight: 16 },
  sub: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
});

export default function StatsScreen() {
  const { t, i18n } = useTranslation();

  const [isGuest, setIsGuest] = useState(false);
  const [hasFavoriteCourses, setHasFavoriteCourses] = useState(true);

  const [totalCompleted, setTotalCompleted] = useState(0);
  const [totalLessons, setTotalLessons] = useState(0);
  const [streakDays, setStreakDays] = useState(0);

  const [moduleProgressData, setModuleProgressData] = useState<
    {
      label: string;
      percent: number;
      color: string;
      completed: number;
      total: number;
    }[]
  >([]);

  const [moduleQuizData, setModuleQuizData] = useState<ModuleQuizData[]>([]);

  const [activityData7, setActivityData7] = useState<
    { date: string; count: number }[]
  >([]);

  const [activityData30, setActivityData30] = useState<
    { date: string; count: number }[]
  >([]);

  const [activeTab, setActiveTab] = useState<
    'testing' | 'modules' | 'activity'
  >('modules');

  const lang = i18n.language.startsWith('uk') ? 'uk' : 'en';

  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        try {
          const userData = await AsyncStorage.getItem('user');

          if (!userData) {
            setIsGuest(true);
            setHasFavoriteCourses(false);
            setTotalCompleted(0);
            setTotalLessons(0);
            setStreakDays(0);
            setModuleProgressData([]);
            setModuleQuizData([]);
            setActivityData7(getLastNDays(7).map((date) => ({ date, count: 0 })));
            setActivityData30(
              getLastNDays(30).map((date) => ({ date, count: 0 })),
            );
            return;
          }

          const u = JSON.parse(userData);
          setIsGuest(false);

          const allModules = (await getModules()) as StatsModule[];
          const favoritesKey = getFavoritesKey(u.id);
          const favoritesRaw = await AsyncStorage.getItem(favoritesKey);

          const savedFavoriteIds: string[] = favoritesRaw
            ? JSON.parse(favoritesRaw)
            : [];

          const favoriteModules = allModules.filter((module) =>
            savedFavoriteIds.includes(module.id),
          );

          setHasFavoriteCourses(favoriteModules.length > 0);

          if (favoriteModules.length === 0) {
            setTotalCompleted(0);
            setTotalLessons(0);
            setStreakDays(0);
            setModuleProgressData([]);
            setModuleQuizData([]);
            setActivityData7(getLastNDays(7).map((date) => ({ date, count: 0 })));
            setActivityData30(
              getLastNDays(30).map((date) => ({ date, count: 0 })),
            );
            return;
          }

          const loadedTopics: FlatTopic[] = [];
          const loadedLessons: FlatLesson[] = [];

          for (const mod of favoriteModules) {
            const fbTopics = await getTopics(mod.id);

            for (const topic of fbTopics) {
              const fbLessons = await getLessonsForTopic(mod.id, topic.id);

              const topicLessons: FlatLesson[] = fbLessons.map((lesson) => ({
                lessonId: lesson.id,
                lessonTitle: lang === 'uk' ? lesson.title_uk : lesson.title_en,
                topicId: topic.id,
                moduleId: mod.id,
              }));

              loadedTopics.push({
                topicId: topic.id,
                moduleId: mod.id,
                lessons: topicLessons,
              });

              loadedLessons.push(...topicLessons);
            }
          }
                    const moduleData = favoriteModules.map((mod) => {
            const modTopics = loadedTopics.filter((t) => t.moduleId === mod.id);
            const total = modTopics.length;

            if (total === 0) {
              return {
                label: loc(mod, 'title') || mod.id,
                percent: 0,
                color: mod.color || '#6970DF',
                completed: 0,
                total: 0,
              };
            }

            const rows = db.getAllSync(
              `SELECT topic_id, is_completed FROM progress WHERE user_id = ? AND module_id = ?`,
              [u.id, mod.id],
            ) as { topic_id: string; is_completed: number }[];

            const topicMap: Record<string, { done: number; total: number }> = {};

            modTopics.forEach((topic) => {
              topic.lessons.forEach((lesson) => {
                if (!topicMap[topic.topicId]) {
                  topicMap[topic.topicId] = { done: 0, total: 0 };
                }

                topicMap[topic.topicId].total += 1;

                const found = rows.find((row) => row.topic_id === lesson.lessonId);

                if (found?.is_completed === 1) {
                  topicMap[topic.topicId].done += 1;
                }
              });
            });

            const completedTopics = Object.values(topicMap).filter(
              (topic) => topic.total > 0 && topic.done === topic.total,
            ).length;

            return {
              label: loc(mod, 'title') || mod.id,
              percent: Math.round((completedTopics / total) * 100),
              color: mod.color || '#6970DF',
              completed: completedTopics,
              total,
            };
          });

          setModuleProgressData(moduleData);

          const favoriteLessonIds = new Set(
            loadedLessons.map((lesson) => lesson.lessonId),
          );

          let completedSelectedLessons = 0;

          for (const mod of favoriteModules) {
            const rows = db.getAllSync(
              `SELECT topic_id, is_completed FROM progress WHERE user_id = ? AND module_id = ? AND is_completed = 1`,
              [u.id, mod.id],
            ) as { topic_id: string; is_completed: number }[];

            completedSelectedLessons += rows.filter((row) =>
              favoriteLessonIds.has(row.topic_id),
            ).length;
          }

          setTotalCompleted(completedSelectedLessons);
          setTotalLessons(loadedLessons.length);

          const quizRows = db.getAllSync(
            `SELECT topic_id, MAX(CASE WHEN question_id = 'summary' THEN is_correct END) as correct, MAX(CASE WHEN question_id = 'total' THEN is_correct END) as total FROM quiz_results WHERE user_id = ? GROUP BY topic_id`,
            [u.id],
          ) as { topic_id: string; correct: number; total: number }[];

          const weakRows = db.getAllSync(
            `SELECT topic_id, section_title, miss_count, retry_status FROM quiz_weak_sections WHERE user_id = ?`,
            [u.id],
          ) as {
            topic_id: string;
            section_title: string;
            miss_count: number;
            retry_status: 'pending' | 'fixed' | 'still_wrong';
          }[];

          const weakMap: Record<string, WeakSection[]> = {};

          weakRows.forEach((row) => {
            if (!favoriteLessonIds.has(row.topic_id)) return;

            if (!weakMap[row.topic_id]) {
              weakMap[row.topic_id] = [];
            }

            weakMap[row.topic_id].push({
              sectionTitle: row.section_title,
              missCount: row.miss_count,
              retryStatus: row.retry_status,
            });
          });

          const modQuizMap: Record<string, TopicQuizResult[]> = {};

          quizRows.forEach((row) => {
            if (!row.total || row.total === 0) return;
            if (!favoriteLessonIds.has(row.topic_id)) return;

            const lessonMeta = loadedLessons.find(
              (lesson) => lesson.lessonId === row.topic_id,
            );

            if (!lessonMeta) return;

            const moduleId = lessonMeta.moduleId;

            if (!modQuizMap[moduleId]) {
              modQuizMap[moduleId] = [];
            }

            modQuizMap[moduleId].push({
              topicId: row.topic_id,
              topicTitle: lessonMeta.lessonTitle,
              correct: row.correct ?? 0,
              total: row.total,
              percent: Math.round(((row.correct ?? 0) / row.total) * 100),
              weakSections: weakMap[row.topic_id] ?? [],
            });
          });

          setModuleQuizData(
            favoriteModules.map((mod) => {
              const topics = modQuizMap[mod.id] ?? [];

              return {
                moduleId: mod.id,
                moduleTitle: loc(mod, 'title') || mod.id,
                color: mod.color || '#6970DF',
                topics,
                avgPercent:
                  topics.length > 0
                    ? Math.round(
                        topics.reduce((acc, topic) => acc + topic.percent, 0) /
                          topics.length,
                      )
                    : 0,
              };
            }),
          );

          const last30 = getLastNDays(30);

          const actRows = db.getAllSync(
            `SELECT date, topics_completed FROM learning_activity WHERE user_id = ? AND date >= ?`,
            [u.id, last30[0]],
          ) as { date: string; topics_completed: number }[];

          const completedRows = db.getAllSync(
            `SELECT topic_id FROM progress WHERE user_id = ? AND is_completed = 1`,
            [u.id],
          ) as { topic_id: string }[];

          const hasAnySelectedProgress = completedRows.some((row) =>
            favoriteLessonIds.has(row.topic_id),
          );

          const actMap: Record<string, number> = {};

          if (hasAnySelectedProgress) {
            actRows.forEach((row) => {
              actMap[row.date] = row.topics_completed;
            });
          }

          setActivityData7(
            getLastNDays(7).map((date) => ({
              date,
              count: actMap[date] ?? 0,
            })),
          );

          setActivityData30(
            last30.map((date) => ({
              date,
              count: actMap[date] ?? 0,
            })),
          );

          let streak = 0;

          for (let i = 0; i < 30; i++) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const ds = d.toISOString().slice(0, 10);

            if ((actMap[ds] ?? 0) > 0) {
              streak++;
            } else if (i > 0) {
              break;
            }
          }

          setStreakDays(streak);
        } catch (e) {
          console.error('Stats load error:', e);
        }
      };

      load();
    }, [lang]),
  );

  if (isGuest) {
    return (
      <View style={styles.guestContainer}>
        <View style={styles.guestCard}>
          <Image
            source={require('../../assets/images/search-statistic.png')}
            style={styles.guestIcon}
            resizeMode="contain"
          />

          <Text style={styles.guestTitle}>{t('stats_guest_title')}</Text>

          <Text style={styles.guestText}>{t('stats_guest_text')}</Text>
        </View>
      </View>
    );
  }

  if (!hasFavoriteCourses) {
    return (
      <View style={styles.guestContainer}>
        <View style={styles.guestCard}>
          <View style={styles.emptyCoursesIconWrap}>
            <Text style={styles.emptyCoursesIcon}>☆</Text>
          </View>

          <Text style={styles.guestTitle}>
            {t('my_courses_empty_title', {
              defaultValue: 'Мої курси поки порожні',
            })}
          </Text>

          <Text style={styles.guestText}>
            {t('my_courses_empty_text', {
              defaultValue:
                'Оберіть та додайте з вкладки “Усі” модуль, який хочете опанувати.',
            })}
          </Text>
        </View>
      </View>
    );
  }

  const tabs: { key: 'modules' | 'testing' | 'activity'; label: string }[] = [
    { key: 'modules', label: t('stats_tab_progress') },
    { key: 'testing', label: t('stats_tab_testing') },
    { key: 'activity', label: t('stats_tab_activity') },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.circle1} />
        <View style={styles.circle2} />

        <Text style={styles.headerTitle}>{t('stats_title')}</Text>

        <Text style={styles.headerSub}>{t('stats_subtitle')}</Text>
      </View>

      <View style={styles.metricsGrid}>
        <MetricCard
          value={`${totalCompleted}`}
          label={t('stats_lessons_done')}
          sub={`${t('stats_from')} ${totalLessons}`}
          color="#6970DF"
        />

        <MetricCard
          value={`${streakDays}`}
          label={t('stats_streak_label')}
          sub={t('stats_streak_sub')}
          color="#FF694B"
        />
      </View>

      <View style={styles.tabsRow}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab.key && styles.tabTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.chartCard}>
        {activeTab === 'modules' && (
          <>
            <Text style={styles.chartTitle}>{t('stats_progress_title')}</Text>

            <Text style={styles.chartSub}>{t('stats_progress_sub')}</Text>

            <ProgressTab data={moduleProgressData} />
          </>
        )}

        {activeTab === 'testing' && (
          <>
            <Text style={styles.chartTitle}>{t('stats_testing_title')}</Text>

            <View style={styles.chartSubRow}>
              <Text style={styles.chartSub}>{t('stats_expand_module')}</Text>

              <Image
                source={require('../../assets/images/arrow.png')}
                style={styles.chartSubArrow}
                resizeMode="contain"
              />

              <Text style={styles.chartSub}>{t('stats_expand_lesson')}</Text>

              <Image
                source={require('../../assets/images/arrow.png')}
                style={styles.chartSubArrow}
                resizeMode="contain"
              />

              <Text style={styles.chartSub}>{t('stats_expand_details')}</Text>
            </View>

            <TestingTab data={moduleQuizData} />
          </>
        )}

        {activeTab === 'activity' && (
          <>
            <Text style={styles.chartTitle}>{t('stats_activity_title')}</Text>

            <Text style={styles.chartSub}>{t('stats_activity_sub')}</Text>

            <ActivityTab data7={activityData7} data30={activityData30} />
          </>
        )}
      </View>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5FF' },

  scrollContent: { paddingBottom: 20 },

  header: {
    backgroundColor: '#6970DF',
    paddingTop: 56,
    paddingBottom: 28,
    paddingHorizontal: 24,
    overflow: 'hidden',
    marginBottom: 20,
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
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.07)',
    top: 30,
    right: 80,
  },

  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },

  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },

  metricsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 20,
  },

  tabsRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    backgroundColor: '#EBEBFF',
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
  },

  tab: { flex: 1, paddingVertical: 9, borderRadius: 11, alignItems: 'center' },

  tabActive: {
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },

  tabText: { fontSize: 13, color: '#6B7280', fontWeight: '500' },

  tabTextActive: { color: '#6970DF', fontWeight: '700' },

  chartCard: {
    marginHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    marginBottom: 16,
  },

  chartTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F141E',
    marginBottom: 4,
  },

  chartSub: { fontSize: 12, color: '#9CA3AF', marginBottom: 16 },

  chartSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 16,
  },

  chartSubArrow: {
    width: 10,
    height: 10,
    tintColor: '#9CA3AF',
    marginBottom: 16,
  },

  guestContainer: {
    flex: 1,
    backgroundColor: '#F5F5FF',
    justifyContent: 'center',
    padding: 24,
  },

  guestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },

  guestIcon: { width: 56, height: 56, marginBottom: 16 },

  guestTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F141E',
    marginBottom: 10,
    textAlign: 'center',
  },

  guestText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },

  emptyCoursesIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F0F0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  emptyCoursesIcon: {
    fontSize: 36,
    color: '#6970DF',
    fontWeight: '700',
  },
});