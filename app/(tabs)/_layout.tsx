import { useState } from 'react';
import { Tabs, useRouter } from 'expo-router';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Modal,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BAR_PADDING_H = 16;
const BG = '#F5F5FF';

const TAB_ITEMS = [
  { name: 'home', icon: require('../../assets/images/home.png') },
  { name: 'notes', icon: require('../../assets/images/edit.png') },
  { name: 'stats', icon: require('../../assets/images/statistic.png') },
  { name: 'profile', icon: require('../../assets/images/user.png') },
];

// Ці скріни показують tab bar, але без іконки в ньому
const HIDDEN_FROM_BAR = ['modules', 'modules/[id]', 'topic/[id]'];

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const visibleRoutes = state.routes.filter(
    (r) => !HIDDEN_FROM_BAR.includes(r.name),
  );

  return (
    <View
      style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 14) }]}
    >
      {visibleRoutes.map((route) => {
        const tabData = TAB_ITEMS.find((td) => td.name === route.name);
        if (!tabData) return null;

        const isFocused =
          state.index === state.routes.findIndex((r) => r.name === route.name);

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <TouchableOpacity
            key={route.name}
            onPress={onPress}
            activeOpacity={0.7}
            style={styles.tabTouchable}
          >
            <Image
              source={tabData.icon}
              style={[
                styles.tabIcon,
                { tintColor: isFocused ? '#6970DF' : '#9CA3AF' },
              ]}
              resizeMode="contain"
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function LogoutModal({ visible, onCancel, onConfirm }: any) {
  const { t } = useTranslation();
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalBox}>
          <View style={styles.modalIconWrap}>
            <Image
              source={require('../../assets/images/exit.png')}
              style={styles.modalIcon}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.modalTitle}>Вийти з акаунту?</Text>
          <Text style={styles.modalSubtitle}>
            Ви впевнені що хочете вийти? Ваш прогрес збережеться.
          </Text>
          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={styles.modalBtnCancel}
              onPress={onCancel}
              activeOpacity={0.8}
            >
              <Text style={styles.modalBtnCancelText}>Скасувати</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modalBtnLogout}
              onPress={onConfirm}
              activeOpacity={0.8}
            >
              <Text style={styles.modalBtnLogoutText}>{t('logout')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function TabsLayout() {
  const router = useRouter();
  const [showLogout, setShowLogout] = useState(false);

  const handleLogout = async () => {
    await AsyncStorage.removeItem('user');
    setShowLogout(false);
    router.replace('/welcome');
  };

  return (
    <>
      <LogoutModal
        visible={showLogout}
        onCancel={() => setShowLogout(false)}
        onConfirm={handleLogout}
      />
      <Tabs
        tabBar={(props) => <CustomTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          lazy: false,
          sceneStyle: { backgroundColor: BG },
          tabBarStyle: {
            backgroundColor: 'transparent',
            borderTopWidth: 0,
            elevation: 0,
            shadowOpacity: 0,
          },
        }}
      >
        <Tabs.Screen name="home" />
        <Tabs.Screen name="notes" />
        <Tabs.Screen name="stats" />
        <Tabs.Screen name="profile" />
        <Tabs.Screen name="modules" options={{ href: null }} />
        <Tabs.Screen name="modules/[id]" options={{ href: null }} />
        <Tabs.Screen name="topic/[id]" options={{ href: null }} />
      </Tabs>
    </>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    paddingHorizontal: BAR_PADDING_H,
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
  },
  tabTouchable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  tabIcon: {
    width: 24,
    height: 24,
  },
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
  modalIcon: {
    width: 28,
    height: 28,
    tintColor: '#DF4444',
  },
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
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalBtnCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#F0F0FF',
    borderWidth: 1.5,
    borderColor: '#6970DF',
  },
  modalBtnCancelText: {
    color: '#6970DF',
    fontSize: 15,
    fontWeight: '600',
  },
  modalBtnLogout: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#DF4444',
  },
  modalBtnLogoutText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
