import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Animated,
    PanResponder,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

const METRO_PROGRESS_KEY = 'dom_metro_completed_routes';

const UI_COLOR = '#7c6ef5';
const UI_BG_LIGHT = '#F5F5FF';

type MetroRouteId = 'basic' | 'navigation' | 'content' | 'media' | 'website';

type NodeType =
  | 'body'
  | 'header'
  | 'main'
  | 'footer'
  | 'nav'
  | 'ul'
  | 'li'
  | 'section'
  | 'article'
  | 'h1'
  | 'p'
  | 'img'
  | 'button'
  | 'a'
  | 'aside';

type MetroNode = {
  id: string;
  tag: string;
  type: NodeType;
  x: number;
  y: number;
  hint: string;
};

type MetroConnection = {
  parent: string;
  child: string;
};

type MetroRoute = {
  id: MetroRouteId;
  title: string;
  subtitle: string;
  color: string;
  description: string;
  task: string;
  nodes: MetroNode[];
  correctConnections: MetroConnection[];
};

type FeedbackState = {
  type: 'success' | 'error' | null;
  message: string;
};

const LINE_COLORS: Record<NodeType, string> = {
  body: '#6970DF',
  header: '#6970DF',
  main: '#6970DF',
  footer: '#6970DF',
  nav: '#6970DF',
  ul: '#6970DF',
  li: '#6970DF',
  section: '#6970DF',
  article: '#6970DF',
  h1: '#6970DF',
  p: '#6970DF',
  img: '#6970DF',
  button: '#6970DF',
  a: '#6970DF',
  aside: '#6970DF',
};

const METRO_ROUTES: MetroRoute[] = [
  {
    id: 'basic',
    title: 'Route 1',
    subtitle: 'Basic Structure',
    color: UI_COLOR,
    description: 'Побудуй базову DOM-структуру сторінки.',
    task: '<body> має містити <header>, <main> і <footer>.',
    nodes: [
      {
        id: 'body',
        tag: '<body>',
        type: 'body',
        x: 128,
        y: 54,
        hint: 'body — головний контейнер видимого вмісту сторінки.',
      },
      {
        id: 'header',
        tag: '<header>',
        type: 'header',
        x: 52,
        y: 156,
        hint: 'header зазвичай містить верхню частину сайту.',
      },
      {
        id: 'main',
        tag: '<main>',
        type: 'main',
        x: 128,
        y: 156,
        hint: 'main містить основний контент сторінки.',
      },
      {
        id: 'footer',
        tag: '<footer>',
        type: 'footer',
        x: 204,
        y: 156,
        hint: 'footer — нижня частина сторінки.',
      },
    ],
    correctConnections: [
      { parent: 'body', child: 'header' },
      { parent: 'body', child: 'main' },
      { parent: 'body', child: 'footer' },
    ],
  },
  {
    id: 'navigation',
    title: 'Route 2',
    subtitle: 'Navigation Line',
    color: UI_COLOR,
    description: 'Збери структуру навігації.',
    task: '<header> містить <nav>, всередині <nav> є <ul>, а всередині <ul> — <li>.',
    nodes: [
      {
        id: 'body',
        tag: '<body>',
        type: 'body',
        x: 128,
        y: 46,
        hint: 'body — корінь видимого DOM.',
      },
      {
        id: 'header',
        tag: '<header>',
        type: 'header',
        x: 128,
        y: 122,
        hint: 'header може містити логотип і навігацію.',
      },
      {
        id: 'nav',
        tag: '<nav>',
        type: 'nav',
        x: 128,
        y: 198,
        hint: 'nav відповідає за навігаційні посилання.',
      },
      {
        id: 'ul',
        tag: '<ul>',
        type: 'ul',
        x: 72,
        y: 272,
        hint: 'ul — список пунктів меню.',
      },
      {
        id: 'li',
        tag: '<li>',
        type: 'li',
        x: 184,
        y: 272,
        hint: 'li — окремий пункт списку.',
      },
      {
        id: 'main-distractor',
        tag: '<main>',
        type: 'main',
        x: 228,
        y: 112,
        hint: 'Цей тег не потрібен для цього маршруту.',
      },
    ],
    correctConnections: [
      { parent: 'body', child: 'header' },
      { parent: 'header', child: 'nav' },
      { parent: 'nav', child: 'ul' },
      { parent: 'ul', child: 'li' },
    ],
  },
  {
    id: 'content',
    title: 'Route 3',
    subtitle: 'Content Line',
    color: UI_COLOR,
    description: 'Побудуй контентну DOM-гілку.',
    task: '<main> містить <section>, у section є <article>, а article містить <h1> і <p>.',
    nodes: [
      {
        id: 'body',
        tag: '<body>',
        type: 'body',
        x: 128,
        y: 42,
        hint: 'body містить усе, що бачить користувач.',
      },
      {
        id: 'main',
        tag: '<main>',
        type: 'main',
        x: 128,
        y: 112,
        hint: 'main — основний контент.',
      },
      {
        id: 'section',
        tag: '<section>',
        type: 'section',
        x: 128,
        y: 186,
        hint: 'section групує тематичний блок.',
      },
      {
        id: 'article',
        tag: '<article>',
        type: 'article',
        x: 128,
        y: 260,
        hint: 'article — самостійний змістовий блок.',
      },
      {
        id: 'h1',
        tag: '<h1>',
        type: 'h1',
        x: 68,
        y: 334,
        hint: 'h1 — головний заголовок.',
      },
      {
        id: 'p',
        tag: '<p>',
        type: 'p',
        x: 188,
        y: 334,
        hint: 'p — абзац тексту.',
      },
    ],
    correctConnections: [
      { parent: 'body', child: 'main' },
      { parent: 'main', child: 'section' },
      { parent: 'section', child: 'article' },
      { parent: 'article', child: 'h1' },
      { parent: 'article', child: 'p' },
    ],
  },
  {
    id: 'media',
    title: 'Route 4',
    subtitle: 'Media Line',
    color: UI_COLOR,
    description: 'Додай медіа та інтерактивні елементи.',
    task: '<section> містить <img>, <button> і <a>. Не підключай зайві станції.',
    nodes: [
      {
        id: 'body',
        tag: '<body>',
        type: 'body',
        x: 128,
        y: 42,
        hint: 'body — головна станція DOM.',
      },
      {
        id: 'main',
        tag: '<main>',
        type: 'main',
        x: 128,
        y: 116,
        hint: 'main містить основний контент.',
      },
      {
        id: 'section',
        tag: '<section>',
        type: 'section',
        x: 128,
        y: 190,
        hint: 'section може містити медіа й кнопки.',
      },
      {
        id: 'img',
        tag: '<img>',
        type: 'img',
        x: 46,
        y: 274,
        hint: 'img — зображення.',
      },
      {
        id: 'button',
        tag: '<button>',
        type: 'button',
        x: 128,
        y: 274,
        hint: 'button — дія користувача.',
      },
      {
        id: 'a',
        tag: '<a>',
        type: 'a',
        x: 212,
        y: 274,
        hint: 'a — посилання.',
      },
      {
        id: 'footer-distractor',
        tag: '<footer>',
        type: 'footer',
        x: 218,
        y: 112,
        hint: 'Цей тег не потрібен у цьому маршруті.',
      },
    ],
    correctConnections: [
      { parent: 'body', child: 'main' },
      { parent: 'main', child: 'section' },
      { parent: 'section', child: 'img' },
      { parent: 'section', child: 'button' },
      { parent: 'section', child: 'a' },
    ],
  },
  {
    id: 'website',
    title: 'Route 5',
    subtitle: 'Full Website',
    color: UI_COLOR,
    description: 'Збери повну структуру сторінки.',
    task: 'Побудуй повний DOM: header з nav, main із section/article, footer внизу.',
    nodes: [
      {
        id: 'body',
        tag: '<body>',
        type: 'body',
        x: 128,
        y: 34,
        hint: 'body — головний контейнер сторінки.',
      },
      {
        id: 'header',
        tag: '<header>',
        type: 'header',
        x: 64,
        y: 106,
        hint: 'header — верх сайту.',
      },
      {
        id: 'nav',
        tag: '<nav>',
        type: 'nav',
        x: 64,
        y: 180,
        hint: 'nav міститься в header.',
      },
      {
        id: 'ul',
        tag: '<ul>',
        type: 'ul',
        x: 64,
        y: 254,
        hint: 'ul містить li.',
      },
      {
        id: 'li',
        tag: '<li>',
        type: 'li',
        x: 64,
        y: 328,
        hint: 'li — пункт меню.',
      },
      {
        id: 'main',
        tag: '<main>',
        type: 'main',
        x: 180,
        y: 106,
        hint: 'main — основний контент.',
      },
      {
        id: 'section',
        tag: '<section>',
        type: 'section',
        x: 180,
        y: 180,
        hint: 'section — тематичний блок.',
      },
      {
        id: 'article',
        tag: '<article>',
        type: 'article',
        x: 180,
        y: 254,
        hint: 'article — самостійний блок.',
      },
      {
        id: 'h1',
        tag: '<h1>',
        type: 'h1',
        x: 138,
        y: 328,
        hint: 'h1 — заголовок article.',
      },
      {
        id: 'p',
        tag: '<p>',
        type: 'p',
        x: 222,
        y: 328,
        hint: 'p — текст article.',
      },
      {
        id: 'footer',
        tag: '<footer>',
        type: 'footer',
        x: 128,
        y: 402,
        hint: 'footer — нижня частина сайту.',
      },
      {
        id: 'aside-distractor',
        tag: '<aside>',
        type: 'aside',
        x: 248,
        y: 180,
        hint: 'Це зайва станція для цього маршруту.',
      },
    ],
    correctConnections: [
      { parent: 'body', child: 'header' },
      { parent: 'header', child: 'nav' },
      { parent: 'nav', child: 'ul' },
      { parent: 'ul', child: 'li' },
      { parent: 'body', child: 'main' },
      { parent: 'main', child: 'section' },
      { parent: 'section', child: 'article' },
      { parent: 'article', child: 'h1' },
      { parent: 'article', child: 'p' },
      { parent: 'body', child: 'footer' },
    ],
  },
];

function IconBack({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path
        d="M19 12H5M12 19l-7-7 7-7"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

function IconCheck({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        d="M20 6L9 17l-5-5"
        stroke={color}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

function IconTrash({ color }: { color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24">
      <Path
        d="M3 6h18M8 6V4h8v2M9 10v8M15 10v8M6 6l1 15h10l1-15"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

function connectionKey(connection: MetroConnection) {
  return `${connection.parent}->${connection.child}`;
}

function sameConnection(a: MetroConnection, b: MetroConnection) {
  return a.parent === b.parent && a.child === b.child;
}

function isCorrectConnection(route: MetroRoute, connection: MetroConnection) {
  return route.correctConnections.some((c) => sameConnection(c, connection));
}

function getNode(route: MetroRoute, id: string) {
  return route.nodes.find((node) => node.id === id);
}

function isNodeActivated(
  route: MetroRoute,
  nodeId: string,
  connections: MetroConnection[],
) {
  if (nodeId === 'body') return true;

  return route.correctConnections.some(
    (correct) =>
      correct.child === nodeId &&
      connections.some((current) => sameConnection(current, correct)),
  );
}

function getCompletion(route: MetroRoute, connections: MetroConnection[]) {
  const correctCount = route.correctConnections.filter((correct) =>
    connections.some((current) => sameConnection(current, correct)),
  ).length;

  return Math.round((correctCount / route.correctConnections.length) * 100);
}

function hasWrongConnections(
  route: MetroRoute,
  connections: MetroConnection[],
) {
  return connections.some(
    (connection) => !isCorrectConnection(route, connection),
  );
}

function isRouteCompleted(route: MetroRoute, connections: MetroConnection[]) {
  const hasAll = route.correctConnections.every((correct) =>
    connections.some((current) => sameConnection(current, correct)),
  );

  return hasAll && !hasWrongConnections(route, connections);
}

const BOARD_WIDTH = 300;
const BOARD_HEIGHT = 430;
const STATION_WIDTH = 72;
const STATION_HEIGHT = 40;
const BOARD_PADDING = 16;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function shuffle<T>(items: T[]) {
  return [...items].sort(() => Math.random() - 0.5);
}

function getScrambledPositions(route: MetroRoute) {
  const grid = [
    { x: 22, y: 26 },
    { x: 116, y: 30 },
    { x: 206, y: 24 },
    { x: 42, y: 96 },
    { x: 152, y: 104 },
    { x: 216, y: 112 },
    { x: 24, y: 182 },
    { x: 122, y: 178 },
    { x: 210, y: 190 },
    { x: 52, y: 270 },
    { x: 162, y: 264 },
    { x: 216, y: 298 },
    { x: 28, y: 358 },
    { x: 128, y: 352 },
    { x: 214, y: 360 },
  ];

  const shuffled = shuffle(grid);
  const nextPositions: Record<string, { x: number; y: number }> = {};

  route.nodes.forEach((node, index) => {
    const pos = shuffled[index % shuffled.length];

    nextPositions[node.id] = {
      x: clamp(
        pos.x,
        BOARD_PADDING,
        BOARD_WIDTH - STATION_WIDTH - BOARD_PADDING,
      ),
      y: clamp(
        pos.y,
        BOARD_PADDING,
        BOARD_HEIGHT - STATION_HEIGHT - BOARD_PADDING,
      ),
    };
  });

  return nextPositions;
}

function IconGame({ color }: { color: string }) {
  return (
    <Svg width={30} height={30} viewBox="0 0 32 32">
      <Circle
        cx="8"
        cy="9"
        r="4"
        fill="none"
        stroke={color}
        strokeWidth={2.2}
      />
      <Circle
        cx="23"
        cy="7"
        r="4"
        fill="none"
        stroke={color}
        strokeWidth={2.2}
      />
      <Circle
        cx="16"
        cy="24"
        r="4"
        fill="none"
        stroke={color}
        strokeWidth={2.2}
      />
      <Path
        d="M11.6 10.2L19.2 8.2M10.2 12.4L14.2 20.4M21.2 10.4L17.8 20.4"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

const ACHIEVEMENTS: {
  key: string;
  fallback: string;
  isActive: (completed: MetroRouteId[]) => boolean;
}[] = [
  {
    key: 'dom_metro_achievement_builder',
    fallback: 'DOM Builder',
    isActive: (completed) => completed.length >= 1,
  },
  {
    key: 'dom_metro_achievement_navigation',
    fallback: 'Navigation Expert',
    isActive: (completed) => completed.includes('navigation'),
  },
  {
    key: 'dom_metro_achievement_architect',
    fallback: 'Structure Architect',
    isActive: (completed) => completed.includes('website'),
  },
  {
    key: 'dom_metro_achievement_nesting',
    fallback: 'Nesting Pro',
    isActive: (completed) => completed.length >= 3,
  },
];

const DOM_METRO_FALLBACKS = {
  en: {
    dom_metro_title: 'DOM Metro',
    dom_metro_subtitle: 'Build HTML as an interactive DOM map',
    dom_metro_game_title: 'DOM Metro Game',
    dom_metro_game_text:
      'Connect parent and child tags to understand HTML structure visually.',
    dom_metro_progress_title: 'Route progress',
    dom_metro_routes_completed_short: 'routes completed',
    dom_metro_routes_label: 'METRO ROUTES',
    dom_metro_locked: 'Locked',
    dom_metro_available: 'Available',
    dom_metro_achievements: 'Achievements',
    dom_metro_task_label: 'TASK',
    dom_metro_stations: 'Stations',
    dom_metro_lines: 'Lines',
    dom_metro_map_title: 'DOM Map',
    dom_metro_hint: 'Hint',
    dom_metro_hint_text:
      'Start with <body>. A DOM child can have only one parent.',
    dom_metro_selected: 'Selected',
    dom_metro_tap_child: 'Tap a child station.',
    dom_metro_tap_parent_child: 'Tap a parent station, then a child station.',
    dom_metro_connections_title: 'DOM connections',
    dom_metro_clear: 'Clear',
    dom_metro_empty_connections: 'No lines yet. Create the first connection.',
    dom_metro_live_preview: 'Live Preview',
    dom_metro_live_preview_sub:
      'The page appears after correct DOM connections.',
    dom_metro_preview_header: 'Header',
    dom_metro_preview_nav: 'nav',
    dom_metro_preview_home: 'Home',
    dom_metro_preview_about: 'About',
    dom_metro_preview_main: 'Main content',
    dom_metro_preview_section: 'Section',
    dom_metro_preview_title: 'DOM Metro Title',
    dom_metro_preview_paragraph:
      'When the structure is correct, the page is easy to understand.',
    dom_metro_preview_button: 'Button',
    dom_metro_preview_link: 'Animated link',
    dom_metro_preview_footer: 'Footer',
    dom_metro_restart: 'Restart',
    dom_metro_finish_route: 'Finish route',
    dom_metro_check: 'Check',
    dom_metro_red_lines_hint:
      'Red lines are incorrect parent/child connections.',
    dom_metro_save_error: 'Could not save progress. Please try again.',
    dom_metro_choose_child: 'Choose a child station to connect.',
    dom_metro_selection_cancelled: 'Selection cancelled.',
    dom_metro_connection_exists: 'This connection already exists.',
    dom_metro_one_parent_error: 'In DOM, one element cannot have two parents.',
    dom_metro_correct_connection: 'Correct connection.',
    dom_metro_wrong_connection: 'Wrong parent/child connection.',
    dom_metro_connection_removed:
      'Connection removed. You can rebuild the route.',
    dom_metro_route_completed_message: 'The DOM route is correct!',
    dom_metro_wrong_lines:
      'There are incorrect lines. Remove the red connections and try again.',
    dom_metro_missing_connections: 'Some connections are still missing:',
    dom_metro_cleared: 'Map cleared. Start again.',
    dom_metro_basic_subtitle: 'Basic Structure',
    dom_metro_basic_description: 'Build the basic DOM structure of a page.',
    dom_metro_basic_task: '<body> must contain <header>, <main> and <footer>.',
    dom_metro_navigation_subtitle: 'Navigation Line',
    dom_metro_navigation_description: 'Build the navigation structure.',
    dom_metro_navigation_task:
      '<header> contains <nav>, <nav> contains <ul>, and <ul> contains <li>.',
    dom_metro_content_subtitle: 'Content Line',
    dom_metro_content_description: 'Build the content DOM branch.',
    dom_metro_content_task:
      '<main> contains <section>, section contains <article>, and article contains <h1> and <p>.',
    dom_metro_media_subtitle: 'Media Line',
    dom_metro_media_description: 'Add media and interactive elements.',
    dom_metro_media_task:
      '<section> contains <img>, <button> and <a>. Do not connect extra stations.',
    dom_metro_website_subtitle: 'Full Website',
    dom_metro_website_description: 'Build a full page structure.',
    dom_metro_website_task:
      'Build the full DOM: header with nav, main with section/article, and footer at the bottom.',
    dom_metro_tag_body_hint: 'body is the main container of the visible page.',
    dom_metro_tag_header_hint: 'header is the top part of the page.',
    dom_metro_tag_main_hint: 'main contains the main content.',
    dom_metro_tag_footer_hint: 'footer is the bottom part of the page.',
    dom_metro_tag_nav_hint: 'nav contains navigation links.',
    dom_metro_tag_ul_hint: 'ul is a list container.',
    dom_metro_tag_li_hint: 'li is one list item.',
    dom_metro_tag_section_hint: 'section groups a thematic block.',
    dom_metro_tag_article_hint: 'article is an independent content block.',
    dom_metro_tag_h1_hint: 'h1 is the main heading.',
    dom_metro_tag_p_hint: 'p is a text paragraph.',
    dom_metro_tag_img_hint: 'img is an image.',
    dom_metro_tag_button_hint: 'button is a user action.',
    dom_metro_tag_a_hint: 'a is a link.',
    dom_metro_tag_aside_hint: 'aside is extra side content.',
  },
  uk: {
    dom_metro_title: 'DOM Metro',
    dom_metro_subtitle: 'Будуй HTML як інтерактивну DOM-карту',
    dom_metro_game_title: 'DOM Metro Game',
    dom_metro_game_text:
      'Зʼєднуй батьківські та дочірні теги, щоб візуально зрозуміти HTML-структуру.',
    dom_metro_progress_title: 'Прогрес маршрутів',
    dom_metro_routes_completed_short: 'маршрутів завершено',
    dom_metro_routes_label: 'МАРШРУТИ',
    dom_metro_locked: 'Закрито',
    dom_metro_available: 'Доступно',
    dom_metro_achievements: 'Досягнення',
    dom_metro_task_label: 'ЗАВДАННЯ',
    dom_metro_stations: 'Станції',
    dom_metro_lines: 'Лінії',
    dom_metro_map_title: 'DOM-карта',
    dom_metro_hint: 'Підказка',
    dom_metro_hint_text:
      'Починай із <body>. У DOM дочірній елемент має лише одного батька.',
    dom_metro_selected: 'Обрано',
    dom_metro_tap_child: 'Тапни дочірню станцію.',
    dom_metro_tap_parent_child: 'Тапни станцію-parent, потім станцію-child.',
    dom_metro_connections_title: 'DOM-зʼєднання',
    dom_metro_clear: 'Очистити',
    dom_metro_empty_connections: 'Ліній ще немає. Створи перше зʼєднання.',
    dom_metro_live_preview: 'Live Preview',
    dom_metro_live_preview_sub:
      'Сторінка зʼявляється після правильних DOM-зʼєднань.',
    dom_metro_preview_header: 'Header',
    dom_metro_preview_nav: 'nav',
    dom_metro_preview_home: 'Головна',
    dom_metro_preview_about: 'Про нас',
    dom_metro_preview_main: 'Основний контент',
    dom_metro_preview_section: 'Section',
    dom_metro_preview_title: 'DOM Metro Title',
    dom_metro_preview_paragraph:
      'Коли структура правильна, сторінка стає зрозумілою.',
    dom_metro_preview_button: 'Кнопка',
    dom_metro_preview_link: 'Анімоване посилання',
    dom_metro_preview_footer: 'Footer',
    dom_metro_restart: 'Заново',
    dom_metro_finish_route: 'Завершити маршрут',
    dom_metro_check: 'Перевірити',
    dom_metro_red_lines_hint:
      'Червоні лінії — неправильні parent/child звʼязки.',
    dom_metro_save_error: 'Не вдалося зберегти прогрес. Спробуй ще раз.',
    dom_metro_choose_child: 'Обери дочірню станцію для зʼєднання.',
    dom_metro_selection_cancelled: 'Вибір скасовано.',
    dom_metro_connection_exists: 'Таке зʼєднання вже існує.',
    dom_metro_one_parent_error: 'У DOM один елемент не може мати двох батьків.',
    dom_metro_correct_connection: 'Правильне зʼєднання.',
    dom_metro_wrong_connection: 'Неправильний parent/child звʼязок.',
    dom_metro_connection_removed:
      'Зʼєднання видалено. Можеш перебудувати маршрут.',
    dom_metro_route_completed_message: 'DOM-маршрут побудовано правильно!',
    dom_metro_wrong_lines:
      'Є неправильні лінії. Видали червоні зʼєднання й спробуй ще.',
    dom_metro_missing_connections: 'Ще не вистачає зʼєднань:',
    dom_metro_cleared: 'Карту очищено. Почни знову.',
    dom_metro_basic_subtitle: 'Базова структура',
    dom_metro_basic_description: 'Побудуй базову DOM-структуру сторінки.',
    dom_metro_basic_task: '<body> має містити <header>, <main> і <footer>.',
    dom_metro_navigation_subtitle: 'Навігація',
    dom_metro_navigation_description: 'Збери структуру навігації.',
    dom_metro_navigation_task:
      '<header> містить <nav>, всередині <nav> є <ul>, а всередині <ul> — <li>.',
    dom_metro_content_subtitle: 'Контентна гілка',
    dom_metro_content_description: 'Побудуй контентну DOM-гілку.',
    dom_metro_content_task:
      '<main> містить <section>, у section є <article>, а article містить <h1> і <p>.',
    dom_metro_media_subtitle: 'Медіа та дії',
    dom_metro_media_description: 'Додай медіа та інтерактивні елементи.',
    dom_metro_media_task:
      '<section> містить <img>, <button> і <a>. Не підключай зайві станції.',
    dom_metro_website_subtitle: 'Повна сторінка',
    dom_metro_website_description: 'Збери повну структуру сторінки.',
    dom_metro_website_task:
      'Побудуй повний DOM: header з nav, main із section/article, footer внизу.',
    dom_metro_tag_body_hint:
      'body — головний контейнер видимого вмісту сторінки.',
    dom_metro_tag_header_hint: 'header — верхня частина сторінки.',
    dom_metro_tag_main_hint: 'main містить основний контент.',
    dom_metro_tag_footer_hint: 'footer — нижня частина сторінки.',
    dom_metro_tag_nav_hint: 'nav відповідає за навігаційні посилання.',
    dom_metro_tag_ul_hint: 'ul — список пунктів меню.',
    dom_metro_tag_li_hint: 'li — окремий пункт списку.',
    dom_metro_tag_section_hint: 'section групує тематичний блок.',
    dom_metro_tag_article_hint: 'article — самостійний змістовий блок.',
    dom_metro_tag_h1_hint: 'h1 — головний заголовок.',
    dom_metro_tag_p_hint: 'p — абзац тексту.',
    dom_metro_tag_img_hint: 'img — зображення.',
    dom_metro_tag_button_hint: 'button — дія користувача.',
    dom_metro_tag_a_hint: 'a — посилання.',
    dom_metro_tag_aside_hint: 'aside — додатковий бічний контент.',
  },
} as const;

type DomMetroLang = keyof typeof DOM_METRO_FALLBACKS;

function getDomMetroLang(language?: string): DomMetroLang {
  return String(language || '')
    .toLowerCase()
    .startsWith('uk')
    ? 'uk'
    : 'en';
}

export default function DomMetroGame() {
  const router = useRouter();
  const { t, i18n } = useTranslation();

  const tr = useCallback(
    (key: string, fallback: string) => {
      const lang = getDomMetroLang(i18n.language);
      const builtInFallback =
        DOM_METRO_FALLBACKS[lang][
          key as keyof (typeof DOM_METRO_FALLBACKS)[typeof lang]
        ];
      return t(key, { defaultValue: builtInFallback ?? fallback }) as string;
    },
    [i18n.language, t],
  );

  const routeSubtitle = useCallback(
    (item: MetroRoute) => tr(`dom_metro_${item.id}_subtitle`, item.subtitle),
    [tr],
  );

  const routeDescription = useCallback(
    (item: MetroRoute) =>
      tr(`dom_metro_${item.id}_description`, item.description),
    [tr],
  );

  const routeTask = useCallback(
    (item: MetroRoute) => tr(`dom_metro_${item.id}_task`, item.task),
    [tr],
  );

  const nodeHint = useCallback(
    (_item: MetroRoute, node: MetroNode) =>
      tr(`dom_metro_tag_${node.type}_hint`, node.hint),
    [tr],
  );

  const [screen, setScreen] = useState<'routes' | 'play'>('routes');
  const [routeId, setRouteId] = useState<MetroRouteId>('basic');
  const [completedRoutes, setCompletedRoutes] = useState<MetroRouteId[]>([]);
  const [positions, setPositions] = useState<
    Record<string, { x: number; y: number }>
  >({});
  const [connections, setConnections] = useState<MetroConnection[]>([]);
  const [selectedStation, setSelectedStation] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState>({
    type: null,
    message: '',
  });
  const [showHint, setShowHint] = useState(false);
  const [scrollEnabled, setScrollEnabled] = useState(true);

  const pulse = useRef(new Animated.Value(1)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const dragRef = useRef({
    id: null as string | null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });

  const route = useMemo(
    () => METRO_ROUTES.find((item) => item.id === routeId) ?? METRO_ROUTES[0],
    [routeId],
  );

  const completion = getCompletion(route, connections);
  const completed = isRouteCompleted(route, connections);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const load = async () => {
        try {
          const raw = await AsyncStorage.getItem(METRO_PROGRESS_KEY);
          const parsed = raw ? JSON.parse(raw) : [];

          if (!active) return;

          if (Array.isArray(parsed)) {
            const valid = parsed.filter((id): id is MetroRouteId =>
              METRO_ROUTES.some((item) => item.id === id),
            );
            setCompletedRoutes(valid);
          } else {
            setCompletedRoutes([]);
          }
        } catch {
          if (active) setCompletedRoutes([]);
        }
      };

      load();

      return () => {
        active = false;
      };
    }, []),
  );

  const resetRoute = useCallback((nextRoute: MetroRoute) => {
    setPositions(getScrambledPositions(nextRoute));
    setConnections([]);
    setSelectedStation(null);
    setFeedback({ type: null, message: '' });
    setShowHint(false);
    setScrollEnabled(true);
  }, []);

  const startRoute = (nextRouteId: MetroRouteId) => {
    const nextRoute =
      METRO_ROUTES.find((item) => item.id === nextRouteId) ?? METRO_ROUTES[0];

    setRouteId(nextRoute.id);
    resetRoute(nextRoute);
    setScreen('play');
  };

  const saveRouteCompleted = async () => {
    if (completedRoutes.includes(route.id)) return true;

    const updated = [...completedRoutes, route.id];
    setCompletedRoutes(updated);

    try {
      await AsyncStorage.setItem(METRO_PROGRESS_KEY, JSON.stringify(updated));
      return true;
    } catch {
      setFeedback({
        type: 'error',
        message: tr(
          'dom_metro_save_error',
          'Could not save progress. Please try again.',
        ),
      });
      return false;
    }
  };

  const animateSuccess = () => {
    Animated.sequence([
      Animated.timing(pulse, {
        toValue: 1.04,
        duration: 130,
        useNativeDriver: true,
      }),
      Animated.timing(pulse, {
        toValue: 1,
        duration: 130,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const animateError = () => {
    Animated.sequence([
      Animated.timing(shake, {
        toValue: 8,
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: -8,
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: 4,
        duration: 60,
        useNativeDriver: true,
      }),
      Animated.timing(shake, {
        toValue: 0,
        duration: 60,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleStationTap = (stationId: string) => {
    if (!selectedStation) {
      const node = getNode(route, stationId);
      setSelectedStation(stationId);
      setFeedback({
        type: null,
        message: node
          ? nodeHint(route, node)
          : tr('dom_metro_choose_child', 'Choose a child station to connect.'),
      });
      return;
    }

    if (selectedStation === stationId) {
      setSelectedStation(null);
      setFeedback({
        type: null,
        message: tr('dom_metro_selection_cancelled', 'Selection cancelled.'),
      });
      return;
    }

    const nextConnection = { parent: selectedStation, child: stationId };

    const alreadyExists = connections.some((connection) =>
      sameConnection(connection, nextConnection),
    );

    if (alreadyExists) {
      setSelectedStation(null);
      setFeedback({
        type: null,
        message: tr(
          'dom_metro_connection_exists',
          'This connection already exists.',
        ),
      });
      return;
    }

    const childAlreadyHasParent = connections.some(
      (connection) => connection.child === stationId,
    );

    if (childAlreadyHasParent) {
      setSelectedStation(null);
      setFeedback({
        type: 'error',
        message: tr(
          'dom_metro_one_parent_error',
          'In DOM, one element cannot have two parents.',
        ),
      });
      animateError();
      return;
    }

    const nextConnections = [...connections, nextConnection];
    setConnections(nextConnections);
    setSelectedStation(null);

    if (isCorrectConnection(route, nextConnection)) {
      setFeedback({
        type: 'success',
        message: tr('dom_metro_correct_connection', 'Correct connection.'),
      });
      animateSuccess();
    } else {
      setFeedback({
        type: 'error',
        message: tr(
          'dom_metro_wrong_connection',
          'Wrong parent/child connection.',
        ),
      });
      animateError();
    }
  };

  const removeConnection = (connection: MetroConnection) => {
    setConnections((prev) =>
      prev.filter((item) => !sameConnection(item, connection)),
    );
    setFeedback({
      type: null,
      message: tr(
        'dom_metro_connection_removed',
        'Connection removed. You can rebuild the route.',
      ),
    });
  };

  const checkRoute = async () => {
    if (completed) {
      setFeedback({
        type: 'success',
        message: tr(
          'dom_metro_route_completed_message',
          'The DOM route is correct!',
        ),
      });
      animateSuccess();

      const saved = await saveRouteCompleted();
      if (saved) setScreen('routes');
      return;
    }

    const missing = route.correctConnections.filter(
      (correct) =>
        !connections.some((current) => sameConnection(current, correct)),
    );

    const wrong = connections.filter(
      (connection) => !isCorrectConnection(route, connection),
    );

    if (wrong.length > 0) {
      setFeedback({
        type: 'error',
        message: tr(
          'dom_metro_wrong_lines',
          'There are incorrect lines. Remove the red connections and try again.',
        ),
      });
      animateError();
      return;
    }

    setFeedback({
      type: 'error',
      message:
        tr(
          'dom_metro_missing_connections',
          'Some connections are still missing.',
        ) + ` ${missing.length}`,
    });
    animateError();
  };

  const getResponder = (node: MetroNode) =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dx) > 2 || Math.abs(gestureState.dy) > 2,
      onPanResponderGrant: (evt) => {
        setScrollEnabled(false);
        const pos = positions[node.id] ?? { x: node.x, y: node.y };

        dragRef.current = {
          id: node.id,
          startX: evt.nativeEvent.pageX,
          startY: evt.nativeEvent.pageY,
          originX: pos.x,
          originY: pos.y,
          moved: false,
        };
      },
      onPanResponderMove: (evt) => {
        const drag = dragRef.current;
        if (drag.id !== node.id) return;

        const dx = evt.nativeEvent.pageX - drag.startX;
        const dy = evt.nativeEvent.pageY - drag.startY;

        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true;

        setPositions((prev) => ({
          ...prev,
          [node.id]: {
            x: clamp(
              drag.originX + dx,
              BOARD_PADDING,
              BOARD_WIDTH - STATION_WIDTH - BOARD_PADDING,
            ),
            y: clamp(
              drag.originY + dy,
              BOARD_PADDING,
              BOARD_HEIGHT - STATION_HEIGHT - BOARD_PADDING,
            ),
          },
        }));
      },
      onPanResponderRelease: () => {
        const drag = dragRef.current;
        setScrollEnabled(true);

        if (drag.id === node.id && !drag.moved) handleStationTap(node.id);

        dragRef.current = {
          id: null,
          startX: 0,
          startY: 0,
          originX: 0,
          originY: 0,
          moved: false,
        };
      },
      onPanResponderTerminate: () => {
        setScrollEnabled(true);
        dragRef.current = {
          id: null,
          startX: 0,
          startY: 0,
          originX: 0,
          originY: 0,
          moved: false,
        };
      },
    });

  if (screen === 'routes') {
    const completionPercent = Math.round(
      (completedRoutes.length / METRO_ROUTES.length) * 100,
    );

    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />

        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.85}
          >
            <IconBack color="#0F141E" />
          </TouchableOpacity>

          <View style={styles.topTitleWrap}>
            <Text style={styles.topTitle}>
              {tr('dom_metro_title', 'DOM Metro')}
            </Text>
            <Text style={styles.topSubtitle}>
              {tr('dom_metro_subtitle', 'Build HTML as an interactive DOM map')}
            </Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.routesList}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: UI_COLOR + '12',
                borderColor: UI_COLOR + '22',
              },
            ]}
          >
            <View
              style={[styles.heroIcon, { backgroundColor: UI_COLOR + '18' }]}
            >
              <IconGame color={UI_COLOR} />
            </View>

            <View style={styles.heroContent}>
              <Text style={[styles.heroTitle, { color: UI_COLOR }]}>
                {tr('dom_metro_game_title', 'DOM Metro Game')}
              </Text>
              <Text style={styles.heroText}>
                {tr(
                  'dom_metro_game_text',
                  'Connect parent and child tags to understand HTML structure visually.',
                )}
              </Text>
            </View>
          </View>

          <View style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>
                {tr('dom_metro_progress_title', 'Route progress')}
              </Text>
              <Text style={[styles.progressPercent, { color: UI_COLOR }]}>
                {completionPercent}%
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${completionPercent}%`, backgroundColor: UI_COLOR },
                ]}
              />
            </View>

            <Text style={styles.progressText}>
              {completedRoutes.length}/{METRO_ROUTES.length}{' '}
              {tr('dom_metro_routes_completed_short', 'routes completed')}
            </Text>
          </View>

          <Text style={styles.sectionLabel}>
            {tr('dom_metro_routes_label', 'METRO ROUTES')}
          </Text>

          {METRO_ROUTES.map((item, index) => {
            const isCompleted = completedRoutes.includes(item.id);
            const isLocked =
              index > 0 &&
              !completedRoutes.includes(METRO_ROUTES[index - 1].id);

            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.routeCard,
                  { borderColor: item.color + '25' },
                  isLocked && styles.routeCardLocked,
                ]}
                onPress={() => {
                  if (!isLocked) startRoute(item.id);
                }}
                activeOpacity={isLocked ? 1 : 0.85}
              >
                <View
                  style={[
                    styles.routeNumber,
                    { backgroundColor: isLocked ? '#E5E7EB' : item.color },
                  ]}
                >
                  <Text
                    style={[
                      styles.routeNumberText,
                      isLocked && { color: '#9CA3AF' },
                    ]}
                  >
                    {index + 1}
                  </Text>
                </View>

                <View style={styles.routeCardMain}>
                  <View style={styles.routeCardTop}>
                    <Text style={styles.routeTitle}>{routeSubtitle(item)}</Text>

                    {isCompleted ? (
                      <View style={styles.completedBadge}>
                        <IconCheck color="#388E3C" />
                        <Text style={styles.completedBadgeText}>
                          {tr('completed', 'Completed')}
                        </Text>
                      </View>
                    ) : isLocked ? (
                      <View style={styles.lockedBadge}>
                        <Text style={styles.lockedBadgeText}>
                          {tr('dom_metro_locked', 'Locked')}
                        </Text>
                      </View>
                    ) : (
                      <View
                        style={[
                          styles.openBadge,
                          { backgroundColor: item.color + '18' },
                        ]}
                      >
                        <Text
                          style={[styles.openBadgeText, { color: item.color }]}
                        >
                          {tr('dom_metro_available', 'Available')}
                        </Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.routeDescription}>
                    {routeDescription(item)}
                  </Text>

                  <View style={styles.stationPreviewRow}>
                    {item.nodes.slice(0, 7).map((node) => (
                      <View
                        key={node.id}
                        style={[
                          styles.miniStation,
                          { borderColor: LINE_COLORS[node.type] },
                        ]}
                      >
                        <Text style={styles.miniStationText}>
                          {node.tag.replace('<', '').replace('>', '')}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}

          <View style={styles.achievementCard}>
            <Text style={styles.achievementTitle}>
              {tr('dom_metro_achievements', 'Achievements')}
            </Text>

            <View style={styles.achievementGrid}>
              {ACHIEVEMENTS.map((achievement) => {
                const active = achievement.isActive(completedRoutes);
                return (
                  <View
                    key={achievement.key}
                    style={[
                      styles.achievementPill,
                      active
                        ? styles.achievementPillActive
                        : styles.achievementPillDisabled,
                    ]}
                  >
                    <Text
                      style={[
                        styles.achievementPillText,
                        active
                          ? styles.achievementPillTextActive
                          : styles.achievementPillTextDisabled,
                      ]}
                    >
                      {tr(achievement.key, achievement.fallback)}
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

  const wrongConnections = connections.filter(
    (connection) => !isCorrectConnection(route, connection),
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => setScreen('routes')}
          activeOpacity={0.85}
        >
          <IconBack color="#0F141E" />
        </TouchableOpacity>

        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle}>{route.title}</Text>
          <Text style={styles.topSubtitle}>{routeSubtitle(route)}</Text>
        </View>

        <View
          style={[
            styles.percentBadge,
            {
              borderColor: route.color + '55',
              backgroundColor: route.color + '12',
            },
          ]}
        >
          <Text style={[styles.percentText, { color: route.color }]}>
            {completion}%
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.gameContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={scrollEnabled}
      >
        <View style={styles.taskCard}>
          <Text style={[styles.taskLabel, { color: route.color }]}>
            {tr('dom_metro_task_label', 'TASK')}
          </Text>
          <Text style={styles.taskTitle}>{routeTask(route)}</Text>

          <View style={styles.taskMetaRow}>
            <Text style={styles.taskMeta}>
              {tr('dom_metro_stations', 'Stations')}: {route.nodes.length}
            </Text>
            <Text style={styles.taskMeta}>
              {tr('dom_metro_lines', 'Lines')}: {connections.length}/
              {route.correctConnections.length}
            </Text>
          </View>
        </View>

        <Animated.View
          style={[
            styles.boardCard,
            { transform: [{ translateX: shake }, { scale: pulse }] },
          ]}
        >
          <View style={styles.boardHeader}>
            <Text style={styles.boardTitle}>
              {tr('dom_metro_map_title', 'DOM Map')}
            </Text>

            <TouchableOpacity
              style={[
                styles.hintBtn,
                { backgroundColor: showHint ? route.color + '18' : '#F3F4F6' },
              ]}
              onPress={() => setShowHint((prev) => !prev)}
              activeOpacity={0.85}
            >
              <Text style={[styles.hintBtnText, { color: route.color }]}>
                {tr('dom_metro_hint', 'Hint')}
              </Text>
            </TouchableOpacity>
          </View>

          {showHint && (
            <View style={[styles.hintBox, { borderLeftColor: route.color }]}>
              <Text style={styles.hintText}>
                {tr(
                  'dom_metro_hint_text',
                  'Start with <body>. A DOM child can have only one parent.',
                )}
              </Text>
            </View>
          )}

          <View style={styles.metroBoard}>
            <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
              {connections.map((connection) => {
                const parent = getNode(route, connection.parent);
                const child = getNode(route, connection.child);

                if (!parent || !child) return null;

                const parentPos = positions[parent.id] ?? {
                  x: parent.x,
                  y: parent.y,
                };
                const childPos = positions[child.id] ?? {
                  x: child.x,
                  y: child.y,
                };
                const correct = isCorrectConnection(route, connection);
                const color = correct ? LINE_COLORS[child.type] : '#EF4444';

                return (
                  <Line
                    key={connectionKey(connection)}
                    x1={parentPos.x + 36}
                    y1={parentPos.y + 20}
                    x2={childPos.x + 36}
                    y2={childPos.y + 20}
                    stroke={color}
                    strokeWidth={correct ? 4 : 3}
                    strokeLinecap="round"
                    opacity={correct ? 0.95 : 0.85}
                  />
                );
              })}

              {route.nodes.map((node) => {
                const pos = positions[node.id] ?? { x: node.x, y: node.y };
                const activated = isNodeActivated(route, node.id, connections);
                const selected = selectedStation === node.id;
                const color = LINE_COLORS[node.type];

                return (
                  <Circle
                    key={`glow-${node.id}`}
                    cx={pos.x + 36}
                    cy={pos.y + 20}
                    r={selected ? 26 : activated ? 22 : 18}
                    fill={selected ? route.color : color}
                    opacity={selected ? 0.2 : activated ? 0.13 : 0.04}
                  />
                );
              })}
            </Svg>

            {route.nodes.map((node) => {
              const pos = positions[node.id] ?? { x: node.x, y: node.y };
              const selected = selectedStation === node.id;
              const color = LINE_COLORS[node.type];
              const responder = getResponder(node);

              return (
                <Animated.View
                  key={node.id}
                  {...responder.panHandlers}
                  style={[
                    styles.station,
                    {
                      left: pos.x,
                      top: pos.y,
                      borderColor: selected ? route.color : color,
                      backgroundColor: selected ? route.color : '#FFFFFF',
                      shadowColor: selected ? route.color : '#000',
                    },
                    selected && styles.stationSelected,
                  ]}
                >
                  <View
                    style={[
                      styles.stationDot,
                      {
                        backgroundColor: selected ? '#FFFFFF' : color,
                        borderColor: selected ? '#FFFFFF' : color,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.stationText,
                      { color: selected ? '#FFFFFF' : color },
                    ]}
                  >
                    {node.tag}
                  </Text>
                </Animated.View>
              );
            })}
          </View>

          <Text style={styles.selectionHint}>
            {selectedStation
              ? `${tr('dom_metro_selected', 'Selected')} ${getNode(route, selectedStation)?.tag}. ${tr('dom_metro_tap_child', 'Tap a child station.')}`
              : tr(
                  'dom_metro_tap_parent_child',
                  'Tap a parent station, then a child station.',
                )}
          </Text>
        </Animated.View>

        {feedback.message ? (
          <View
            style={[
              styles.feedbackCard,
              feedback.type === 'success' && styles.feedbackSuccess,
              feedback.type === 'error' && styles.feedbackError,
            ]}
          >
            <Text
              style={[
                styles.feedbackText,
                feedback.type === 'success' && styles.feedbackSuccessText,
                feedback.type === 'error' && styles.feedbackErrorText,
              ]}
            >
              {feedback.message}
            </Text>
          </View>
        ) : null}

        <View style={styles.connectionsCard}>
          <View style={styles.connectionsHeader}>
            <Text style={styles.connectionsTitle}>
              {tr('dom_metro_connections_title', 'DOM connections')}
            </Text>

            <TouchableOpacity
              onPress={() => {
                setConnections([]);
                setSelectedStation(null);
                setFeedback({
                  type: null,
                  message: tr('dom_metro_cleared', 'Map cleared. Start again.'),
                });
              }}
              activeOpacity={0.85}
            >
              <Text style={[styles.clearText, { color: route.color }]}>
                {tr('dom_metro_clear', 'Clear')}
              </Text>
            </TouchableOpacity>
          </View>

          {connections.length === 0 ? (
            <Text style={styles.emptyConnections}>
              {tr(
                'dom_metro_empty_connections',
                'No lines yet. Create the first connection.',
              )}
            </Text>
          ) : (
            connections.map((connection) => {
              const parent = getNode(route, connection.parent);
              const child = getNode(route, connection.child);
              const correct = isCorrectConnection(route, connection);

              return (
                <View
                  key={connectionKey(connection)}
                  style={[
                    styles.connectionRow,
                    correct ? styles.connectionRowOk : styles.connectionRowBad,
                  ]}
                >
                  <Text
                    style={[
                      styles.connectionText,
                      correct
                        ? styles.connectionTextOk
                        : styles.connectionTextBad,
                    ]}
                  >
                    {parent?.tag} → {child?.tag}
                  </Text>

                  <TouchableOpacity
                    onPress={() => removeConnection(connection)}
                    activeOpacity={0.85}
                  >
                    <IconTrash color={correct ? '#388E3C' : '#EF4444'} />
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>

        <View style={styles.previewCard}>
          <Text style={styles.previewTitle}>
            {tr('dom_metro_live_preview', 'Live Preview')}
          </Text>
          <Text style={styles.previewSub}>
            {tr(
              'dom_metro_live_preview_sub',
              'The page appears after correct DOM connections.',
            )}
          </Text>

          <View style={styles.browserMock}>
            <View style={styles.browserTop}>
              <View style={styles.browserDot} />
              <View style={styles.browserDot} />
              <View style={styles.browserDot} />
            </View>

            <View style={styles.previewPage}>
              {connections.some(
                (c) => c.parent === 'body' && c.child === 'header',
              ) && (
                <View
                  style={[
                    styles.previewHeader,
                    { borderColor: LINE_COLORS.header },
                  ]}
                >
                  <Text style={styles.previewHeaderText}>
                    {tr('dom_metro_preview_header', 'Header')}
                  </Text>

                  {connections.some(
                    (c) => c.parent === 'header' && c.child === 'nav',
                  ) && (
                    <View style={styles.previewNav}>
                      <Text style={styles.previewNavText}>
                        {tr('dom_metro_preview_nav', 'nav')}
                      </Text>

                      {connections.some(
                        (c) => c.parent === 'nav' && c.child === 'ul',
                      ) && (
                        <View style={styles.previewMenu}>
                          <Text style={styles.previewMenuItem}>
                            {tr('dom_metro_preview_home', 'Home')}
                          </Text>
                          {connections.some(
                            (c) => c.parent === 'ul' && c.child === 'li',
                          ) && (
                            <Text style={styles.previewMenuItem}>
                              {tr('dom_metro_preview_about', 'About')}
                            </Text>
                          )}
                        </View>
                      )}
                    </View>
                  )}
                </View>
              )}

              {connections.some(
                (c) => c.parent === 'body' && c.child === 'main',
              ) && (
                <View
                  style={[
                    styles.previewMain,
                    { borderColor: LINE_COLORS.main },
                  ]}
                >
                  <Text style={styles.previewMainText}>
                    {tr('dom_metro_preview_main', 'Main content')}
                  </Text>

                  {connections.some(
                    (c) => c.parent === 'main' && c.child === 'section',
                  ) && (
                    <View style={styles.previewSection}>
                      <Text style={styles.previewSectionText}>
                        {tr('dom_metro_preview_section', 'Section')}
                      </Text>

                      {connections.some(
                        (c) => c.parent === 'section' && c.child === 'article',
                      ) && (
                        <View style={styles.previewArticle}>
                          {connections.some(
                            (c) => c.parent === 'article' && c.child === 'h1',
                          ) && (
                            <Text style={styles.previewH1}>
                              {tr('dom_metro_preview_title', 'DOM Metro Title')}
                            </Text>
                          )}
                          {connections.some(
                            (c) => c.parent === 'article' && c.child === 'p',
                          ) && (
                            <Text style={styles.previewParagraph}>
                              {tr(
                                'dom_metro_preview_paragraph',
                                'When the structure is correct, the page is easy to understand.',
                              )}
                            </Text>
                          )}
                        </View>
                      )}

                      {connections.some(
                        (c) => c.parent === 'section' && c.child === 'img',
                      ) && (
                        <View style={styles.previewImage}>
                          <Text style={styles.previewImageText}>IMG</Text>
                        </View>
                      )}

                      {connections.some(
                        (c) => c.parent === 'section' && c.child === 'button',
                      ) && (
                        <View style={styles.previewButton}>
                          <Text style={styles.previewButtonText}>
                            {tr('dom_metro_preview_button', 'Button')}
                          </Text>
                        </View>
                      )}

                      {connections.some(
                        (c) => c.parent === 'section' && c.child === 'a',
                      ) && (
                        <Text style={styles.previewLink}>
                          {tr('dom_metro_preview_link', 'Animated link')}
                        </Text>
                      )}
                    </View>
                  )}
                </View>
              )}

              {connections.some(
                (c) => c.parent === 'body' && c.child === 'footer',
              ) && (
                <View
                  style={[
                    styles.previewFooter,
                    { borderColor: LINE_COLORS.footer },
                  ]}
                >
                  <Text style={styles.previewFooterText}>
                    {tr('dom_metro_preview_footer', 'Footer')}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.secondaryBtn, { borderColor: route.color }]}
            onPress={() => resetRoute(route)}
            activeOpacity={0.85}
          >
            <Text style={[styles.secondaryBtnText, { color: route.color }]}>
              {tr('dom_metro_restart', 'Restart')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: route.color }]}
            onPress={checkRoute}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>
              {completed
                ? tr('dom_metro_finish_route', 'Finish route')
                : tr('dom_metro_check', 'Check')}
            </Text>
          </TouchableOpacity>
        </View>

        {wrongConnections.length > 0 && (
          <Text style={styles.errorHint}>
            {tr(
              'dom_metro_red_lines_hint',
              'Red lines are incorrect parent/child connections.',
            )}
          </Text>
        )}

        <View style={{ height: 22 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: UI_BG_LIGHT },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingTop: 42,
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

  topTitleWrap: { flex: 1 },

  topTitle: { fontSize: 17, fontWeight: '800', color: '#0F141E' },

  topSubtitle: { fontSize: 11, color: '#6B7280', marginTop: 2 },

  scroll: { flex: 1 },

  routesList: { padding: 16, paddingBottom: 28 },

  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
  },

  heroIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  heroContent: { flex: 1 },

  heroTitle: { fontSize: 20, fontWeight: '800', marginBottom: 4 },

  heroText: { fontSize: 12, lineHeight: 18, color: '#6B7280' },

  progressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EDEDFF',
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },

  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },

  progressTitle: { color: '#0F141E', fontSize: 13, fontWeight: '700' },

  progressPercent: { fontSize: 13, fontWeight: '800' },

  progressTrack: {
    height: 6,
    borderRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.08)',
    overflow: 'hidden',
    marginBottom: 8,
  },

  progressFill: { height: 6, borderRadius: 4 },

  progressText: { fontSize: 11, color: '#6B7280' },

  sectionLabel: {
    color: '#6B7280',
    fontSize: 11,
    letterSpacing: 1,
    fontWeight: '800',
    marginBottom: 10,
  },

  routeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 10,
    padding: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },

  routeCardLocked: { opacity: 0.58 },

  routeNumber: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  routeNumberText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },

  routeCardMain: { flex: 1 },

  routeCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },

  routeTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#0F141E',
    marginRight: 8,
  },

  routeDescription: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 18,
    marginBottom: 10,
  },

  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E8F5E9',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },

  completedBadgeText: { color: '#388E3C', fontSize: 10, fontWeight: '700' },

  lockedBadge: {
    backgroundColor: '#F3F4F6',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },

  lockedBadgeText: { color: '#9CA3AF', fontSize: 10, fontWeight: '700' },

  openBadge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },

  openBadgeText: { fontSize: 10, fontWeight: '700' },

  stationPreviewRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },

  miniStation: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#FAFAFF',
  },

  miniStationText: { color: '#374151', fontSize: 10, fontWeight: '700' },

  achievementCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EDEDFF',
    marginTop: 4,
  },

  achievementTitle: {
    color: '#0F141E',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
  },

  achievementGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },

  achievementPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
  },

  achievementPillActive: { backgroundColor: '#E8F5E9', borderColor: '#A5D6A7' },

  achievementPillDisabled: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
  },

  achievementPillText: { fontSize: 11, fontWeight: '700' },

  achievementPillTextActive: { color: '#388E3C' },

  achievementPillTextDisabled: { color: '#9CA3AF' },

  percentBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },

  percentText: { fontSize: 12, fontWeight: '800' },

  gameContent: { padding: 16, paddingBottom: 26 },

  taskCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EDEDFF',
    marginBottom: 10,
  },

  taskLabel: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 6,
  },

  taskTitle: {
    color: '#0F141E',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 21,
  },

  taskMetaRow: { flexDirection: 'row', gap: 14, marginTop: 10 },

  taskMeta: { color: '#6B7280', fontSize: 12, fontWeight: '600' },

  boardCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EDEDFF',
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },

  boardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },

  boardTitle: { color: '#0F141E', fontSize: 15, fontWeight: '800' },

  hintBtn: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },

  hintBtnText: { fontSize: 12, fontWeight: '800' },

  hintBox: {
    backgroundColor: '#FAFAFF',
    borderLeftWidth: 3,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },

  hintText: { color: '#374151', fontSize: 12, lineHeight: 18 },

  metroBoard: {
    height: BOARD_HEIGHT,
    width: BOARD_WIDTH,
    alignSelf: 'center',
    backgroundColor: '#F8F8FF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  station: {
    position: 'absolute',
    width: STATION_WIDTH,
    height: STATION_HEIGHT,
    borderRadius: 999,
    borderWidth: 1.7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },

  stationSelected: { borderWidth: 2, transform: [{ scale: 1.03 }] },

  stationDot: { width: 9, height: 9, borderRadius: 5, borderWidth: 1.5 },

  stationText: { fontSize: 11, fontWeight: '900' },

  selectionHint: {
    textAlign: 'center',
    color: '#6B7280',
    fontSize: 12,
    marginTop: 9,
  },

  feedbackCard: {
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
  },

  feedbackSuccess: { backgroundColor: '#F0FFF4', borderColor: '#C6F6D5' },

  feedbackError: { backgroundColor: '#FFF5F5', borderColor: '#FED7D7' },

  feedbackText: {
    color: '#374151',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
  },

  feedbackSuccessText: { color: '#388E3C' },

  feedbackErrorText: { color: '#EF4444' },

  connectionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EDEDFF',
    marginBottom: 10,
  },

  connectionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },

  connectionsTitle: { color: '#0F141E', fontSize: 15, fontWeight: '800' },

  clearText: { fontSize: 12, fontWeight: '800' },

  emptyConnections: { color: '#9CA3AF', fontSize: 12, lineHeight: 18 },

  connectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 7,
    borderWidth: 1,
  },

  connectionRowOk: { backgroundColor: '#F0FFF4', borderColor: '#C6F6D5' },

  connectionRowBad: { backgroundColor: '#FFF5F5', borderColor: '#FED7D7' },

  connectionText: { fontSize: 12, fontWeight: '800' },

  connectionTextOk: { color: '#388E3C' },

  connectionTextBad: { color: '#EF4444' },

  previewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EDEDFF',
    marginBottom: 10,
  },

  previewTitle: { color: '#0F141E', fontSize: 15, fontWeight: '800' },

  previewSub: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 3,
    marginBottom: 12,
  },

  browserMock: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  browserTop: {
    height: 28,
    backgroundColor: '#F3F4F6',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 6,
  },

  browserDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#D1D5DB',
  },

  previewPage: { padding: 12, gap: 10, minHeight: 190 },

  previewHeader: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    backgroundColor: '#F0F9FF',
  },

  previewHeaderText: {
    color: '#0284C7',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 6,
  },

  previewNav: { backgroundColor: '#FEFCE8', borderRadius: 10, padding: 8 },

  previewNavText: {
    color: '#CA8A04',
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 6,
  },

  previewMenu: { flexDirection: 'row', gap: 8 },

  previewMenuItem: {
    backgroundColor: '#FEF9C3',
    color: '#A16207',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    fontSize: 10,
    fontWeight: '800',
  },

  previewMain: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    backgroundColor: '#F0FDF4',
  },

  previewMainText: {
    color: '#16A34A',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 6,
  },

  previewSection: {
    backgroundColor: '#DCFCE7',
    borderRadius: 10,
    padding: 9,
    gap: 8,
  },

  previewSectionText: { color: '#15803D', fontSize: 11, fontWeight: '800' },

  previewArticle: { backgroundColor: '#FFFFFF', borderRadius: 10, padding: 9 },

  previewH1: {
    color: '#0F141E',
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 4,
  },

  previewParagraph: { color: '#6B7280', fontSize: 11, lineHeight: 16 },

  previewImage: {
    height: 56,
    borderRadius: 10,
    backgroundColor: '#FDF2F8',
    borderWidth: 1,
    borderColor: '#FBCFE8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  previewImageText: { color: '#DB2777', fontSize: 12, fontWeight: '900' },

  previewButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#F472B6',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },

  previewButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },

  previewLink: {
    color: '#DB2777',
    fontSize: 12,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },

  previewFooter: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    backgroundColor: '#F5F3FF',
  },

  previewFooterText: { color: '#7C3AED', fontSize: 12, fontWeight: '800' },

  actionsRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },

  secondaryBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },

  secondaryBtnText: { fontSize: 14, fontWeight: '800' },

  primaryBtn: {
    flex: 1.4,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },

  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },

  errorHint: {
    color: '#EF4444',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
});
