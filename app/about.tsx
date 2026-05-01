import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

export default function AboutScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  const FEATURES = [
    { key: 'about_feature_modules' },
    { key: 'about_feature_quiz' },
    { key: 'about_feature_notes' },
    { key: 'about_feature_stats' },
    { key: 'about_feature_ai' },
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
        <Text style={styles.headerTitle}>{t('about_app')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Hero блок */}
        <View style={styles.heroCard}>
          <View style={styles.logoWrap}>
            <Image
              source={require('../assets/images/information.png')}
              style={styles.logoIcon}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.appName}>WebGuide</Text>
          <View style={styles.versionBadge}>
            <Text style={styles.versionText}>{t('about_version')} 1.0.0</Text>
          </View>
          <Text style={styles.appTagline}>{t('about_tagline')}</Text>
        </View>

        {/* Опис */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('about_description_title')}</Text>
          <Text style={styles.cardText}>{t('about_description_text')}</Text>
        </View>

        {/* Можливості — крапки */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('about_features_title')}</Text>
          <View style={styles.featureList}>
            {FEATURES.map((f) => (
              <View key={f.key} style={styles.featureItem}>
                <View style={styles.featureDot} />
                <Text style={styles.featureText}>{t(f.key)}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Розробник — user.png */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('about_developer_title')}</Text>
          <View style={styles.devRow}>
            <View style={styles.devIconWrap}>
              <Image
                source={require('../assets/images/user.png')}
                style={styles.devIcon}
                resizeMode="contain"
              />
            </View>
            <View style={styles.devTexts}>
              <Text style={styles.devName}>{t('about_developer_name')}</Text>
              <Text style={styles.devSub}>{t('about_developer_year')}</Text>
            </View>
          </View>
        </View>

        {/* Цільова аудиторія — target.png */}
        <View style={[styles.card, styles.audienceCard]}>
          <Image
            source={require('../assets/images/target.png')}
            style={styles.audienceIcon}
            resizeMode="contain"
          />
          <Text style={styles.audienceTitle}>{t('about_audience_title')}</Text>
          <Text style={styles.audienceText}>{t('about_audience_text')}</Text>
        </View>
      </ScrollView>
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
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  logoWrap: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: '#F0F0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  logoIcon: {
    width: 44,
    height: 44,
    tintColor: '#6970DF',
  },
  appName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#0F141E',
    marginBottom: 8,
  },
  versionBadge: {
    backgroundColor: '#F0F0FF',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 20,
    marginBottom: 12,
  },
  versionText: {
    fontSize: 13,
    color: '#6970DF',
    fontWeight: '600',
  },
  appTagline: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    gap: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F141E',
  },
  cardText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 22,
  },
  featureList: {
    gap: 10,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#6970DF',
    flexShrink: 0,
  },
  featureText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
    lineHeight: 20,
  },
  devRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  devIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F0F0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  devIcon: {
    width: 26,
    height: 26,
    tintColor: '#6970DF',
  },
  devTexts: {
    flex: 1,
  },
  devName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F141E',
  },
  devSub: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 2,
  },
  audienceCard: {
    alignItems: 'center',
    backgroundColor: '#F0F0FF',
    gap: 8,
  },
  audienceIcon: {
    width: 40,
    height: 40,
    tintColor: '#6970DF',
    marginBottom: 4,
  },
  audienceTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F141E',
    textAlign: 'center',
  },
  audienceText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});
