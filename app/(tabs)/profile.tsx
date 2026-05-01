import { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import db from '../../database/db';

const MODULES = [
  { id: 'html', title: 'HTML', color: '#FF694B' },
  { id: 'css', title: 'CSS', color: '#7B78E8' },
  { id: 'js', title: 'JS', color: '#D4A800' },
];

function GuestProfileScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <View style={styles.guestContainer}>
      <View style={styles.guestCircle1} />
      <View style={styles.guestCircle2} />

      <View style={styles.guestContent}>
        <View style={styles.guestAvatarWrap}>
          <Image
            source={require('../../assets/images/user-profile.png')}
            style={styles.guestAvatarIcon}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.guestTitle}>{t('guest_not_logged')}</Text>
        <Text style={styles.guestSubtitle}>{t('guest_subtitle')}</Text>

        <View style={styles.guestFeatures}>
          {[
            {
              icon: require('../../assets/images/analysing.png'),
              text: t('guest_feature_progress'),
            },
            {
              icon: require('../../assets/images/copy-writing.png'),
              text: t('guest_feature_notes'),
            },
            {
              icon: require('../../assets/images/access-control.png'),
              text: t('guest_feature_access'),
            },
          ].map((f) => (
            <View key={f.text} style={styles.guestFeatureRow}>
              <Image
                source={f.icon}
                style={styles.guestFeatureIcon}
                resizeMode="contain"
              />
              <Text style={styles.guestFeatureText}>{f.text}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={styles.guestBtn}
          onPress={() => router.push('/welcome' as any)}
          activeOpacity={0.8}
        >
          <Text style={styles.guestBtnText}>{t('guest_btn')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const { t } = useTranslation();
  const [user, setUser] = useState<any>(null);
  const [progress, setProgress] = useState<any>({});
  const [showLogout, setShowLogout] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [showEditName, setShowEditName] = useState(false);
  const [newName, setNewName] = useState('');

  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        const userStr = await AsyncStorage.getItem('user');
        if (userStr) {
          const u = JSON.parse(userStr);
          setUser(u);
          setNewName(u.username || '');
          const result: any = {};
          MODULES.forEach((m) => {
            const topics = db.getAllSync(
              `SELECT * FROM progress WHERE user_id = ? AND module_id = ?`,
              [u.id, m.id],
            );
            const completed = topics.filter(
              (t: any) => t.is_completed === 1,
            ).length;
            const total = topics.length;
            result[m.id] = {
              percent: total > 0 ? Math.round((completed / total) * 100) : 0,
              completed,
              total,
            };
          });
          setProgress(result);
        } else {
          setUser(null);
        }
      };
      load();
    }, []),
  );

  if (!user) return <GuestProfileScreen />;

  const handleLogout = async () => {
    await AsyncStorage.removeItem('user');
    setShowLogout(false);
    setUser(null);
  };

  const handleDeleteAccount = async () => {
    if (user) {
      db.runSync(`DELETE FROM progress WHERE user_id = ?`, [user.id]);
      db.runSync(`DELETE FROM quiz_results WHERE user_id = ?`, [user.id]);
      db.runSync(`DELETE FROM flashcards WHERE user_id = ?`, [user.id]);
      db.runSync(`DELETE FROM learning_activity WHERE user_id = ?`, [user.id]);
      db.runSync(`DELETE FROM notes WHERE user_id = ?`, [user.id]);
      db.runSync(`DELETE FROM users WHERE id = ?`, [user.id]);
    }
    await AsyncStorage.removeItem('user');
    setShowDeleteAccount(false);
    setUser(null);
  };

  const handleSaveName = async () => {
    if (!newName.trim()) return;
    db.runSync(`UPDATE users SET username = ? WHERE id = ?`, [
      newName.trim(),
      user.id,
    ]);
    const updated = { ...user, username: newName.trim() };
    await AsyncStorage.setItem('user', JSON.stringify(updated));
    setUser(updated);
    setShowEditName(false);
  };

  const inProgress = MODULES.filter(
    (m) =>
      (progress[m.id]?.percent || 0) > 0 &&
      (progress[m.id]?.percent || 0) < 100,
  ).length;
  const completed = MODULES.filter(
    (m) => (progress[m.id]?.percent || 0) === 100,
  ).length;
  const initials = user?.username
    ? user.username.slice(0, 2).toUpperCase()
    : '??';

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 100 }}
    >
      <View style={styles.header}>
        <View style={styles.circle1} />
        <View style={styles.circle2} />
        <View style={styles.avatarWrap}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => setShowEditName(true)}
            activeOpacity={0.8}
          >
            <Image
              source={require('../../assets/images/edit.png')}
              style={styles.editIcon}
              resizeMode="contain"
            />
          </TouchableOpacity>
        </View>
        <Text style={styles.userName}>{user?.username || '—'}</Text>
        <Text style={styles.userEmail}>{user?.email || '—'}</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{inProgress}</Text>
          <Text style={styles.statLabel}>{t('in_progress')}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{completed}</Text>
          <Text style={styles.statLabel}>{t('completed')}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.actionsCard}>
          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => setShowLogout(true)}
            activeOpacity={0.7}
          >
            <View style={styles.actionIconWrap}>
              <Image
                source={require('../../assets/images/exit.png')}
                style={[styles.actionIcon, { tintColor: '#6970DF' }]}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.actionLabel}>{t('logout')}</Text>
            <Image
              source={require('../../assets/images/arrow.png')}
              style={styles.chevron}
              resizeMode="contain"
            />
          </TouchableOpacity>

          <View style={styles.actionBorder} />

          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => setShowDeleteAccount(true)}
            activeOpacity={0.7}
          >
            <View style={[styles.actionIconWrap, styles.actionIconDanger]}>
              <Image
                source={require('../../assets/images/exit.png')}
                style={[styles.actionIcon, { tintColor: '#DF4444' }]}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.actionLabel, styles.actionLabelDanger]}>
              {t('delete_account')}
            </Text>
            <Image
              source={require('../../assets/images/arrow.png')}
              style={styles.chevron}
              resizeMode="contain"
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Модалка редагування імені */}
      <Modal visible={showEditName} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{t('edit_name')}</Text>
            <View style={styles.nameInputWrap}>
              <Text style={styles.nameInput}>{newName}</Text>
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalBtnCancel}
                onPress={() => setShowEditName(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalBtnCancelText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnPrimary}
                onPress={handleSaveName}
                activeOpacity={0.8}
              >
                <Text style={styles.modalBtnPrimaryText}>{t('save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Модалка виходу */}
      <Modal visible={showLogout} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalIconWrap}>
              <Image
                source={require('../../assets/images/exit.png')}
                style={styles.modalIcon}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.modalTitle}>{t('logout_confirm_title')}</Text>
            <Text style={styles.modalSubtitle}>{t('logout_confirm_text')}</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalBtnCancel}
                onPress={() => setShowLogout(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalBtnCancelText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnDanger}
                onPress={handleLogout}
                activeOpacity={0.8}
              >
                <Text style={styles.modalBtnDangerText}>{t('logout')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Модалка видалення акаунту */}
      <Modal visible={showDeleteAccount} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View
              style={[
                styles.modalIconWrap,
                { backgroundColor: 'rgba(223,68,68,0.1)' },
              ]}
            >
              <Image
                source={require('../../assets/images/exit.png')}
                style={styles.modalIcon}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.modalTitle}>{t('delete_account_title')}</Text>
            <Text style={styles.modalSubtitle}>{t('delete_account_text')}</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalBtnCancel}
                onPress={() => setShowDeleteAccount(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalBtnCancelText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnDanger}
                onPress={handleDeleteAccount}
                activeOpacity={0.8}
              >
                <Text style={styles.modalBtnDangerText}>{t('delete')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5FF' },
  guestContainer: { flex: 1, backgroundColor: '#F5F5FF', overflow: 'hidden' },
  guestCircle1: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(105,112,223,0.08)',
    top: -80,
    right: -80,
  },
  guestCircle2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(105,112,223,0.06)',
    bottom: 100,
    left: -60,
  },
  guestContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 60,
  },
  guestAvatarWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#E8E8FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 3,
    borderColor: '#C7C9F5',
  },
  guestAvatarIcon: { width: 52, height: 52 },
  guestTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0F141E',
    marginBottom: 12,
    textAlign: 'center',
  },
  guestSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  guestFeatures: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    gap: 14,
    marginBottom: 32,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  guestFeatureRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  guestFeatureIcon: { width: 24, height: 24 },
  guestFeatureText: { fontSize: 14, color: '#374151', fontWeight: '500' },
  guestBtn: {
    backgroundColor: '#6970DF',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#6970DF',
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  guestBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  header: {
    backgroundColor: '#6970DF',
    paddingTop: 56,
    paddingBottom: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 20,
  },
  circle1: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -60,
    right: -50,
  },
  circle2: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.06)',
    bottom: -40,
    left: -40,
  },
  avatarWrap: { marginBottom: 14, position: 'relative' },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF' },
  editBtn: {
    position: 'absolute',
    bottom: 0,
    right: -4,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  editIcon: { width: 14, height: 14, tintColor: '#6970DF' },
  userName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  userEmail: { fontSize: 13, color: 'rgba(255,255,255,0.75)' },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  statCard: { flex: 1, alignItems: 'center', paddingVertical: 20 },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.06)',
    marginVertical: 16,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#6970DF',
    marginBottom: 4,
  },
  statLabel: { fontSize: 12, color: '#9CA3AF', fontWeight: '500' },
  section: { paddingHorizontal: 20, marginBottom: 16 },
  actionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  actionBorder: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.06)',
    marginHorizontal: 16,
  },
  actionIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F0F0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIconDanger: { backgroundColor: '#FFF0F0' },
  actionIcon: { width: 20, height: 20 },
  actionLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: '#0F141E' },
  actionLabelDanger: { color: '#DF4444' },
  chevron: { width: 16, height: 16, tintColor: '#D1D5DB' },
  nameInputWrap: {
    width: '100%',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#F9F9FF',
    marginBottom: 20,
  },
  nameInput: { fontSize: 15, color: '#0F141E' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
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
  modalIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(223,68,68,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalIcon: { width: 28, height: 28, tintColor: '#DF4444' },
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
  modalBtnDanger: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#DF4444',
  },
  modalBtnDangerText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});
