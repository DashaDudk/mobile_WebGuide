import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

const PROGRESS_KEY = 'control_the_city_completed';

const UI_COLOR = '#6366f1';
const UI_BG = '#F5F5FF';

// ─── DATA ─────────────────────────────────────────────────────────────────────

type TaskType = 'connect' | 'choose' | 'fix' | 'complete';

interface Level {
  id: string;
  systemId: string;
  title: { ua: string; en: string };
  taskType: TaskType;
  mission: { ua: string; en: string };
  hint: { ua: string; en: string };
  eventOptions?: string[];
  actionOptions?: string[];
  correctEvent?: string;
  correctAction?: string;
  choices?: string[];
  correctChoice?: string;
  brokenEvent?: string;
  brokenAction?: string;
  fixOptions?: string[];
  correctFix?: string;
  codeTemplate?: string;
  blanks?: string[];
  blankOptions?: string[];
  correctBlanks?: string[];
  codePreview: string;
  animation:
    | 'door'
    | 'lights'
    | 'hover'
    | 'toggle'
    | 'night'
    | 'menu'
    | 'warning'
    | 'counter'
    | 'energy';
}

interface System {
  id: string;
  name: { ua: string; en: string };
  subtitle: { ua: string; en: string };
  color: string;
  iconName: string;
  levels: Level[];
}

const SYSTEMS: System[] = [
  {
    id: 'events',
    name: { ua: 'System 1', en: 'System 1' },
    subtitle: { ua: 'Event System', en: 'Event System' },
    color: '#6366f1',
    iconName: 'bolt',
    levels: [
      {
        id: 'ev-1',
        systemId: 'events',
        title: { ua: 'Open the Door', en: 'Open the Door' },
        taskType: 'connect',
        mission: {
          ua: 'Двері будівлі не відкриваються. Зроби так, щоб кнопка відкривала двері.',
          en: "The building door won't open. Make the button open the door.",
        },
        hint: {
          ua: 'addEventListener слухає подію на елементі. Кнопка — click.',
          en: 'addEventListener listens to an event on an element. For a button — use click.',
        },
        eventOptions: ['click', 'hover', 'input', 'timer'],
        actionOptions: [
          'openDoor()',
          'closeDoor()',
          'toggleLights()',
          'moveCar()',
        ],
        correctEvent: 'click',
        correctAction: 'openDoor()',
        codePreview: `button.addEventListener("click", () => {\n  openDoor();\n});`,
        animation: 'door',
      },
      {
        id: 'ev-2',
        systemId: 'events',
        title: { ua: 'Light Switch', en: 'Light Switch' },
        taskType: 'connect',
        mission: {
          ua: "Ліхтар на вулиці не вмикається. З'єднай подію з дією щоб увімкнути світло.",
          en: "The street lamp won't turn on. Connect the event to the action to turn on the light.",
        },
        hint: {
          ua: 'Click — найпоширеніша подія для кнопок.',
          en: 'Click — the most common event for buttons.',
        },
        eventOptions: ['click', 'keydown', 'input', 'timer'],
        actionOptions: [
          'openDoor()',
          'toggleLights()',
          'moveCar()',
          'showAlert()',
        ],
        correctEvent: 'click',
        correctAction: 'toggleLights()',
        codePreview: `button.addEventListener("click", () => {\n  toggleLights();\n});`,
        animation: 'lights',
      },
      {
        id: 'ev-3',
        systemId: 'events',
        title: { ua: 'Hover Highlight', en: 'Hover Highlight' },
        taskType: 'choose',
        mission: {
          ua: 'Будівля має підсвічуватись коли на неї наводять мишку. Яка подія потрібна?',
          en: 'The building should highlight when you hover over it. Which event is needed?',
        },
        hint: {
          ua: 'mouseover спрацьовує коли курсор заходить на елемент.',
          en: 'mouseover fires when the cursor enters an element.',
        },
        choices: ['click', 'mouseover', 'keydown', 'input'],
        correctChoice: 'mouseover',
        codePreview: `building.addEventListener("mouseover", () => {\n  building.classList.add("highlighted");\n});`,
        animation: 'hover',
      },
    ],
  },
  {
    id: 'toggle',
    name: { ua: 'System 2', en: 'System 2' },
    subtitle: { ua: 'Toggle System', en: 'Toggle System' },
    color: '#8b5cf6',
    iconName: 'switch-horizontal',
    levels: [
      {
        id: 'tg-1',
        systemId: 'toggle',
        title: { ua: 'Night Mode', en: 'Night Mode' },
        taskType: 'connect',
        mission: {
          ua: 'Місто застрягло вдень. Підключи перемикач нічного режиму.',
          en: 'The city is stuck in daytime. Connect the night mode switch.',
        },
        hint: {
          ua: 'classList.toggle додає або видаляє клас залежно від стану.',
          en: 'classList.toggle adds or removes a class depending on its current state.',
        },
        eventOptions: ['click', 'hover', 'input', 'scroll'],
        actionOptions: [
          'toggleNight()',
          'openDoor()',
          'moveCar()',
          'showMenu()',
        ],
        correctEvent: 'click',
        correctAction: 'toggleNight()',
        codePreview: `btn.addEventListener("click", () => {\n  city.classList.toggle("night");\n});`,
        animation: 'night',
      },
      {
        id: 'tg-2',
        systemId: 'toggle',
        title: { ua: 'Open Menu', en: 'Open Menu' },
        taskType: 'choose',
        mission: {
          ua: 'Меню не відкривається. Яка дія потрібна для перемикання видимості?',
          en: "The menu won't open. Which action is needed to toggle visibility?",
        },
        hint: {
          ua: 'toggle — перемикає: якщо є клас — видаляє, якщо немає — додає.',
          en: "toggle — switches: if the class exists it removes it, if it doesn't it adds it.",
        },
        choices: [
          'classList.add("open")',
          'classList.toggle("open")',
          'classList.remove("open")',
          'style.display = "block"',
        ],
        correctChoice: 'classList.toggle("open")',
        codePreview: `btn.addEventListener("click", () => {\n  menu.classList.toggle("open");\n});`,
        animation: 'menu',
      },
      {
        id: 'tg-3',
        systemId: 'toggle',
        title: { ua: 'Fix the Toggle', en: 'Fix the Toggle' },
        taskType: 'fix',
        mission: {
          ua: 'Код є, але щось не так. Знайди і виправ помилку.',
          en: 'The code exists, but something is wrong. Find and fix the bug.',
        },
        hint: {
          ua: 'Перевір назву методу — чи правильно він перемикає клас?',
          en: 'Check the method name — does it correctly toggle the class?',
        },
        brokenEvent: 'click',
        brokenAction: 'classList.add("active")',
        fixOptions: [
          'classList.toggle("active")',
          'classList.set("active")',
          'classList.add("active")',
          'classList.flip("active")',
        ],
        correctFix: 'classList.toggle("active")',
        codePreview: `station.addEventListener("click", () => {\n  station.classList.toggle("active");\n});`,
        animation: 'lights',
      },
    ],
  },
  {
    id: 'conditions',
    name: { ua: 'System 3', en: 'System 3' },
    subtitle: { ua: 'Condition System', en: 'Condition System' },
    color: '#f59e0b',
    iconName: 'git-branch',
    levels: [
      {
        id: 'cn-1',
        systemId: 'conditions',
        title: { ua: 'Night Lights', en: 'Night Lights' },
        taskType: 'complete',
        mission: {
          ua: 'Ліхтарі мають вмикатись тільки вночі. Встав пропущений блок.',
          en: 'The lights should only turn on at night. Fill in the missing block.',
        },
        hint: {
          ua: 'if перевіряє умову. Якщо true — виконує код всередині.',
          en: 'if checks a condition. If true — it runs the code inside.',
        },
        codeTemplate: `___ (isNight === true) {\n  turnOnLights();\n}`,
        blanks: ['___'],
        blankOptions: ['if', 'when', 'check', 'while'],
        correctBlanks: ['if'],
        codePreview: `if (isNight === true) {\n  turnOnLights();\n}`,
        animation: 'night',
      },
      {
        id: 'cn-2',
        systemId: 'conditions',
        title: { ua: 'Energy Warning', en: 'Energy Warning' },
        taskType: 'connect',
        mission: {
          ua: 'Місто втрачає енергію! Підключи перевірку рівня енергії.',
          en: 'The city is losing energy! Connect the energy level check.',
        },
        hint: {
          ua: 'Умови дозволяють реагувати на стан. if (energy < 20) — перевіряє рівень.',
          en: 'Conditions allow reacting to state. if (energy < 20) checks the level.',
        },
        eventOptions: ['click', 'timer', 'input', 'hover'],
        actionOptions: [
          'showWarning()',
          'toggleLights()',
          'openDoor()',
          'moveCar()',
        ],
        correctEvent: 'timer',
        correctAction: 'showWarning()',
        codePreview: `setInterval(() => {\n  if (energy < 20) {\n    showWarning();\n  }\n}, 1000);`,
        animation: 'warning',
      },
      {
        id: 'cn-3',
        systemId: 'conditions',
        title: { ua: 'Door Logic', en: 'Door Logic' },
        taskType: 'choose',
        mission: {
          ua: 'Двері мають відкриватись тільки якщо закриті. Яка перевірка правильна?',
          en: 'The door should only open if it is closed. Which check is correct?',
        },
        hint: {
          ua: 'isOpen зберігає стан. Ми хочемо відкрити тільки якщо закрито.',
          en: 'isOpen stores the state. We only want to open it when it is closed.',
        },
        choices: [
          'if (isOpen === true)',
          'if (isOpen === false)',
          'if (isOpen)',
          'while (!isOpen)',
        ],
        correctChoice: 'if (isOpen === false)',
        codePreview: `if (isOpen === false) {\n  openDoor();\n  isOpen = true;\n}`,
        animation: 'door',
      },
    ],
  },
  {
    id: 'counter',
    name: { ua: 'System 4', en: 'System 4' },
    subtitle: { ua: 'Counter System', en: 'Counter System' },
    color: '#10b981',
    iconName: 'hash',
    levels: [
      {
        id: 'ct-1',
        systemId: 'counter',
        title: { ua: 'Building Counter', en: 'Building Counter' },
        taskType: 'complete',
        mission: {
          ua: 'Лічильник активованих будівель не працює. Встав правильну операцію.',
          en: 'The activated buildings counter is broken. Insert the correct operation.',
        },
        hint: {
          ua: '++ збільшує змінну на 1. count++ — це те саме що count = count + 1.',
          en: '++ increments a variable by 1. count++ is the same as count = count + 1.',
        },
        codeTemplate: `let count = 0;\nbuilding.addEventListener("click", () => {\n  count___;\n  updateUI(count);\n});`,
        blanks: ['___'],
        blankOptions: ['++', '--', '= 0', '+= 2'],
        correctBlanks: ['++'],
        codePreview: `let count = 0;\nbuilding.addEventListener("click", () => {\n  count++;\n  updateUI(count);\n});`,
        animation: 'counter',
      },
      {
        id: 'ct-2',
        systemId: 'counter',
        title: { ua: 'Energy Level', en: 'Energy Level' },
        taskType: 'choose',
        mission: {
          ua: 'Енергія міста має зменшуватись з часом. Яка операція правильна?',
          en: 'City energy should decrease over time. Which operation is correct?',
        },
        hint: {
          ua: 'Для зменшення числа використовують -- або -= N.',
          en: 'To decrease a number use -- or -= N.',
        },
        choices: ['energy++', 'energy--', 'energy = 0', 'energy += 10'],
        correctChoice: 'energy--',
        codePreview: `setInterval(() => {\n  energy--;\n  updateEnergyBar(energy);\n}, 1000);`,
        animation: 'energy',
      },
      {
        id: 'ct-3',
        systemId: 'counter',
        title: { ua: 'Passenger Count', en: 'Passenger Count' },
        taskType: 'connect',
        mission: {
          ua: 'Лічильник пасажирів не оновлюється. Підключи подію та дію.',
          en: 'The passenger counter is not updating. Connect the event and action.',
        },
        hint: {
          ua: 'Кожен click на станції — новий пасажир.',
          en: 'Every click on the station — a new passenger.',
        },
        eventOptions: ['click', 'hover', 'input', 'scroll'],
        actionOptions: [
          'addPassenger()',
          'toggleLights()',
          'openDoor()',
          'moveCar()',
        ],
        correctEvent: 'click',
        correctAction: 'addPassenger()',
        codePreview: `station.addEventListener("click", () => {\n  passengers++;\n  updateCounter(passengers);\n});`,
        animation: 'counter',
      },
    ],
  },
];

// ─── SYSTEM ICON ──────────────────────────────────────────────────────────────

function SystemIcon({
  name,
  color,
  size = 22,
}: {
  name: string;
  color: string;
  size?: number;
}) {
  const s = size;
  const strokeProps = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  if (name === 'bolt') {
    return (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M13 2L4.5 13.5H12L11 22L19.5 10.5H12L13 2Z" {...strokeProps} />
      </Svg>
    );
  }
  if (name === 'switch-horizontal') {
    return (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M16 3L20 7L16 11" {...strokeProps} />
        <Path d="M10 7H20" {...strokeProps} />
        <Path d="M8 13L4 17L8 21" {...strokeProps} />
        <Path d="M4 17H14" {...strokeProps} />
      </Svg>
    );
  }
  if (name === 'git-branch') {
    return (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Circle cx="6" cy="6" r="2" {...strokeProps} />
        <Circle cx="18" cy="6" r="2" {...strokeProps} />
        <Circle cx="6" cy="18" r="2" {...strokeProps} />
        <Path d="M6 8V16" {...strokeProps} />
        <Path d="M18 8C18 12 14 14 6 14" {...strokeProps} />
      </Svg>
    );
  }
  if (name === 'hash') {
    return (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M5 9H19M5 15H19M9 4L7 20M17 4L15 20" {...strokeProps} />
      </Svg>
    );
  }
  return null;
}

// ─── ICONS ────────────────────────────────────────────────────────────────────

function IconBack() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path
        d="M19 12H5M12 19l-7-7 7-7"
        stroke="#0F141E"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

function IconCheck() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24">
      <Path
        d="M20 6L9 17l-5-5"
        stroke="#388E3C"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

function IconLock() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24">
      <Rect
        x="3"
        y="11"
        width="18"
        height="11"
        rx="2"
        stroke="#9CA3AF"
        strokeWidth={2}
        fill="none"
      />
      <Path
        d="M7 11V7a5 5 0 0110 0v4"
        stroke="#9CA3AF"
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

function IconBulb({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24">
      <Path
        d="M9 18H15M10 22H14M12 2C8.686 2 6 4.686 6 8C6 10.172 7.105 12.078 8.784 13.22C9.537 13.736 10 14.582 10 15.5V16H14V15.5C14 14.582 14.463 13.736 15.216 13.22C16.895 12.078 18 10.172 18 8C18 4.686 15.314 2 12 2Z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

function IconBug({ color }: { color: string }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24">
      <Path
        d="M8 16H16M8 12H16M9 8H15M12 8C12 6.343 10.657 5 9 5C7.343 5 6 6.343 6 8M12 8C12 6.343 13.343 5 15 5C16.657 5 18 6.343 18 8M6 8C4.343 8 3 9.343 3 11V14C3 17.314 7.03 20 12 20C16.97 20 21 17.314 21 14V11C21 9.343 19.657 8 18 8"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

function IconStar({ color }: { color: string }) {
  return (
    <Svg width={52} height={52} viewBox="0 0 52 52">
      <Circle cx={26} cy={26} r={24} fill={color + '18'} />
      <Path
        d="M26 10 L28.9 20.6 L40 20.6 L31.1 27.2 L34 37.8 L26 31.2 L18 37.8 L20.9 27.2 L12 20.6 L23.1 20.6 Z"
        fill={color}
        stroke={color}
        strokeWidth={1}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// ─── CITY SCENE ───────────────────────────────────────────────────────────────

function CityScene({
  animation,
  success,
  cityAlive,
  cityDead,
}: {
  animation: Level['animation'];
  success: boolean;
  cityAlive: string;
  cityDead: string;
}) {
  const doorAnim = useRef(new Animated.Value(0)).current;
  const lightAnim = useRef(new Animated.Value(0)).current;
  const nightAnim = useRef(new Animated.Value(0)).current;
  const warnAnim = useRef(new Animated.Value(1)).current;
  const counterAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!success) return;
    if (animation === 'door') {
      Animated.spring(doorAnim, { toValue: 1, useNativeDriver: true }).start();
    } else if (animation === 'lights' || animation === 'hover') {
      Animated.timing(lightAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    } else if (animation === 'night') {
      Animated.timing(nightAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }).start();
    } else if (animation === 'warning') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(warnAnim, {
            toValue: 0.3,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(warnAnim, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    } else if (animation === 'counter') {
      Animated.spring(counterAnim, {
        toValue: 1,
        useNativeDriver: true,
      }).start();
    }
  }, [
    success,
    animation,
    doorAnim,
    lightAnim,
    nightAnim,
    warnAnim,
    counterAnim,
  ]);

  const bgColor = success && animation === 'night' ? '#1a1a3e' : '#EEF2FF';
  const buildingColor =
    success && animation === 'night' ? '#2d2d6b' : '#c7d2fe';
  const windowColor = success ? '#fef08a' : '#a5b4fc';
  const doorOpen = success && animation === 'door';
  const lightsOn =
    success &&
    (animation === 'lights' || animation === 'hover' || animation === 'menu');

  return (
    <View style={[sceneStyles.wrap, { backgroundColor: bgColor }]}>
      <View
        style={[
          sceneStyles.ground,
          {
            backgroundColor:
              success && animation === 'night' ? '#111827' : '#ddd6fe',
          },
        ]}
      />
      <View
        style={[
          sceneStyles.building,
          sceneStyles.buildingMain,
          { backgroundColor: buildingColor },
        ]}
      >
        {[0, 1, 2].map((row) => (
          <View key={row} style={sceneStyles.windowRow}>
            {[0, 1].map((col) => (
              <Animated.View
                key={col}
                style={[
                  sceneStyles.window,
                  {
                    backgroundColor:
                      lightsOn || (animation === 'night' && success)
                        ? '#fef08a'
                        : animation === 'energy' && success
                          ? '#ef4444'
                          : windowColor,
                    opacity: animation === 'hover' && success ? lightAnim : 1,
                  },
                ]}
              />
            ))}
          </View>
        ))}
        <View style={sceneStyles.doorFrame}>
          <Animated.View
            style={[
              sceneStyles.door,
              {
                backgroundColor: doorOpen ? '#6366f1' : '#818cf8',
                transform: [{ scaleX: doorOpen ? 0.15 : 1 }],
              },
            ]}
          />
        </View>
        {animation === 'warning' && success && (
          <Animated.View
            style={[sceneStyles.warningBadge, { opacity: warnAnim }]}
          >
            <Text style={sceneStyles.warningText}>LOW</Text>
          </Animated.View>
        )}
      </View>
      <View
        style={[
          sceneStyles.building,
          sceneStyles.buildingSmallL,
          {
            backgroundColor:
              success && animation === 'night' ? '#312e81' : '#e0e7ff',
          },
        ]}
      >
        {[0, 1].map((row) => (
          <View key={row} style={sceneStyles.windowRow}>
            <Animated.View
              style={[
                sceneStyles.windowSm,
                { backgroundColor: lightsOn ? '#fef08a' : '#a5b4fc' },
              ]}
            />
          </View>
        ))}
      </View>
      <View
        style={[
          sceneStyles.building,
          sceneStyles.buildingSmallR,
          {
            backgroundColor:
              success && animation === 'night' ? '#1e1b4b' : '#ede9fe',
          },
        ]}
      >
        {[0, 1, 2].map((row) => (
          <View key={row} style={sceneStyles.windowRow}>
            <Animated.View
              style={[
                sceneStyles.windowSm,
                { backgroundColor: lightsOn ? '#fef08a' : '#c4b5fd' },
              ]}
            />
          </View>
        ))}
      </View>
      {(animation === 'counter' || animation === 'energy') && success && (
        <Animated.View
          style={[
            sceneStyles.counterBadge,
            {
              transform: [{ scale: counterAnim }],
              backgroundColor: animation === 'energy' ? '#fef3c7' : '#f0fdf4',
            },
          ]}
        >
          <Text
            style={[
              sceneStyles.counterText,
              { color: animation === 'energy' ? '#d97706' : '#16a34a' },
            ]}
          >
            {animation === 'energy' ? '-1' : '+1'}
          </Text>
        </Animated.View>
      )}
      <View style={sceneStyles.lampPost}>
        <View
          style={[
            sceneStyles.lampHead,
            {
              backgroundColor:
                success && (animation === 'lights' || animation === 'night')
                  ? '#fef08a'
                  : '#c4b5fd',
            },
          ]}
        />
        <View style={sceneStyles.lampPole} />
      </View>
      <View style={[sceneStyles.lampPost, { right: 24, left: undefined }]}>
        <View
          style={[
            sceneStyles.lampHead,
            {
              backgroundColor:
                success && (animation === 'lights' || animation === 'night')
                  ? '#fef08a'
                  : '#c4b5fd',
            },
          ]}
        />
        <View style={sceneStyles.lampPole} />
      </View>
      <View
        style={[
          sceneStyles.statusLabel,
          { backgroundColor: success ? '#dcfce7' : '#f3f4f6' },
        ]}
      >
        <Text
          style={[
            sceneStyles.statusText,
            { color: success ? '#16a34a' : '#6b7280' },
          ]}
        >
          {success ? cityAlive : cityDead}
        </Text>
      </View>
    </View>
  );
}

const sceneStyles = StyleSheet.create({
  wrap: {
    height: 180,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  ground: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 28 },
  building: {
    position: 'absolute',
    bottom: 28,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    padding: 6,
    alignItems: 'center',
    gap: 4,
  },
  buildingMain: { width: 90, height: 120, bottom: 28 },
  buildingSmallL: { width: 58, height: 80, left: 14 },
  buildingSmallR: { width: 54, height: 90, right: 14 },
  windowRow: { flexDirection: 'row', gap: 6 },
  window: { width: 20, height: 16, borderRadius: 3 },
  windowSm: { width: 16, height: 12, borderRadius: 3 },
  doorFrame: {
    width: 28,
    height: 32,
    backgroundColor: '#4338ca',
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    marginTop: 4,
  },
  door: {
    width: 22,
    height: 30,
    backgroundColor: '#818cf8',
    borderTopLeftRadius: 11,
    borderTopRightRadius: 11,
    marginTop: 2,
  },
  warningBadge: {
    position: 'absolute',
    top: -12,
    backgroundColor: '#fef9c3',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  warningText: { fontSize: 9, fontWeight: '800', color: '#ca8a04' },
  lampPost: {
    position: 'absolute',
    left: 24,
    bottom: 28,
    alignItems: 'center',
  },
  lampHead: { width: 14, height: 8, borderRadius: 7 },
  lampPole: { width: 3, height: 32, backgroundColor: '#9ca3af' },
  statusLabel: {
    position: 'absolute',
    top: 10,
    right: 10,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  counterBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  counterText: { fontSize: 11, fontWeight: '800' },
});

// ─── CONNECT TASK ─────────────────────────────────────────────────────────────

function ConnectTask({
  level,
  color,
  onSuccess,
  tEvents,
  tActions,
  tCheck,
  tWrong,
}: {
  level: Level;
  color: string;
  onSuccess: () => void;
  tEvents: string;
  tActions: string;
  tCheck: string;
  tWrong: string;
}) {
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const [selectedAction, setSelectedAction] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const isConnected = selectedEvent && selectedAction;
  const isCorrect =
    selectedEvent === level.correctEvent &&
    selectedAction === level.correctAction;

  const handleCheck = () => {
    if (!isConnected) return;
    if (isCorrect) {
      onSuccess();
    } else {
      setError(true);
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: 8,
          duration: 60,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -8,
          duration: 60,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 4,
          duration: 60,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 60,
          useNativeDriver: true,
        }),
      ]).start(() => setError(false));
    }
  };

  return (
    <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>
      <Text style={[taskStyles.label, { color }]}>{tEvents}</Text>
      <View style={taskStyles.optionsRow}>
        {level.eventOptions!.map((opt) => (
          <TouchableOpacity
            key={opt}
            style={[
              taskStyles.chip,
              { borderColor: selectedEvent === opt ? color : '#e0e7ff' },
              selectedEvent === opt && { backgroundColor: color },
            ]}
            onPress={() => {
              setSelectedEvent(opt);
              setError(false);
            }}
          >
            <Text
              style={[
                taskStyles.chipText,
                selectedEvent === opt && { color: '#fff' },
              ]}
            >
              {opt}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={taskStyles.arrowRow}>
        <View
          style={[
            taskStyles.arrow,
            { backgroundColor: isConnected ? color : '#e0e7ff' },
          ]}
        >
          <Text
            style={{ color: isConnected ? '#fff' : '#9ca3af', fontSize: 16 }}
          >
            →
          </Text>
        </View>
      </View>
      <Text style={[taskStyles.label, { color }]}>{tActions}</Text>
      <View style={taskStyles.optionsRow}>
        {level.actionOptions!.map((opt) => (
          <TouchableOpacity
            key={opt}
            style={[
              taskStyles.chip,
              { borderColor: selectedAction === opt ? color : '#e0e7ff' },
              selectedAction === opt && { backgroundColor: color },
            ]}
            onPress={() => {
              setSelectedAction(opt);
              setError(false);
            }}
          >
            <Text
              style={[
                taskStyles.chipText,
                selectedAction === opt && { color: '#fff' },
              ]}
            >
              {opt}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {error && <Text style={taskStyles.errorMsg}>{tWrong}</Text>}
      {isConnected && (
        <View style={taskStyles.previewRow}>
          <Text
            style={[
              taskStyles.previewChip,
              { backgroundColor: color + '18', color },
            ]}
          >
            {selectedEvent}
          </Text>
          <Text style={{ color: '#9ca3af', fontSize: 14 }}>→</Text>
          <Text
            style={[
              taskStyles.previewChip,
              { backgroundColor: color + '18', color },
            ]}
          >
            {selectedAction}
          </Text>
        </View>
      )}
      <TouchableOpacity
        style={[
          taskStyles.checkBtn,
          { backgroundColor: isConnected ? color : '#e5e7eb' },
        ]}
        onPress={handleCheck}
        disabled={!isConnected}
      >
        <Text
          style={[
            taskStyles.checkBtnText,
            { color: isConnected ? '#fff' : '#9ca3af' },
          ]}
        >
          {tCheck}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── CHOOSE TASK ──────────────────────────────────────────────────────────────

function ChooseTask({
  level,
  color,
  onSuccess,
  tLabel,
  tCheck,
}: {
  level: Level;
  color: string;
  onSuccess: () => void;
  tLabel: string;
  tCheck: string;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const handleCheck = () => {
    if (!selected) return;
    setChecked(true);
    if (selected === level.correctChoice) {
      onSuccess();
    } else {
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: 8,
          duration: 60,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -8,
          duration: 60,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 60,
          useNativeDriver: true,
        }),
      ]).start(() => setChecked(false));
    }
  };

  return (
    <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>
      <Text style={[taskStyles.label, { color }]}>{tLabel}</Text>
      <View style={taskStyles.choiceList}>
        {level.choices!.map((opt) => {
          const isSelected = selected === opt;
          const isWrong = checked && isSelected && opt !== level.correctChoice;
          return (
            <TouchableOpacity
              key={opt}
              style={[
                taskStyles.choiceChip,
                isSelected && {
                  borderColor: color,
                  backgroundColor: color + '12',
                },
                isWrong && {
                  borderColor: '#ef4444',
                  backgroundColor: '#fef2f2',
                },
              ]}
              onPress={() => {
                setSelected(opt);
                setChecked(false);
              }}
            >
              <Text
                style={[
                  taskStyles.choiceText,
                  isSelected && { color },
                  isWrong && { color: '#ef4444' },
                ]}
              >
                {opt}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <TouchableOpacity
        style={[
          taskStyles.checkBtn,
          { backgroundColor: selected ? color : '#e5e7eb' },
        ]}
        onPress={handleCheck}
        disabled={!selected}
      >
        <Text
          style={[
            taskStyles.checkBtnText,
            { color: selected ? '#fff' : '#9ca3af' },
          ]}
        >
          {tCheck}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── FIX TASK ─────────────────────────────────────────────────────────────────

function FixTask({
  level,
  color,
  onSuccess,
  tLabel,
  tFix,
  tBrokenCode,
  tBrokenHint,
}: {
  level: Level;
  color: string;
  onSuccess: () => void;
  tLabel: string;
  tFix: string;
  tBrokenCode: string;
  tBrokenHint: string;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const handleCheck = () => {
    if (!selected) return;
    setChecked(true);
    if (selected === level.correctFix) {
      onSuccess();
    } else {
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: 8,
          duration: 60,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -8,
          duration: 60,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 60,
          useNativeDriver: true,
        }),
      ]).start(() => setChecked(false));
    }
  };

  return (
    <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>
      <View style={taskStyles.brokenBox}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            marginBottom: 6,
          }}
        >
          <IconBug color="#ef4444" />
          <Text style={taskStyles.brokenLabel}>{tBrokenCode}</Text>
        </View>
        <Text
          style={taskStyles.brokenCodeText}
        >{`element.addEventListener("${level.brokenEvent}", () => {\n  element.${level.brokenAction};\n});`}</Text>
        <Text style={taskStyles.brokenHint}>{tBrokenHint}</Text>
      </View>
      <Text style={[taskStyles.label, { color }]}>{tLabel}</Text>
      <View style={taskStyles.choiceList}>
        {level.fixOptions!.map((opt) => {
          const isSelected = selected === opt;
          const isWrong = checked && isSelected && opt !== level.correctFix;
          return (
            <TouchableOpacity
              key={opt}
              style={[
                taskStyles.choiceChip,
                isSelected && {
                  borderColor: color,
                  backgroundColor: color + '12',
                },
                isWrong && {
                  borderColor: '#ef4444',
                  backgroundColor: '#fef2f2',
                },
              ]}
              onPress={() => {
                setSelected(opt);
                setChecked(false);
              }}
            >
              <Text
                style={[
                  taskStyles.choiceText,
                  { fontFamily: 'monospace' },
                  isSelected && { color },
                  isWrong && { color: '#ef4444' },
                ]}
              >
                {opt}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <TouchableOpacity
        style={[
          taskStyles.checkBtn,
          { backgroundColor: selected ? color : '#e5e7eb' },
        ]}
        onPress={handleCheck}
        disabled={!selected}
      >
        <Text
          style={[
            taskStyles.checkBtnText,
            { color: selected ? '#fff' : '#9ca3af' },
          ]}
        >
          {tFix}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── COMPLETE TASK ────────────────────────────────────────────────────────────

function CompleteTask({
  level,
  color,
  onSuccess,
  tLabel,
  tCheck,
}: {
  level: Level;
  color: string;
  onSuccess: () => void;
  tLabel: string;
  tCheck: string;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const displayCode = selected
    ? level.codeTemplate!.replace('___', selected)
    : level.codeTemplate!;

  const handleCheck = () => {
    if (!selected) return;
    setChecked(true);
    if (selected === level.correctBlanks![0]) {
      onSuccess();
    } else {
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: 8,
          duration: 60,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -8,
          duration: 60,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 60,
          useNativeDriver: true,
        }),
      ]).start(() => setChecked(false));
    }
  };

  return (
    <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>
      <View style={taskStyles.codePreviewBox}>
        <Text style={taskStyles.codeText}>{displayCode}</Text>
      </View>
      <Text style={[taskStyles.label, { color }]}>{tLabel}</Text>
      <View style={taskStyles.optionsRow}>
        {level.blankOptions!.map((opt) => {
          const isSelected = selected === opt;
          const isWrong =
            checked && isSelected && opt !== level.correctBlanks![0];
          return (
            <TouchableOpacity
              key={opt}
              style={[
                taskStyles.chip,
                { borderColor: isSelected ? color : '#e0e7ff' },
                isSelected && { backgroundColor: color },
                isWrong && {
                  borderColor: '#ef4444',
                  backgroundColor: '#fef2f2',
                },
              ]}
              onPress={() => {
                setSelected(opt);
                setChecked(false);
              }}
            >
              <Text
                style={[
                  taskStyles.chipText,
                  { fontFamily: 'monospace', fontWeight: '800' },
                  isSelected && { color: '#fff' },
                  isWrong && { color: '#ef4444' },
                ]}
              >
                {opt}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <TouchableOpacity
        style={[
          taskStyles.checkBtn,
          { backgroundColor: selected ? color : '#e5e7eb' },
        ]}
        onPress={handleCheck}
        disabled={!selected}
      >
        <Text
          style={[
            taskStyles.checkBtnText,
            { color: selected ? '#fff' : '#9ca3af' },
          ]}
        >
          {tCheck}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const taskStyles = StyleSheet.create({
  label: { fontSize: 10, fontWeight: '900', letterSpacing: 1, marginBottom: 8 },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    borderRadius: 20,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipText: { fontSize: 13, fontWeight: '700', color: '#374151' },
  arrowRow: { alignItems: 'center', marginBottom: 12 },
  arrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    justifyContent: 'center',
  },
  previewChip: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: '700',
  },
  checkBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  checkBtnText: { fontSize: 15, fontWeight: '800' },
  errorMsg: {
    color: '#ef4444',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 10,
  },
  choiceList: { gap: 8, marginBottom: 12 },
  choiceChip: {
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#e0e7ff',
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: '#fff',
  },
  choiceText: { fontSize: 13, fontWeight: '600', color: '#374151' },
  brokenBox: {
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#ef4444',
  },
  brokenLabel: { color: '#ef4444', fontSize: 11, fontWeight: '800' },
  brokenCodeText: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: '#374151',
    lineHeight: 20,
  },
  brokenHint: { color: '#ef4444', fontSize: 10, marginTop: 6 },
  codePreviewBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e7ff',
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: '#374151',
    lineHeight: 20,
  },
});

// ─── LEVEL SCREEN ─────────────────────────────────────────────────────────────

function LevelScreen({
  level,
  system,
  onBack,
  onComplete,
  lang,
}: {
  level: Level;
  system: System;
  onBack: () => void;
  onComplete: () => void;
  lang: string;
}) {
  const { t } = useTranslation();
  const [success, setSuccess] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const successAnim = useRef(new Animated.Value(0)).current;

  const isUa = lang === 'ua';

  const handleSuccess = () => {
    setSuccess(true);
    setShowCode(true);
    Animated.spring(successAnim, { toValue: 1, useNativeDriver: true }).start();
  };

  const taskTypeLabel =
    level.taskType === 'connect'
      ? t('connect')
      : level.taskType === 'choose'
        ? t('choose')
        : level.taskType === 'fix'
          ? t('fix')
          : t('complete');

  return (
    <View style={ls.container}>
      <StatusBar barStyle="dark-content" />
      <View style={ls.topBar}>
        <TouchableOpacity
          style={ls.backBtn}
          onPress={onBack}
          activeOpacity={0.8}
        >
          <IconBack />
        </TouchableOpacity>
        <View style={ls.topMid}>
          <Text style={ls.topSystem}>
            {system.name[isUa ? 'ua' : 'en']} ·{' '}
            {system.subtitle[isUa ? 'ua' : 'en']}
          </Text>
          <Text style={ls.topTitle}>{level.title[isUa ? 'ua' : 'en']}</Text>
        </View>
        <View style={[ls.typeBadge, { backgroundColor: system.color + '18' }]}>
          <Text style={[ls.typeText, { color: system.color }]}>
            {taskTypeLabel}
          </Text>
        </View>
      </View>

      <ScrollView
        style={ls.scroll}
        contentContainerStyle={ls.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={[ls.missionCard, { borderLeftColor: system.color }]}>
          <Text style={[ls.missionLabel, { color: system.color }]}>
            {t('mission')}
          </Text>
          <Text style={ls.missionText}>
            {level.mission[isUa ? 'ua' : 'en']}
          </Text>
        </View>

        <CityScene
          animation={level.animation}
          success={success}
          cityAlive={t('cityAlive')}
          cityDead={t('cityDead')}
        />

        <View style={ls.taskCard}>
          {!success ? (
            <>
              {level.taskType === 'connect' && (
                <ConnectTask
                  level={level}
                  color={system.color}
                  onSuccess={handleSuccess}
                  tEvents={t('events')}
                  tActions={t('actions')}
                  tCheck={t('checkBtn')}
                  tWrong={t('wrongConnect')}
                />
              )}
              {level.taskType === 'choose' && (
                <ChooseTask
                  level={level}
                  color={system.color}
                  onSuccess={handleSuccess}
                  tLabel={t('chooseLabel')}
                  tCheck={t('checkBtn')}
                />
              )}
              {level.taskType === 'fix' && (
                <FixTask
                  level={level}
                  color={system.color}
                  onSuccess={handleSuccess}
                  tLabel={t('fixLabel')}
                  tFix={t('fixBtn')}
                  tBrokenCode={t('brokenCode')}
                  tBrokenHint={t('brokenHint')}
                />
              )}
              {level.taskType === 'complete' && (
                <CompleteTask
                  level={level}
                  color={system.color}
                  onSuccess={handleSuccess}
                  tLabel={t('completeLabel')}
                  tCheck={t('checkBtn')}
                />
              )}
              <TouchableOpacity
                style={ls.hintRow}
                onPress={() => setShowHint((p) => !p)}
                activeOpacity={0.8}
              >
                <View
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                >
                  <IconBulb color={system.color} />
                  <Text style={[ls.hintToggle, { color: system.color }]}>
                    {showHint ? t('hideHint') : t('hint')}
                  </Text>
                </View>
              </TouchableOpacity>
              {showHint && (
                <View style={[ls.hintBox, { borderLeftColor: system.color }]}>
                  <Text style={ls.hintText}>
                    {level.hint[isUa ? 'ua' : 'en']}
                  </Text>
                </View>
              )}
            </>
          ) : (
            <Animated.View style={{ transform: [{ scale: successAnim }] }}>
              <View style={ls.successBox}>
                <IconStar color={system.color} />
                <Text style={[ls.successTitle, { color: system.color }]}>
                  {t('successTitle')}
                </Text>
                <Text style={ls.successSub}>{t('successSub')}</Text>
              </View>
            </Animated.View>
          )}
        </View>

        {showCode && (
          <View style={ls.codeCard}>
            <Text style={[ls.codeLabel, { color: system.color }]}>
              {t('liveCode')}
            </Text>
            <View style={ls.codeBox}>
              <Text style={ls.codeText}>{level.codePreview}</Text>
            </View>
          </View>
        )}

        {success && (
          <TouchableOpacity
            style={[ls.nextBtn, { backgroundColor: system.color }]}
            onPress={onComplete}
            activeOpacity={0.85}
          >
            <Text style={ls.nextBtnText}>{t('nextBtn')}</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

const ls = StyleSheet.create({
  container: { flex: 1, backgroundColor: UI_BG },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingTop: 44,
    paddingBottom: 10,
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
  topMid: { flex: 1 },
  topSystem: {
    fontSize: 10,
    color: '#9ca3af',
    fontWeight: '700',
    marginBottom: 2,
  },
  topTitle: { fontSize: 16, fontWeight: '800', color: '#0f141e' },
  typeBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  typeText: { fontSize: 11, fontWeight: '800' },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 24 },
  missionCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderLeftWidth: 3,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  missionLabel: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 6,
  },
  missionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0f141e',
    lineHeight: 20,
  },
  taskCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  hintRow: { marginTop: 10, alignItems: 'center' },
  hintToggle: { fontSize: 13, fontWeight: '700' },
  hintBox: {
    marginTop: 8,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 3,
  },
  hintText: { fontSize: 13, color: '#374151', lineHeight: 18 },
  successBox: { alignItems: 'center', paddingVertical: 16, gap: 8 },
  successTitle: { fontSize: 20, fontWeight: '900', marginBottom: 4 },
  successSub: { fontSize: 13, color: '#6b7280' },
  codeCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  codeLabel: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 8,
  },
  codeBox: { backgroundColor: '#0f172a', borderRadius: 12, padding: 14 },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: '#a5f3fc',
    lineHeight: 20,
  },
  nextBtn: {
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  nextBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
});

// ─── ACHIEVEMENTS ──────────────────────────────────────────────────────────────

const ACHIEVEMENTS = [
  {
    id: 'event_engineer',
    labelKey: 'achievement_event_engineer',
    systemId: 'events',
    iconName: 'bolt',
  },
  {
    id: 'toggle_master',
    labelKey: 'achievement_toggle_master',
    systemId: 'toggle',
    iconName: 'switch-horizontal',
  },
  {
    id: 'logic_builder',
    labelKey: 'achievement_logic_builder',
    systemId: 'conditions',
    iconName: 'git-branch',
  },
  {
    id: 'counter_controller',
    labelKey: 'achievement_counter_controller',
    systemId: 'counter',
    iconName: 'hash',
  },
];

// ─── MAIN EXPORT ──────────────────────────────────────────────────────────────

export default function ControlTheCity() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith('uk') ? 'ua' : 'en';

  type Screen = 'systems' | 'levels' | 'play';
  const [screen, setScreen] = useState<Screen>('systems');
  const [activeSystemId, setActiveSystemId] = useState<string | null>(null);
  const [activeLevelId, setActiveLevelId] = useState<string | null>(null);
  const [completedLevels, setCompletedLevels] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      AsyncStorage.getItem(PROGRESS_KEY).then((raw) => {
        if (!active) return;
        try {
          setCompletedLevels(raw ? JSON.parse(raw) : []);
        } catch {
          setCompletedLevels([]);
        }
      });
      return () => {
        active = false;
      };
    }, []),
  );

  const saveCompleted = async (levelId: string) => {
    const updated = completedLevels.includes(levelId)
      ? completedLevels
      : [...completedLevels, levelId];
    setCompletedLevels(updated);
    await AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(updated));
  };

  const activeSystem = SYSTEMS.find((s) => s.id === activeSystemId) ?? null;
  const activeLevel =
    activeSystem?.levels.find((l) => l.id === activeLevelId) ?? null;

  const handleLevelComplete = async () => {
    if (!activeLevel || !activeSystem) return;
    await saveCompleted(activeLevel.id);
    const allLevels = activeSystem.levels;
    const idx = allLevels.findIndex((l) => l.id === activeLevel.id);
    const next = allLevels[idx + 1];
    if (next) {
      setActiveLevelId(next.id);
    } else {
      setScreen('systems');
      setActiveSystemId(null);
      setActiveLevelId(null);
    }
  };

  // ── PLAY SCREEN ──
  if (screen === 'play' && activeLevel && activeSystem) {
    return (
      <LevelScreen
        key={activeLevelId}
        level={activeLevel}
        system={activeSystem}
        onBack={() => setScreen('levels')}
        onComplete={handleLevelComplete}
        lang={lang}
      />
    );
  }

  // ── LEVELS SCREEN ──
  if (screen === 'levels' && activeSystem) {
    const systemProgress = activeSystem.levels.filter((l) =>
      completedLevels.includes(l.id),
    ).length;

    return (
      <View style={main.container}>
        <StatusBar barStyle="dark-content" />
        <View style={main.topBar}>
          <TouchableOpacity
            style={main.backBtn}
            onPress={() => setScreen('systems')}
            activeOpacity={0.8}
          >
            <IconBack />
          </TouchableOpacity>
          <View style={main.topMid}>
            <Text style={main.topTitle}>{activeSystem.name[lang]}</Text>
            <Text style={main.topSub}>{activeSystem.subtitle[lang]}</Text>
          </View>
          <View
            style={[main.badge, { backgroundColor: activeSystem.color + '18' }]}
          >
            <Text style={[main.badgeText, { color: activeSystem.color }]}>
              {systemProgress}/{activeSystem.levels.length}
            </Text>
          </View>
        </View>
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              main.progressCard,
              { borderColor: activeSystem.color + '25' },
            ]}
          >
            <View style={main.progressBarBg}>
              <View
                style={[
                  main.progressBarFill,
                  {
                    width: `${(systemProgress / activeSystem.levels.length) * 100}%`,
                    backgroundColor: activeSystem.color,
                  },
                ]}
              />
            </View>
            <Text style={main.progressLabel}>
              {t('levelsPassed', {
                done: systemProgress,
                total: activeSystem.levels.length,
              })}
            </Text>
          </View>
          {activeSystem.levels.map((level, index) => {
            const isDone = completedLevels.includes(level.id);
            const isLocked =
              index > 0 &&
              !completedLevels.includes(activeSystem.levels[index - 1].id);
            const typeLabel =
              level.taskType === 'connect'
                ? t('connect')
                : level.taskType === 'choose'
                  ? t('choose')
                  : level.taskType === 'fix'
                    ? t('fix')
                    : t('complete');

            return (
              <TouchableOpacity
                key={level.id}
                style={[
                  main.levelCard,
                  {
                    borderColor: isDone ? '#a7f3d0' : activeSystem.color + '22',
                  },
                  isDone && main.levelCardDone,
                  isLocked && main.levelCardLocked,
                ]}
                onPress={() => {
                  if (!isLocked) {
                    setActiveLevelId(level.id);
                    setScreen('play');
                  }
                }}
                activeOpacity={isLocked ? 1 : 0.85}
              >
                <View
                  style={[
                    main.levelNum,
                    {
                      backgroundColor: isDone
                        ? '#16a34a'
                        : isLocked
                          ? '#e5e7eb'
                          : activeSystem.color,
                    },
                  ]}
                >
                  {isDone ? (
                    <IconCheck />
                  ) : isLocked ? (
                    <IconLock />
                  ) : (
                    <Text style={main.levelNumText}>{index + 1}</Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[main.levelTitle, isLocked && { color: '#9ca3af' }]}
                  >
                    {level.title[lang]}
                  </Text>
                  <View
                    style={[
                      main.levelTypeBadge,
                      { backgroundColor: isDone ? '#f0fdf4' : '#f3f4f6' },
                    ]}
                  >
                    <Text
                      style={[
                        main.levelTypeText,
                        { color: isDone ? '#16a34a' : '#6b7280' },
                      ]}
                    >
                      {typeLabel}
                    </Text>
                  </View>
                </View>
                {!isLocked && (
                  <Text style={[main.arrow, { color: activeSystem.color }]}>
                    ›
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  }

  // ── SYSTEMS SCREEN ──
  const totalLevels = SYSTEMS.reduce((acc, s) => acc + s.levels.length, 0);
  const totalDone = completedLevels.length;
  const overallPercent = Math.round((totalDone / totalLevels) * 100);

  return (
    <View style={main.container}>
      <StatusBar barStyle="dark-content" />
      <View style={main.topBar}>
        <TouchableOpacity
          style={main.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >
          <IconBack />
        </TouchableOpacity>
        <View style={main.topMid}>
          <Text style={main.topTitle}>{t('appTitle')}</Text>
          <Text style={main.topSub}>{t('appSub')}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            main.heroCard,
            { backgroundColor: UI_COLOR + '0c', borderColor: UI_COLOR + '25' },
          ]}
        >
          <View
            style={[main.heroIconWrap, { backgroundColor: UI_COLOR + '18' }]}
          >
            <Svg width={32} height={32} viewBox="0 0 32 32">
              <Rect
                x="4"
                y="14"
                width="7"
                height="14"
                rx="1.5"
                fill="none"
                stroke={UI_COLOR}
                strokeWidth={2}
              />
              <Rect
                x="12.5"
                y="8"
                width="7"
                height="20"
                rx="1.5"
                fill="none"
                stroke={UI_COLOR}
                strokeWidth={2}
              />
              <Rect
                x="21"
                y="11"
                width="7"
                height="17"
                rx="1.5"
                fill="none"
                stroke={UI_COLOR}
                strokeWidth={2}
              />
              <Circle cx="16" cy="4" r="2.5" fill={UI_COLOR} />
              <Path
                d="M16 6.5V8"
                stroke={UI_COLOR}
                strokeWidth={1.5}
                strokeLinecap="round"
              />
            </Svg>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[main.heroTitle, { color: UI_COLOR }]}>
              {t('heroTitle')}
            </Text>
            <Text style={main.heroSub}>{t('heroSub')}</Text>
          </View>
        </View>

        <View style={main.progressCard}>
          <View style={main.progressHeader}>
            <Text style={main.progressTitle}>{t('overallProgress')}</Text>
            <Text style={[main.progressPercent, { color: UI_COLOR }]}>
              {overallPercent}%
            </Text>
          </View>
          <View style={main.progressBarBg}>
            <View
              style={[
                main.progressBarFill,
                { width: `${overallPercent}%`, backgroundColor: UI_COLOR },
              ]}
            />
          </View>
          <Text style={main.progressLabel}>
            {totalDone}/{totalLevels} {t('levels')}
          </Text>
        </View>

        <Text style={main.sectionLabel}>{t('systemsLabel')}</Text>

        {SYSTEMS.map((system, idx) => {
          const done = system.levels.filter((l) =>
            completedLevels.includes(l.id),
          ).length;
          const isLocked =
            idx > 0 &&
            SYSTEMS[idx - 1].levels.some(
              (l) => !completedLevels.includes(l.id),
            );
          const pct = Math.round((done / system.levels.length) * 100);
          return (
            <TouchableOpacity
              key={system.id}
              style={[
                main.systemCard,
                { borderColor: system.color + '28' },
                isLocked && main.systemCardLocked,
              ]}
              onPress={() => {
                if (!isLocked) {
                  setActiveSystemId(system.id);
                  setScreen('levels');
                }
              }}
              activeOpacity={isLocked ? 1 : 0.85}
            >
              <View
                style={[
                  main.systemIcon,
                  { backgroundColor: system.color + '18' },
                ]}
              >
                <SystemIcon
                  name={system.iconName}
                  color={system.color}
                  size={22}
                />
              </View>
              <View style={{ flex: 1 }}>
                <View style={main.systemRow}>
                  <Text
                    style={[main.systemName, isLocked && { color: '#9ca3af' }]}
                  >
                    {system.subtitle[lang]}
                  </Text>
                  {done === system.levels.length ? (
                    <View style={main.doneBadge}>
                      <Text style={main.doneBadgeText}>{t('done')}</Text>
                    </View>
                  ) : isLocked ? (
                    <View style={main.lockedBadge}>
                      <Text style={main.lockedBadgeText}>{t('locked')}</Text>
                    </View>
                  ) : (
                    <View
                      style={[
                        main.openBadge,
                        { backgroundColor: system.color + '18' },
                      ]}
                    >
                      <Text
                        style={[main.openBadgeText, { color: system.color }]}
                      >
                        {t('available')}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={main.systemNum}>{system.name[lang]}</Text>
                <View style={main.miniProgressBg}>
                  <View
                    style={[
                      main.miniProgressFill,
                      { width: `${pct}%`, backgroundColor: system.color },
                    ]}
                  />
                </View>
                <Text style={main.systemMeta}>
                  {done}/{system.levels.length} {t('levels')}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}

        <View style={main.achieveCard}>
          <Text style={main.achieveTitle}>{t('achievements')}</Text>
          <View style={main.achieveGrid}>
            {ACHIEVEMENTS.map((a) => {
              const system = SYSTEMS.find((s) => s.id === a.systemId);
              const isUnlocked = system
                ? system.levels.every((l) => completedLevels.includes(l.id))
                : false;
              return (
                <View
                  key={a.id}
                  style={[
                    main.achievePill,
                    isUnlocked ? main.achieveUnlocked : main.achieveLocked,
                  ]}
                >
                  <View style={{ marginRight: 6 }}>
                    <SystemIcon
                      name={a.iconName}
                      color={isUnlocked ? '#16a34a' : '#9ca3af'}
                      size={14}
                    />
                  </View>
                  <Text
                    style={[
                      main.achieveText,
                      isUnlocked
                        ? main.achieveTextUnlocked
                        : main.achieveTextLocked,
                    ]}
                  >
                    {t(a.labelKey)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const main = StyleSheet.create({
  container: { flex: 1, backgroundColor: UI_BG },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingTop: 44,
    paddingBottom: 10,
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
  topMid: { flex: 1 },
  topTitle: { fontSize: 17, fontWeight: '800', color: '#0f141e' },
  topSub: { fontSize: 11, color: '#6b7280', marginTop: 2 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { fontSize: 12, fontWeight: '800' },
  heroCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  heroIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroTitle: { fontSize: 14, fontWeight: '800', marginBottom: 3 },
  heroSub: { fontSize: 12, color: '#6b7280', lineHeight: 17 },
  progressCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: '#e0e7ff',
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressTitle: { fontSize: 13, fontWeight: '700', color: '#0f141e' },
  progressPercent: { fontSize: 13, fontWeight: '800' },
  progressBarBg: {
    height: 6,
    backgroundColor: '#e0e7ff',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressBarFill: { height: 6, borderRadius: 4 },
  progressLabel: { fontSize: 11, color: '#6b7280' },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    color: '#6b7280',
    marginBottom: 10,
  },
  systemCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
    borderWidth: 1.5,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  systemCardLocked: { opacity: 0.55 },
  systemIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  systemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  systemName: { fontSize: 15, fontWeight: '700', color: '#0f141e' },
  systemNum: { fontSize: 11, color: '#9ca3af', marginBottom: 6 },
  miniProgressBg: {
    height: 4,
    backgroundColor: '#e0e7ff',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  miniProgressFill: { height: 4, borderRadius: 3 },
  systemMeta: { fontSize: 10, color: '#9ca3af' },
  doneBadge: {
    backgroundColor: '#f0fdf4',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  doneBadgeText: { color: '#16a34a', fontSize: 10, fontWeight: '700' },
  lockedBadge: {
    backgroundColor: '#f3f4f6',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  lockedBadgeText: { color: '#9ca3af', fontSize: 10, fontWeight: '700' },
  openBadge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  openBadgeText: { fontSize: 10, fontWeight: '700' },
  levelCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
    borderWidth: 1.5,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  levelCardDone: { backgroundColor: '#f0fdf4', borderColor: '#a7f3d0' },
  levelCardLocked: { opacity: 0.5 },
  levelNum: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  levelNumText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  levelTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f141e',
    marginBottom: 4,
  },
  levelTypeBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  levelTypeText: { fontSize: 10, fontWeight: '700' },
  arrow: { fontSize: 22 },
  achieveCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e0e7ff',
    marginTop: 4,
  },
  achieveTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f141e',
    marginBottom: 10,
  },
  achieveGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  achievePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
  },
  achieveUnlocked: { backgroundColor: '#f0fdf4', borderColor: '#a7f3d0' },
  achieveLocked: { backgroundColor: '#f9fafb', borderColor: '#e5e7eb' },
  achieveText: { fontSize: 11, fontWeight: '700' },
  achieveTextUnlocked: { color: '#16a34a' },
  achieveTextLocked: { color: '#9ca3af' },
});
