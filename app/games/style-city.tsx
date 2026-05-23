import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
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

const STYLE_CITY_PROGRESS_KEY = 'style_city_completed_levels';

const UI_COLOR = '#7c6ef5';
const UI_BG_LIGHT = '#F5F5FF';

// ─── TYPES ────────────────────────────────────────────────────────────────────
type DistrictId = 'color' | 'spacing' | 'shape' | 'flexbox';

interface StyleOption {
  label: string;
  cssKey: string;
  cssValue: string;
}

interface Level {
  id: string;
  districtId: DistrictId;
  targetStyles: Record<string, string>;
  options: StyleOption[];
}

interface District {
  id: DistrictId;
  color: string;
  levels: Level[];
}

// ─── DISTRICTS & LEVELS ───────────────────────────────────────────────────────
const districts: District[] = [
  {
    id: 'color',
    color: '#6366f1',
    levels: [
      {
        id: 'color_1',
        districtId: 'color',
        targetStyles: { backgroundColor: '#4f46e5', color: '#ffffff' },
        options: [
          {
            label: 'background-color: #4f46e5',
            cssKey: 'backgroundColor',
            cssValue: '#4f46e5',
          },
          { label: 'color: white', cssKey: 'color', cssValue: '#ffffff' },
          {
            label: 'background-color: #ef4444',
            cssKey: 'backgroundColor',
            cssValue: '#ef4444',
          },
          { label: 'color: #94a3b8', cssKey: 'color', cssValue: '#94a3b8' },
        ],
      },
      {
        id: 'color_2',
        districtId: 'color',
        targetStyles: { backgroundColor: '#22d3ee', opacity: '0.7' },
        options: [
          {
            label: 'background-color: #22d3ee',
            cssKey: 'backgroundColor',
            cssValue: '#22d3ee',
          },
          { label: 'opacity: 0.7', cssKey: 'opacity', cssValue: '0.7' },
          { label: 'opacity: 1', cssKey: 'opacity', cssValue: '1' },
          {
            label: 'background-color: #f59e0b',
            cssKey: 'backgroundColor',
            cssValue: '#f59e0b',
          },
        ],
      },
      {
        id: 'color_3',
        districtId: 'color',
        targetStyles: { backgroundColor: '#22c55e', color: '#0f172a' },
        options: [
          {
            label: 'background-color: #22c55e',
            cssKey: 'backgroundColor',
            cssValue: '#22c55e',
          },
          { label: 'color: #0f172a', cssKey: 'color', cssValue: '#0f172a' },
          { label: 'color: white', cssKey: 'color', cssValue: '#ffffff' },
          {
            label: 'background-color: #f59e0b',
            cssKey: 'backgroundColor',
            cssValue: '#f59e0b',
          },
        ],
      },
    ],
  },
  {
    id: 'spacing',
    color: '#0ea5e9',
    levels: [
      {
        id: 'spacing_1',
        districtId: 'spacing',
        targetStyles: { paddingVertical: '16', paddingHorizontal: '24' },
        options: [
          {
            label: 'padding-top/bottom: 16px',
            cssKey: 'paddingVertical',
            cssValue: '16',
          },
          {
            label: 'padding-left/right: 24px',
            cssKey: 'paddingHorizontal',
            cssValue: '24',
          },
          { label: 'padding: 4px', cssKey: 'paddingVertical', cssValue: '4' },
          { label: 'margin: 8px', cssKey: 'marginVertical', cssValue: '8' },
        ],
      },
      {
        id: 'spacing_2',
        districtId: 'spacing',
        targetStyles: { marginBottom: '16', marginHorizontal: '12' },
        options: [
          {
            label: 'margin-bottom: 16px',
            cssKey: 'marginBottom',
            cssValue: '16',
          },
          {
            label: 'margin-left/right: 12px',
            cssKey: 'marginHorizontal',
            cssValue: '12',
          },
          { label: 'padding: 16px', cssKey: 'paddingVertical', cssValue: '16' },
          {
            label: 'margin-bottom: 2px',
            cssKey: 'marginBottom',
            cssValue: '2',
          },
        ],
      },
      {
        id: 'spacing_3',
        districtId: 'spacing',
        targetStyles: { gap: '12' },
        options: [
          { label: 'gap: 12px', cssKey: 'gap', cssValue: '12' },
          { label: 'gap: 0', cssKey: 'gap', cssValue: '0' },
          { label: 'padding: 12px', cssKey: 'paddingVertical', cssValue: '12' },
          { label: 'margin: 12px', cssKey: 'marginVertical', cssValue: '12' },
        ],
      },
    ],
  },
  {
    id: 'shape',
    color: '#f59e0b',
    levels: [
      {
        id: 'shape_1',
        districtId: 'shape',
        targetStyles: { borderRadius: '16' },
        options: [
          {
            label: 'border-radius: 16px',
            cssKey: 'borderRadius',
            cssValue: '16',
          },
          { label: 'border-radius: 0', cssKey: 'borderRadius', cssValue: '0' },
          {
            label: 'border-radius: 4px',
            cssKey: 'borderRadius',
            cssValue: '4',
          },
          { label: 'border-width: 2px', cssKey: 'borderWidth', cssValue: '2' },
        ],
      },
      {
        id: 'shape_2',
        districtId: 'shape',
        targetStyles: { borderWidth: '2', borderColor: '#6366f1' },
        options: [
          { label: 'border-width: 2px', cssKey: 'borderWidth', cssValue: '2' },
          {
            label: 'border-color: #6366f1',
            cssKey: 'borderColor',
            cssValue: '#6366f1',
          },
          { label: 'border-width: 0', cssKey: 'borderWidth', cssValue: '0' },
          {
            label: 'border-color: transparent',
            cssKey: 'borderColor',
            cssValue: 'transparent',
          },
        ],
      },
      {
        id: 'shape_3',
        districtId: 'shape',
        targetStyles: { width: '280', height: '80' },
        options: [
          { label: 'width: 280px', cssKey: 'width', cssValue: '280' },
          { label: 'height: 80px', cssKey: 'height', cssValue: '80' },
          { label: 'width: 100px', cssKey: 'width', cssValue: '100' },
          { label: 'height: 200px', cssKey: 'height', cssValue: '200' },
        ],
      },
    ],
  },
  {
    id: 'flexbox',
    color: '#22c55e',
    levels: [
      {
        id: 'flex_1',
        districtId: 'flexbox',
        targetStyles: { display: 'flex', flexDirection: 'row' },
        options: [
          { label: 'display: flex', cssKey: 'display', cssValue: 'flex' },
          {
            label: 'flex-direction: row',
            cssKey: 'flexDirection',
            cssValue: 'row',
          },
          { label: 'display: block', cssKey: 'display', cssValue: 'block' },
          {
            label: 'flex-direction: column',
            cssKey: 'flexDirection',
            cssValue: 'column',
          },
        ],
      },
      {
        id: 'flex_2',
        districtId: 'flexbox',
        targetStyles: { justifyContent: 'center', alignItems: 'center' },
        options: [
          {
            label: 'justify-content: center',
            cssKey: 'justifyContent',
            cssValue: 'center',
          },
          {
            label: 'align-items: center',
            cssKey: 'alignItems',
            cssValue: 'center',
          },
          {
            label: 'justify-content: flex-start',
            cssKey: 'justifyContent',
            cssValue: 'flex-start',
          },
          {
            label: 'align-items: flex-end',
            cssKey: 'alignItems',
            cssValue: 'flex-end',
          },
        ],
      },
      {
        id: 'flex_3',
        districtId: 'flexbox',
        targetStyles: { justifyContent: 'space-between', alignItems: 'center' },
        options: [
          {
            label: 'justify-content: space-between',
            cssKey: 'justifyContent',
            cssValue: 'space-between',
          },
          {
            label: 'align-items: center',
            cssKey: 'alignItems',
            cssValue: 'center',
          },
          {
            label: 'justify-content: center',
            cssKey: 'justifyContent',
            cssValue: 'center',
          },
          {
            label: 'align-items: flex-start',
            cssKey: 'alignItems',
            cssValue: 'flex-start',
          },
        ],
      },
    ],
  },
];

// ─── I18N ─────────────────────────────────────────────────────────────────────
const SC_FALLBACKS = {
  en: {
    style_city_title: 'Style the City',
    style_city_subtitle: 'Bring the city to life with CSS',
    style_city_game_title: 'Style the City',
    style_city_game_text:
      'Select CSS properties to style city elements and see live results.',
    style_city_progress_title: 'Overall Progress',
    style_city_levels_completed: 'levels completed',
    style_city_districts_label: 'DISTRICTS',
    style_city_locked: 'Locked',
    style_city_available: 'Available',
    style_city_completed: 'Completed',
    style_city_task_label: 'TASK',
    style_city_preview_label: 'City Preview',
    style_city_css_cards_label: 'CSS Properties',
    style_city_live_css: 'Live CSS',
    style_city_hint_btn: 'Hint',
    style_city_reset_btn: 'Reset',
    style_city_check_btn: 'Check',
    style_city_next_level_btn: 'Next Level',
    style_city_next_district_btn: 'Open next district',
    style_city_finish_btn: 'Finish game',
    style_city_map_title: 'City Map',
    style_city_map_close: 'Close',
    style_city_map_stats: 'Completed',
    style_city_select_placeholder: '/* select a style */',
    style_city_error_msg: 'Incorrect styles. Try again!',
    style_city_success_title: 'Excellent!',
    style_city_success_sub: 'Level complete! The city looks better.',
    style_city_before: 'Before',
    style_city_after: 'After',
    // district names
    style_city_color_name: 'Color District',
    style_city_spacing_name: 'Spacing District',
    style_city_shape_name: 'Shape District',
    style_city_flexbox_name: 'Flexbox District',
    // district descriptions
    style_city_color_desc:
      'Learn color properties: background-color, color, opacity.',
    style_city_spacing_desc: 'Learn spacing: padding, margin, gap.',
    style_city_shape_desc:
      'Learn shapes: border-radius, border, width, height.',
    style_city_flexbox_desc:
      'Learn flexbox: display, justify-content, align-items.',
    // level titles
    style_city_color_1_title: 'Level 1',
    style_city_color_2_title: 'Level 2',
    style_city_color_3_title: 'Level 3',
    style_city_spacing_1_title: 'Level 1',
    style_city_spacing_2_title: 'Level 2',
    style_city_spacing_3_title: 'Level 3',
    style_city_shape_1_title: 'Level 1',
    style_city_shape_2_title: 'Level 2',
    style_city_shape_3_title: 'Level 3',
    style_city_flex_1_title: 'Level 1',
    style_city_flex_2_title: 'Level 2',
    style_city_flex_3_title: 'Level 3',
    // tasks
    style_city_color_1_task:
      'Make the building bright — set a purple background and white text.',
    style_city_color_2_task:
      'Make the building semi-transparent like frosted glass. Set a cyan background and opacity 0.7.',
    style_city_color_3_task:
      'Style the button: green background with dark text for contrast.',
    style_city_spacing_1_task:
      'The button looks cramped. Add padding-top/bottom: 16px and padding-left/right: 24px so it breathes.',
    style_city_spacing_2_task:
      'The buildings are stuck together. Add margin-bottom: 16px and margin-left/right: 12px.',
    style_city_spacing_3_task:
      'Street elements have no spacing. Add gap: 12px between them.',
    style_city_shape_1_task:
      'The button has sharp corners — it looks outdated. Add border-radius: 16px to modernise it.',
    style_city_shape_2_task:
      'Add a visible border to the building: border-width: 2px and border-color: #6366f1.',
    style_city_shape_3_task:
      'Make the card wide and not too tall: width 280px and height 80px.',
    style_city_flex_1_task:
      'Elements are scattered. Apply display: flex and flex-direction: row to align them.',
    style_city_flex_2_task:
      'Elements are in a row but pushed to the edge. Center them with justify-content and align-items.',
    style_city_flex_3_task:
      'Distribute elements evenly across the full width with justify-content: space-between and align-items: center.',
    // hints
    style_city_color_1_hint:
      'background-color sets the background. color sets the text color.',
    style_city_color_2_hint:
      'opacity ranges from 0 (invisible) to 1 (fully opaque). 0.7 gives a frosted-glass look.',
    style_city_color_3_hint:
      'Dark text on a light background provides better contrast and readability.',
    style_city_spacing_1_hint:
      'padding is the space inside the element, between its content and its border.',
    style_city_spacing_2_hint:
      'margin is the space outside the element, between it and its neighbours.',
    style_city_spacing_3_hint:
      'gap sets the spacing between children of a flex or grid container.',
    style_city_shape_1_hint:
      'border-radius rounds the corners of an element. 16px gives a modern look.',
    style_city_shape_2_hint:
      'border-width sets the thickness of the border. border-color sets its colour.',
    style_city_shape_3_hint:
      'width sets the horizontal size. height sets the vertical size.',
    style_city_flex_1_hint:
      'display: flex turns a container into a flex container. Children line up in a row by default.',
    style_city_flex_2_hint:
      'justify-content: center centres items along the main axis (horizontal in row direction).',
    style_city_flex_3_hint:
      'justify-content: space-between places equal space between items, pushing them to the edges.',
  },
  uk: {
    style_city_title: 'Style the City',
    style_city_subtitle: 'Оживи місто за допомогою CSS',
    style_city_game_title: 'Style the City',
    style_city_game_text:
      'Вибирай CSS-властивості, щоб стилізувати елементи міста та бачити результат у реальному часі.',
    style_city_progress_title: 'Загальний прогрес',
    style_city_levels_completed: 'рівнів пройдено',
    style_city_districts_label: 'РАЙОНИ',
    style_city_locked: 'Закрито',
    style_city_available: 'Доступно',
    style_city_completed: 'Пройдено',
    style_city_task_label: 'ЗАВДАННЯ',
    style_city_preview_label: 'Перегляд міста',
    style_city_css_cards_label: 'CSS-властивості',
    style_city_live_css: 'Живий CSS',
    style_city_hint_btn: 'Підказка',
    style_city_reset_btn: 'Скинути',
    style_city_check_btn: 'Перевірити',
    style_city_next_level_btn: 'Наступний рівень',
    style_city_next_district_btn: 'Відкрити наступний район',
    style_city_finish_btn: 'Завершити гру',
    style_city_map_title: 'Карта міста',
    style_city_map_close: 'Закрити',
    style_city_map_stats: 'Пройдено',
    style_city_select_placeholder: '/* вибери стиль */',
    style_city_error_msg: 'Неправильні стилі. Спробуй ще раз!',
    style_city_success_title: 'Відмінно!',
    style_city_success_sub: 'Рівень пройдено! Місто стає красивішим.',
    style_city_before: 'До',
    style_city_after: 'Після',
    style_city_color_name: 'Color District',
    style_city_spacing_name: 'Spacing District',
    style_city_shape_name: 'Shape District',
    style_city_flexbox_name: 'Flexbox District',
    style_city_color_desc:
      'Кольорові властивості: background-color, color, opacity.',
    style_city_spacing_desc: 'Відступи: padding, margin, gap.',
    style_city_shape_desc: 'Форма: border-radius, border, width, height.',
    style_city_flexbox_desc: 'Flexbox: display, justify-content, align-items.',
    style_city_color_1_title: 'Рівень 1',
    style_city_color_2_title: 'Рівень 2',
    style_city_color_3_title: 'Рівень 3',
    style_city_spacing_1_title: 'Рівень 1',
    style_city_spacing_2_title: 'Рівень 2',
    style_city_spacing_3_title: 'Рівень 3',
    style_city_shape_1_title: 'Рівень 1',
    style_city_shape_2_title: 'Рівень 2',
    style_city_shape_3_title: 'Рівень 3',
    style_city_flex_1_title: 'Рівень 1',
    style_city_flex_2_title: 'Рівень 2',
    style_city_flex_3_title: 'Рівень 3',
    style_city_color_1_task:
      'Зроби будинок яскравим — встанови фіолетовий фон і білий текст.',
    style_city_color_2_task:
      'Зроби будинок напівпрозорим як матове скло. Встанови блакитний фон і opacity: 0.7.',
    style_city_color_3_task:
      'Стилізуй кнопку: зелений фон і темний текст для хорошого контрасту.',
    style_city_spacing_1_task:
      'Кнопка виглядає затиснутою. Додай padding зверху/знизу: 16px і зліва/справа: 24px, щоб вона "дихала".',
    style_city_spacing_2_task:
      'Будинки "злипаються". Додай margin-bottom: 16px і margin зліва/справа: 12px.',
    style_city_spacing_3_task:
      'Між елементами вулиці немає відстані. Додай gap: 12px між ними.',
    style_city_shape_1_task:
      'Кнопка має гострі кути — виглядає застаріло. Додай border-radius: 16px, щоб зробити її сучасною.',
    style_city_shape_2_task:
      'Додай помітну рамку будинку: border-width: 2px і border-color: #6366f1.',
    style_city_shape_3_task:
      'Зроби картку широкою і не дуже високою: width 280px і height 80px.',
    style_city_flex_1_task:
      'Елементи розкидані хаотично. Застосуй display: flex і flex-direction: row, щоб вишикувати їх.',
    style_city_flex_2_task:
      'Елементи у рядку, але притиснуті до краю. Відцентруй їх за допомогою justify-content і align-items.',
    style_city_flex_3_task:
      'Розмісти елементи рівномірно по всій ширині: justify-content: space-between і align-items: center.',
    style_city_color_1_hint:
      'background-color задає колір фону. color задає колір тексту.',
    style_city_color_2_hint:
      'opacity від 0 (невидимий) до 1 (непрозорий). Значення 0.7 дає ефект матового скла.',
    style_city_color_3_hint:
      'Темний текст на світлому фоні забезпечує кращий контраст і читабельність.',
    style_city_spacing_1_hint:
      'padding — відступ всередині елемента між вмістом і його межею.',
    style_city_spacing_2_hint:
      'margin — відступ зовні елемента, між ним та сусідніми елементами.',
    style_city_spacing_3_hint:
      'gap задає відступ між дочірніми елементами flex або grid контейнера.',
    style_city_shape_1_hint:
      'border-radius округлює кути елемента. Значення 16px дає сучасний вигляд.',
    style_city_shape_2_hint:
      'border-width задає товщину рамки. border-color задає її колір.',
    style_city_shape_3_hint:
      'width задає горизонтальний розмір. height задає вертикальний розмір.',
    style_city_flex_1_hint:
      'display: flex перетворює контейнер на flex-контейнер. Діти вишиковуються у рядок за замовчуванням.',
    style_city_flex_2_hint:
      'justify-content: center центрує елементи по головній осі (горизонталь у рядку).',
    style_city_flex_3_hint:
      'justify-content: space-between розміщує однаковий простір між елементами, притискаючи їх до країв.',
  },
} as const;

type ScLang = keyof typeof SC_FALLBACKS;

function getScLang(language?: string): ScLang {
  return String(language || '')
    .toLowerCase()
    .startsWith('uk')
    ? 'uk'
    : 'en';
}

// ─── SVG ICONS ────────────────────────────────────────────────────────────────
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
    <Svg width={16} height={16} viewBox="0 0 24 24">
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

function IconLock({ color }: { color: string }) {
  return (
    <Svg width={13} height={13} viewBox="0 0 24 24">
      <Rect
        x="3"
        y="11"
        width="18"
        height="11"
        rx="2"
        stroke={color}
        strokeWidth={2}
        fill="none"
      />
      <Path
        d="M7 11V7a5 5 0 0110 0v4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

function IconMap({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        d="M9 20l-5-2V4l5 2m0 14l6-2m-6 2V6m6 12l5 2V6l-5-2m0 14V4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

function IconArrowRight({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        d="M5 12h14M14 6l6 6-6 6"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

function IconCity({ color }: { color: string }) {
  return (
    <Svg width={26} height={26} viewBox="0 0 32 32">
      <Rect
        x="2"
        y="14"
        width="9"
        height="15"
        rx="1"
        stroke={color}
        strokeWidth={1.8}
        fill="none"
      />
      <Rect
        x="11"
        y="8"
        width="10"
        height="21"
        rx="1"
        stroke={color}
        strokeWidth={1.8}
        fill="none"
      />
      <Rect
        x="21"
        y="12"
        width="9"
        height="17"
        rx="1"
        stroke={color}
        strokeWidth={1.8}
        fill="none"
      />
      <Path
        d="M4 18h3M4 22h3M13 12h4M13 16h4M13 20h4M23 16h3M23 20h3"
        stroke={color}
        strokeWidth={1.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function IconPaint({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path
        d="M2 20h4M4 20v-4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M4 16c0-3 2-5 5-7l7-4 4 4-4 7c-2 3-4 5-7 5"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
        fill="none"
      />
      <Circle cx="17" cy="7" r="1" fill={color} />
    </Svg>
  );
}

function IconSpacing({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Rect
        x="6"
        y="6"
        width="12"
        height="12"
        rx="2"
        stroke={color}
        strokeWidth={2}
        fill="none"
      />
      <Path
        d="M2 9v6M22 9v6M9 2h6M9 22h6"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function IconShape({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="6"
        stroke={color}
        strokeWidth={2}
        fill="none"
      />
    </Svg>
  );
}

function IconFlex({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Rect
        x="2"
        y="7"
        width="5"
        height="10"
        rx="1.5"
        stroke={color}
        strokeWidth={2}
        fill="none"
      />
      <Rect
        x="9.5"
        y="7"
        width="5"
        height="10"
        rx="1.5"
        stroke={color}
        strokeWidth={2}
        fill="none"
      />
      <Rect
        x="17"
        y="7"
        width="5"
        height="10"
        rx="1.5"
        stroke={color}
        strokeWidth={2}
        fill="none"
      />
    </Svg>
  );
}

function DistrictIcon({ id, color }: { id: DistrictId; color: string }) {
  if (id === 'color') return <IconPaint color={color} />;
  if (id === 'spacing') return <IconSpacing color={color} />;
  if (id === 'shape') return <IconShape color={color} />;
  return <IconFlex color={color} />;
}

// ─── CITY PREVIEW ─────────────────────────────────────────────────────────────
function CityPreview({
  districtId,
  levelId,
  appliedStyles,
  isAfterSuccess,
}: {
  districtId: DistrictId;
  levelId: string;
  appliedStyles: Record<string, string>;
  isAfterSuccess: boolean;
}) {
  const n = (v?: string) => (v ? parseFloat(v) : undefined);

  const bgColor = appliedStyles.backgroundColor || '#e2e8f0';
  const textColor = appliedStyles.color || '#64748b';
  const opacityVal = n(appliedStyles.opacity) ?? 1;
  const borderRadiusVal = n(appliedStyles.borderRadius) ?? 4;
  const borderWidthVal = n(appliedStyles.borderWidth) ?? 0;
  const borderColorVal = appliedStyles.borderColor || 'transparent';
  const paddingVVal = n(appliedStyles.paddingVertical) ?? 4;
  const paddingHVal = n(appliedStyles.paddingHorizontal) ?? 8;
  const marginBVal = n(appliedStyles.marginBottom) ?? 0;
  const marginHVal = n(appliedStyles.marginHorizontal) ?? 2;
  const gapVal = n(appliedStyles.gap) ?? 0;
  const widthVal = n(appliedStyles.width);
  const heightVal = n(appliedStyles.height);
  const isFlex = districtId === 'flexbox';
  const flexDir: any = appliedStyles.flexDirection || 'column';
  const justifyVal: any = appliedStyles.justifyContent || 'flex-start';
  const alignVal: any = appliedStyles.alignItems || 'flex-start';

  if (districtId === 'color') {
    return (
      <View
        style={{
          backgroundColor: bgColor,
          opacity: opacityVal,
          borderRadius: borderRadiusVal,
          padding: 18,
          alignItems: 'center',
          minWidth: 160,
        }}
      >
        <IconCity
          color={
            textColor === '#ffffff' || textColor === 'white'
              ? '#ffffff'
              : '#6366f1'
          }
        />
        <Text
          style={{
            color: textColor,
            fontSize: 13,
            fontWeight: '700',
            marginTop: 6,
          }}
        >
          City Block
        </Text>
        <View style={{ flexDirection: 'row', gap: 5, marginTop: 6 }}>
          {[0, 1, 2, 3].map((i) => (
            <View
              key={i}
              style={{
                width: 12,
                height: 12,
                borderRadius: 3,
                backgroundColor:
                  textColor === '#ffffff' || textColor === 'white'
                    ? 'rgba(255,255,255,0.45)'
                    : 'rgba(0,0,0,0.12)',
              }}
            />
          ))}
        </View>
      </View>
    );
  }

  if (districtId === 'spacing') {
    const colors = ['#6366f1', '#0ea5e9', '#22c55e'];

    // spacing_1 — padding: кнопка, де видно внутрішній відступ
    if (levelId === 'spacing_1') {
      const hasPV = appliedStyles.paddingVertical !== undefined;
      const hasPH = appliedStyles.paddingHorizontal !== undefined;
      return (
        <View style={{ alignItems: 'center', width: '100%' }}>
          <Text style={{ color: '#9CA3AF', fontSize: 11, marginBottom: 12 }}>
            Натискай картки — спостерігай як змінюється padding кнопки
          </Text>
          <View style={{ borderWidth: 1.5, borderColor: '#0ea5e9', borderRadius: 12, borderStyle: 'dashed' }}>
            <View
              style={{
                backgroundColor: '#0ea5e9',
                borderRadius: 10,
                paddingVertical: paddingVVal,
                paddingHorizontal: paddingHVal,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>City Button</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 10 }}>
            <Text style={{ fontSize: 11, color: hasPV ? '#0ea5e9' : '#D1D5DB' }}>
              ↕ {hasPV ? `padding-top/bottom: ${paddingVVal}px` : 'padding-top/bottom: —'}
            </Text>
            <Text style={{ fontSize: 11, color: hasPH ? '#0ea5e9' : '#D1D5DB' }}>
              ↔ {hasPH ? `padding-left/right: ${paddingHVal}px` : 'padding-left/right: —'}
            </Text>
          </View>
        </View>
      );
    }

    // spacing_2 — margin: три будинки з відступами між собою
    if (levelId === 'spacing_2') {
      const hasMB = appliedStyles.marginBottom !== undefined;
      const hasMH = appliedStyles.marginHorizontal !== undefined;
      return (
        <View style={{ alignItems: 'center', width: '100%' }}>
          <Text style={{ color: '#9CA3AF', fontSize: 11, marginBottom: 8 }}>
            Натискай картки — спостерігай як змінюються відступи між будинками
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', backgroundColor: '#f8fafc', borderRadius: 10, padding: 8, borderWidth: 1, borderColor: '#e2e8f0' }}>
            {colors.map((c, i) => (
              <View
                key={i}
                style={{
                  marginBottom: hasMB ? marginBVal : 0,
                  marginHorizontal: hasMH ? marginHVal : 2,
                  backgroundColor: c + '20',
                  borderWidth: 1.5,
                  borderColor: c,
                  borderRadius: 6,
                  width: 48,
                  height: 44 + i * 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <IconCity color={c} />
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
            <Text style={{ fontSize: 11, color: hasMB ? '#6366f1' : '#D1D5DB' }}>
              ↓ {hasMB ? `margin-bottom: ${marginBVal}px` : 'margin-bottom: —'}
            </Text>
            <Text style={{ fontSize: 11, color: hasMH ? '#6366f1' : '#D1D5DB' }}>
              ↔ {hasMH ? `margin-left/right: ${marginHVal}px` : 'margin-left/right: —'}
            </Text>
          </View>
        </View>
      );
    }

    // spacing_3 — gap: елементи в ряд із gap між ними
    const hasGap = appliedStyles.gap !== undefined;
    return (
      <View style={{ alignItems: 'center', width: '100%' }}>
        <Text style={{ color: '#9CA3AF', fontSize: 11, marginBottom: 8 }}>
          Натискай картки — спостерігай як змінюється gap між елементами
        </Text>
        <View
          style={{
            flexDirection: 'row',
            gap: gapVal,
            backgroundColor: '#f8fafc',
            borderRadius: 10,
            padding: 10,
            borderWidth: 1,
            borderColor: '#e2e8f0',
          }}
        >
          {colors.map((c, i) => (
            <View
              key={i}
              style={{
                backgroundColor: c + '20',
                borderWidth: 1.5,
                borderColor: c,
                borderRadius: 8,
                width: 44,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconCity color={c} />
            </View>
          ))}
        </View>
        <Text style={{ fontSize: 11, color: hasGap ? '#22c55e' : '#D1D5DB', marginTop: 8 }}>
          gap: {hasGap ? `${gapVal}px` : '—'}
        </Text>
      </View>
    );
  }

  if (districtId === 'shape') {
    return (
      <View
        style={{
          backgroundColor: bgColor || '#f1f5f9',
          borderRadius: borderRadiusVal,
          borderWidth: borderWidthVal,
          borderColor: borderColorVal,
          width: widthVal || 160,
          height: heightVal || 80,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <IconCity
          color={
            borderColorVal && borderColorVal !== 'transparent'
              ? borderColorVal
              : '#94a3b8'
          }
        />
        <Text
          style={{
            color: '#374151',
            fontSize: 11,
            marginTop: 4,
            fontWeight: '600',
          }}
        >
          Shape Me
        </Text>
      </View>
    );
  }

  if (districtId === 'flexbox') {
    const blockColors = ['#6366f1', '#22c55e', '#f59e0b', '#0ea5e9'];
    return (
      <View
        style={{
          backgroundColor: '#f8fafc',
          borderRadius: 12,
          borderWidth: 1,
          borderColor: '#e2e8f0',
          padding: 10,
          width: '100%',
          flexDirection: isFlex ? flexDir : undefined,
          justifyContent: isFlex ? justifyVal : undefined,
          alignItems: isFlex ? alignVal : undefined,
          gap: 6,
          minHeight: 70,
        }}
      >
        {blockColors.map((c, i) => (
          <View
            key={i}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 8,
              padding: 8,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#e2e8f0',
            }}
          >
            <IconCity color={isAfterSuccess ? c : '#94a3b8'} />
          </View>
        ))}
      </View>
    );
  }

  return null;
}

// ─── ACHIEVEMENTS ─────────────────────────────────────────────────────────────
const ACHIEVEMENTS: {
  key: string;
  fallbackEn: string;
  fallbackUk: string;
  isActive: (c: string[]) => boolean;
}[] = [
  {
    key: 'sc_achievement_colorist',
    fallbackEn: 'Color Stylist',
    fallbackUk: 'Color Stylist',
    isActive: (c) => c.some((id) => id.startsWith('color')),
  },
  {
    key: 'sc_achievement_spacer',
    fallbackEn: 'Spacing Cleaner',
    fallbackUk: 'Spacing Cleaner',
    isActive: (c) => c.some((id) => id.startsWith('spacing')),
  },
  {
    key: 'sc_achievement_shaper',
    fallbackEn: 'Shape Master',
    fallbackUk: 'Shape Master',
    isActive: (c) => c.some((id) => id.startsWith('shape')),
  },
  {
    key: 'sc_achievement_flexer',
    fallbackEn: 'Flexbox Master',
    fallbackUk: 'Flexbox Master',
    isActive: (c) => c.some((id) => id.startsWith('flex')),
  },
];

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function StyleCityGame() {
  useLocalSearchParams<{ moduleId: string }>();
  const router = useRouter();
  const { t, i18n } = useTranslation();

  const tr = useCallback(
    (key: string, fallback: string) => {
      const lang = getScLang(i18n.language);
      const built =
        SC_FALLBACKS[lang][key as keyof (typeof SC_FALLBACKS)[typeof lang]];
      return t(key, { defaultValue: built ?? fallback }) as string;
    },
    [i18n.language, t],
  );

  const [screen, setScreen] = useState<'map' | 'play'>('map');
  const [currentDistrictIdx, setCurrentDistrictIdx] = useState(0);
  const [currentLevelIdx, setCurrentLevelIdx] = useState(0);
  const [completedLevels, setCompletedLevels] = useState<string[]>([]);
  const [appliedStyles, setAppliedStyles] = useState<Record<string, string>>(
    {},
  );
  const [showHint, setShowHint] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const [checked, setChecked] = useState(false);
  const [hasError, setHasError] = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const successAnim = useRef(new Animated.Value(0)).current;

  const currentDistrict = districts[currentDistrictIdx];
  const currentLevel = currentDistrict.levels[currentLevelIdx];

  // ── Load progress ──
  useFocusEffect(
    useCallback(() => {
      let active = true;
      AsyncStorage.getItem(STYLE_CITY_PROGRESS_KEY)
        .then((raw) => {
          if (!active || !raw) return;
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setCompletedLevels(parsed);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, []),
  );

  const saveProgress = (updated: string[]) => {
    AsyncStorage.setItem(
      STYLE_CITY_PROGRESS_KEY,
      JSON.stringify(updated),
    ).catch(() => {});
  };

  // ── Derived ──
  const totalLevels = districts.reduce((a, d) => a + d.levels.length, 0);
  const completedCount = completedLevels.length;
  const progressPercent = Math.round((completedCount / totalLevels) * 100);

  const districtName = (d: District) => tr(`style_city_${d.id}_name`, d.id);
  const districtDesc = (d: District) => tr(`style_city_${d.id}_desc`, '');
  const levelTitle = (l: Level) => tr(`style_city_${l.id}_title`, 'Level');
  const levelTask = (l: Level) => tr(`style_city_${l.id}_task`, '');
  const levelHint = (l: Level) => tr(`style_city_${l.id}_hint`, '');

  const cssLines = Object.entries(appliedStyles).map(([k, v]) => {
    const prop = k.replace(/([A-Z])/g, (m) => '-' + m.toLowerCase());
    const numericKeys = [
      'paddingVertical',
      'paddingHorizontal',
      'marginBottom',
      'marginHorizontal',
      'gap',
      'borderRadius',
      'borderWidth',
      'width',
      'height',
    ];
    return { prop, val: numericKeys.includes(k) ? `${v}px` : v };
  });

  // ── Actions ──
  const resetLevel = () => {
    setAppliedStyles({});
    setShowHint(false);
    setChecked(false);
    setHasError(false);
  };

  const startLevel = (dIdx: number, lIdx: number) => {
    setCurrentDistrictIdx(dIdx);
    setCurrentLevelIdx(lIdx);
    resetLevel();
    setScreen('play');
  };

  // ── FIX 1: дозволяємо замінювати вже вибраний варіант для того ж cssKey ──
  const handleOptionTap = (option: StyleOption) => {
    setAppliedStyles((prev) => ({ ...prev, [option.cssKey]: option.cssValue }));
    if (checked) {
      setChecked(false);
      setHasError(false);
    }
  };

  const handleCheck = () => {
    const target = currentLevel.targetStyles;
    const allCorrect = Object.entries(target).every(
      ([k, v]) => appliedStyles[k] === v,
    );
    setChecked(true);
    if (allCorrect) {
      setHasError(false);
      Animated.spring(successAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
      }).start();
      setShowSuccess(true);
    } else {
      setHasError(true);
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: 8,
          duration: 55,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -8,
          duration: 55,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 6,
          duration: 55,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -6,
          duration: 55,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 55,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  const handleNext = () => {
    setShowSuccess(false);
    successAnim.setValue(0);
    if (!completedLevels.includes(currentLevel.id)) {
      const updated = [...completedLevels, currentLevel.id];
      setCompletedLevels(updated);
      saveProgress(updated);
    }
    resetLevel();
    if (currentLevelIdx < currentDistrict.levels.length - 1) {
      setCurrentLevelIdx((i) => i + 1);
    } else if (currentDistrictIdx < districts.length - 1) {
      setCurrentDistrictIdx((d) => d + 1);
      setCurrentLevelIdx(0);
    } else {
      setScreen('map');
    }
  };

  // ── FIX 2: картка "selected" визначається по поточному значенню в appliedStyles ──
  const getCardState = (
    option: StyleOption,
  ): 'idle' | 'selected' | 'correct' | 'wrong' => {
    const isSelected = appliedStyles[option.cssKey] === option.cssValue;
    if (!isSelected) return 'idle';
    if (!checked) return 'selected';
    return currentLevel.targetStyles[option.cssKey] === option.cssValue
      ? 'correct'
      : 'wrong';
  };

  // ══════════════ MAP SCREEN ══════════════════════════════════════════════════
  if (screen === 'map') {
    const pct = Math.round((completedLevels.length / totalLevels) * 100);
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
              {tr('style_city_title', 'Style the City')}
            </Text>
            <Text style={styles.topSubtitle}>
              {tr('style_city_subtitle', 'Bring the city to life with CSS')}
            </Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.mapList}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero */}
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
              <IconCity color={UI_COLOR} />
            </View>
            <View style={styles.heroContent}>
              <Text style={[styles.heroTitle, { color: UI_COLOR }]}>
                {tr('style_city_game_title', 'Style the City')}
              </Text>
              <Text style={styles.heroText}>
                {tr('style_city_game_text', '')}
              </Text>
            </View>
          </View>

          {/* Progress */}
          <View style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>
                {tr('style_city_progress_title', 'Overall Progress')}
              </Text>
              <Text style={[styles.progressPercent, { color: UI_COLOR }]}>
                {pct}%
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${pct}%`, backgroundColor: UI_COLOR },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {completedLevels.length}/{totalLevels}{' '}
              {tr('style_city_levels_completed', 'levels completed')}
            </Text>
          </View>

          <Text style={styles.sectionLabel}>
            {tr('style_city_districts_label', 'DISTRICTS')}
          </Text>

          {districts.map((district, di) => {
            const dc = district.levels.filter((l) =>
              completedLevels.includes(l.id),
            ).length;
            const isLocked =
              di > 0 &&
              !districts[di - 1].levels.every((l) =>
                completedLevels.includes(l.id),
              );
            const isFull = dc === district.levels.length;

            return (
              <View
                key={district.id}
                style={[
                  styles.districtCard,
                  { borderColor: district.color + '28' },
                  isLocked && styles.districtCardLocked,
                ]}
              >
                <View style={styles.districtCardTop}>
                  <View
                    style={[
                      styles.districtIconWrap,
                      {
                        backgroundColor: isLocked
                          ? '#F3F4F6'
                          : district.color + '15',
                      },
                    ]}
                  >
                    <DistrictIcon
                      id={district.id}
                      color={isLocked ? '#9CA3AF' : district.color}
                    />
                  </View>
                  <View style={styles.districtCardRight}>
                    <View style={styles.districtCardRow}>
                      <Text style={styles.districtName}>
                        {districtName(district)}
                      </Text>
                      {isFull ? (
                        <View style={styles.completedBadge}>
                          <IconCheck color="#388E3C" />
                          <Text style={styles.completedBadgeText}>
                            {tr('style_city_completed', 'Completed')}
                          </Text>
                        </View>
                      ) : isLocked ? (
                        <View style={styles.lockedBadge}>
                          <IconLock color="#9CA3AF" />
                          <Text style={styles.lockedBadgeText}>
                            {tr('style_city_locked', 'Locked')}
                          </Text>
                        </View>
                      ) : (
                        <View
                          style={[
                            styles.openBadge,
                            { backgroundColor: district.color + '18' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.openBadgeText,
                              { color: district.color },
                            ]}
                          >
                            {tr('style_city_available', 'Available')}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.districtDesc}>
                      {districtDesc(district)}
                    </Text>
                    <View style={styles.districtProgressTrack}>
                      <View
                        style={[
                          styles.districtProgressFill,
                          {
                            width: `${(dc / district.levels.length) * 100}%`,
                            backgroundColor: district.color,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.districtProgressText}>
                      {dc}/{district.levels.length}
                    </Text>
                  </View>
                </View>

                {/* Level rows */}
                <View style={styles.levelsList}>
                  {district.levels.map((level, li) => {
                    const isDone = completedLevels.includes(level.id);
                    const isLvlLocked =
                      isLocked ||
                      (li > 0 &&
                        !completedLevels.includes(district.levels[li - 1].id));
                    return (
                      <TouchableOpacity
                        key={level.id}
                        style={[
                          styles.levelRow,
                          isDone && styles.levelRowDone,
                          isLvlLocked && styles.levelRowLocked,
                        ]}
                        onPress={() => {
                          if (!isLvlLocked) startLevel(di, li);
                        }}
                        activeOpacity={isLvlLocked ? 1 : 0.8}
                      >
                        <View
                          style={[
                            styles.levelDot,
                            {
                              backgroundColor: isDone
                                ? '#388E3C'
                                : isLvlLocked
                                  ? '#E5E7EB'
                                  : district.color,
                            },
                          ]}
                        >
                          {isDone ? (
                            <IconCheck color="#fff" />
                          ) : isLvlLocked ? (
                            <IconLock color="#9CA3AF" />
                          ) : (
                            <Text style={styles.levelDotText}>{li + 1}</Text>
                          )}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.levelTitle,
                              isLvlLocked && { color: '#9CA3AF' },
                            ]}
                          >
                            {levelTitle(level)}
                          </Text>
                          <Text
                            style={[
                              styles.levelTask,
                              isLvlLocked && { color: '#C4C4C4' },
                            ]}
                            numberOfLines={1}
                          >
                            {levelTask(level)}
                          </Text>
                        </View>
                        {!isLvlLocked && !isDone && (
                          <IconArrowRight color={district.color} />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            );
          })}

          {/* Achievements */}
          <View style={styles.achievementCard}>
            <Text style={styles.achievementTitle}>Achievements</Text>
            <View style={styles.achievementGrid}>
              {ACHIEVEMENTS.map((a) => {
                const lang = getScLang(i18n.language);
                const label = lang === 'uk' ? a.fallbackUk : a.fallbackEn;
                const active = a.isActive(completedLevels);
                return (
                  <View
                    key={a.key}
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
                      {label}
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

  // ══════════════ PLAY SCREEN ════════════════════════════════════════════════
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => setScreen('map')}
          activeOpacity={0.85}
        >
          <IconBack color="#0F141E" />
        </TouchableOpacity>
        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle}>{districtName(currentDistrict)}</Text>
          <Text style={styles.topSubtitle}>
            {levelTitle(currentLevel)} · {currentLevelIdx + 1}/
            {currentDistrict.levels.length}
          </Text>
        </View>
        <TouchableOpacity
          style={[
            styles.mapIconBtn,
            {
              backgroundColor: currentDistrict.color + '14',
              borderColor: currentDistrict.color + '30',
            },
          ]}
          onPress={() => setShowMapModal(true)}
          activeOpacity={0.85}
        >
          <IconMap color={currentDistrict.color} />
        </TouchableOpacity>
      </View>

      {/* Thin progress bar */}
      <View style={styles.thinProgressBg}>
        <View
          style={[
            styles.thinProgressFill,
            {
              width: `${progressPercent}%`,
              backgroundColor: currentDistrict.color,
            },
          ]}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.playContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Task */}
        <View
          style={[
            styles.taskCard,
            { borderColor: currentDistrict.color + '35' },
          ]}
        >
          <Text style={[styles.taskLabel, { color: currentDistrict.color }]}>
            {tr('style_city_task_label', 'TASK')}
          </Text>
          <Text style={styles.taskText}>{levelTask(currentLevel)}</Text>
        </View>

        {/* Preview */}
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionLabel2}>
            {tr('style_city_preview_label', 'City Preview')}
          </Text>
          <Animated.View
            style={[
              styles.previewContainer,
              { transform: [{ translateX: shakeAnim }] },
            ]}
          >
            <CityPreview
              districtId={currentDistrict.id}
              levelId={currentLevel.id}
              appliedStyles={appliedStyles}
              isAfterSuccess={checked && !hasError}
            />
          </Animated.View>
        </View>

        {/* CSS Cards */}
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionLabel2}>
            {tr('style_city_css_cards_label', 'CSS Properties')}
          </Text>
          <View style={styles.cardsGrid}>
            {currentLevel.options.map((option) => {
              const state = getCardState(option);
              return (
                <TouchableOpacity
                  key={option.cssKey + ':' + option.cssValue}
                  style={[
                    styles.cssCard,
                    state === 'selected' && [
                      styles.cssCardSelected,
                      { borderColor: currentDistrict.color },
                    ],
                    state === 'correct' && styles.cssCardCorrect,
                    state === 'wrong' && styles.cssCardWrong,
                  ]}
                  onPress={() => handleOptionTap(option)}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.cssCardLabel,
                      state === 'selected' && { color: currentDistrict.color },
                      state === 'correct' && styles.cssCardLabelCorrect,
                      state === 'wrong' && styles.cssCardLabelWrong,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Live code */}
        <View style={styles.codeBlock}>
          <Text style={styles.codeTitle}>
            {tr('style_city_live_css', 'Live CSS')}
          </Text>
          <View style={styles.codeInner}>
            <Text style={styles.codeLine}>
              <Text style={styles.codeSelector}>{'.city-element'}</Text>
              <Text style={styles.codeText}>{' {'}</Text>
            </Text>
            {cssLines.length === 0 ? (
              <Text style={[styles.codeLine, styles.codeMuted]}>
                {tr('style_city_select_placeholder', '/* select a style */')}
              </Text>
            ) : (
              cssLines.map((line, i) => (
                <Text key={i} style={styles.codeLine}>
                  <Text style={styles.codeProp}>{'  ' + line.prop}</Text>
                  <Text style={styles.codeText}>{': '}</Text>
                  <Text style={styles.codeValue}>{line.val}</Text>
                  <Text style={styles.codeText}>{';'}</Text>
                </Text>
              ))
            )}
            <Text style={[styles.codeLine, styles.codeText]}>{'}'}</Text>
          </View>
        </View>

        {/* Hint */}
        {showHint && (
          <View
            style={[styles.hintBox, { borderLeftColor: currentDistrict.color }]}
          >
            <Text style={styles.hintText}>{levelHint(currentLevel)}</Text>
          </View>
        )}

        {/* Error feedback */}
        {checked && hasError && (
          <View style={styles.feedbackCard}>
            <Text style={styles.feedbackText}>
              {tr('style_city_error_msg', 'Incorrect styles. Try again!')}
            </Text>
          </View>
        )}

        {/* Action buttons */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              {
                borderColor: showHint ? currentDistrict.color : '#E5E7EB',
                backgroundColor: showHint
                  ? currentDistrict.color + '10'
                  : '#fff',
              },
            ]}
            onPress={() => setShowHint((v) => !v)}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.secondaryBtnText,
                { color: currentDistrict.color },
              ]}
            >
              {tr('style_city_hint_btn', 'Hint')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.secondaryBtn, { borderColor: '#E5E7EB' }]}
            onPress={resetLevel}
            activeOpacity={0.85}
          >
            <Text style={[styles.secondaryBtnText, { color: '#6B7280' }]}>
              {tr('style_city_reset_btn', 'Reset')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.primaryBtn,
              { backgroundColor: currentDistrict.color },
            ]}
            onPress={handleCheck}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>
              {tr('style_city_check_btn', 'Check')}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* ── FIX 3: SUCCESS MODAL — анімація тільки на іконці, не на всій модалці ── */}
      {showSuccess && (
        <View style={styles.modalOverlay}>
          <View style={styles.successModal}>
            <Animated.View
              style={[
                styles.successIconWrap,
                { backgroundColor: currentDistrict.color + '18' },
                { transform: [{ scale: successAnim }] },
              ]}
            >
              <IconCheck color={currentDistrict.color} />
            </Animated.View>
            <Text style={styles.successTitle}>
              {tr('style_city_success_title', 'Excellent!')}
            </Text>
            <Text style={styles.successSub}>
              {tr('style_city_success_sub', 'Level complete!')}
            </Text>

            <View style={styles.beforeAfterRow}>
              <View style={styles.beforeAfterBox}>
                <Text style={styles.beforeAfterLabel}>
                  {tr('style_city_before', 'Before')}
                </Text>
                <View style={styles.demoBuilding}>
                  <IconCity color="#94a3b8" />
                </View>
              </View>
              <View style={styles.beforeAfterArrow}>
                <IconArrowRight color="#94a3b8" />
              </View>
              <View style={styles.beforeAfterBox}>
                <Text style={styles.beforeAfterLabel}>
                  {tr('style_city_after', 'After')}
                </Text>
                <View
                  style={[
                    styles.demoBuilding,
                    {
                      backgroundColor: appliedStyles.backgroundColor
                        ? appliedStyles.backgroundColor + '30'
                        : currentDistrict.color + '18',
                      borderRadius: 10,
                    },
                  ]}
                >
                  <IconCity color={currentDistrict.color} />
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={{
                backgroundColor: currentDistrict.color,
                width: '100%',
                paddingVertical: 14,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onPress={handleNext}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>
                {currentLevelIdx < currentDistrict.levels.length - 1
                  ? tr('style_city_next_level_btn', 'Next Level')
                  : currentDistrictIdx < districts.length - 1
                    ? tr('style_city_next_district_btn', 'Open next district')
                    : tr('style_city_finish_btn', 'Finish game')}
                {' →'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── MAP MODAL ── */}
      {showMapModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.mapModal}>
            <View style={styles.mapModalHeader}>
              <Text style={styles.mapModalTitle}>
                {tr('style_city_map_title', 'City Map')}
              </Text>
              <TouchableOpacity
                onPress={() => setShowMapModal(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.mapModalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {districts.map((district, di) => {
                const dc = district.levels.filter((l) =>
                  completedLevels.includes(l.id),
                ).length;
                const isLocked =
                  di > 0 &&
                  !districts[di - 1].levels.every((l) =>
                    completedLevels.includes(l.id),
                  );
                const isFull = dc === district.levels.length;
                return (
                  <TouchableOpacity
                    key={district.id}
                    style={[
                      styles.mapDistrictCard,
                      { borderColor: district.color + '30' },
                      isLocked && { opacity: 0.45 },
                      isFull && {
                        borderColor: '#A5D6A7',
                        backgroundColor: '#F0FFF4',
                      },
                    ]}
                    onPress={() => {
                      if (!isLocked) {
                        setShowMapModal(false);
                        startLevel(di, 0);
                      }
                    }}
                    activeOpacity={isLocked ? 1 : 0.8}
                  >
                    <View
                      style={[
                        styles.mapDistrictIcon,
                        { backgroundColor: district.color + '14' },
                      ]}
                    >
                      <DistrictIcon id={district.id} color={district.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.mapDistrictName,
                          { color: district.color },
                        ]}
                      >
                        {districtName(district)}
                      </Text>
                      <Text style={styles.mapDistrictSub}>
                        {dc}/{district.levels.length}
                      </Text>
                      <View style={styles.mapProgressBg}>
                        <View
                          style={[
                            styles.mapProgressFill,
                            {
                              width: `${(dc / district.levels.length) * 100}%`,
                              backgroundColor: district.color,
                            },
                          ]}
                        />
                      </View>
                    </View>
                    {isLocked && <IconLock color="#9CA3AF" />}
                    {isFull && <IconCheck color="#388E3C" />}
                    {!isLocked && !isFull && di === currentDistrictIdx && (
                      <Text
                        style={[
                          {
                            fontSize: 14,
                            color: district.color,
                            fontWeight: '800',
                          },
                        ]}
                      >
                        ▶
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <View style={styles.mapStats}>
              <Text style={styles.mapStatsText}>
                {tr('style_city_map_stats', 'Completed')}: {completedCount}/
                {totalLevels}
              </Text>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${progressPercent}%`, backgroundColor: UI_COLOR },
                  ]}
                />
              </View>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: UI_BG_LIGHT },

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

  topTitleWrap: { flex: 1 },

  topTitle: { fontSize: 17, fontWeight: '800', color: '#0F141E' },

  topSubtitle: { fontSize: 11, color: '#6B7280', marginTop: 2 },

  mapIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  thinProgressBg: { height: 3, backgroundColor: 'rgba(0,0,0,0.06)' },

  thinProgressFill: { height: 3 },

  scroll: { flex: 1 },

  // ── MAP ──
  mapList: { padding: 16, paddingBottom: 32 },

  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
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

  heroTitle: { fontSize: 18, fontWeight: '800', marginBottom: 4 },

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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },

  progressTitle: { color: '#0F141E', fontSize: 13, fontWeight: '700' },

  progressPercent: { fontSize: 13, fontWeight: '800' },

  progressTrack: {
    height: 6,
    borderRadius: 4,
    backgroundColor: 'rgba(0,0,0,0.08)',
    overflow: 'hidden',
    marginBottom: 6,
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

  districtCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },

  districtCardLocked: { opacity: 0.6 },

  districtCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    gap: 12,
  },

  districtIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },

  districtCardRight: { flex: 1 },

  districtCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },

  districtName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F141E',
    flex: 1,
    marginRight: 8,
  },

  districtDesc: {
    fontSize: 11,
    color: '#6B7280',
    lineHeight: 16,
    marginBottom: 8,
  },

  districtProgressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(0,0,0,0.07)',
    overflow: 'hidden',
    marginBottom: 4,
  },

  districtProgressFill: { height: 4, borderRadius: 2 },

  districtProgressText: { fontSize: 11, color: '#9CA3AF' },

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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F3F4F6',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },

  lockedBadgeText: { color: '#9CA3AF', fontSize: 10, fontWeight: '700' },

  openBadge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },

  openBadgeText: { fontSize: 10, fontWeight: '700' },

  levelsList: { borderTopWidth: 1, borderTopColor: '#F3F4F6' },

  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F9FAFB',
  },

  levelRowDone: { backgroundColor: '#F0FFF4' },

  levelRowLocked: { opacity: 0.5 },

  levelDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },

  levelDotText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },

  levelTitle: { fontSize: 12, fontWeight: '700', color: '#0F141E' },

  levelTask: { fontSize: 11, color: '#6B7280', marginTop: 2 },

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

  // ── PLAY ──
  playContent: { padding: 16, paddingBottom: 40 },

  taskCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 3,
  },

  taskLabel: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 6,
  },

  taskText: {
    color: '#0F141E',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 21,
  },

  sectionWrap: { marginBottom: 14 },

  sectionLabel2: {
    color: '#6B7280',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginBottom: 8,
  },

  previewContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EDEDFF',
    padding: 20,
    alignItems: 'center',
    minHeight: 120,
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },

  cardsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },

  cssCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingVertical: 9,
    paddingHorizontal: 13,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 2,
  },

  cssCardSelected: { backgroundColor: '#F5F5FF' },

  cssCardCorrect: { backgroundColor: '#F0FFF4', borderColor: '#A5D6A7' },

  cssCardWrong: {
    backgroundColor: '#FFF5F5',
    borderColor: '#FED7D7',
    opacity: 0.65,
  },

  cssCardLabel: {
    color: '#374151',
    fontSize: 12,
    fontFamily: 'monospace',
    fontWeight: '600',
  },

  cssCardLabelCorrect: { color: '#388E3C' },

  cssCardLabelWrong: { color: '#EF4444' },

  codeBlock: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 12,
    marginBottom: 12,
  },

  codeTitle: {
    color: '#6B7280',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 7,
    letterSpacing: 0.3,
  },

  codeInner: { gap: 2 },

  codeLine: { fontSize: 12, lineHeight: 18, fontFamily: 'monospace' },

  codeSelector: { color: '#6366f1', fontWeight: '700' },

  codeText: { color: '#374151' },

  codeProp: { color: '#0ea5e9' },

  codeValue: { color: '#16a34a' },

  codeMuted: { color: '#9CA3AF' },

  hintBox: {
    backgroundColor: '#FAFAFF',
    borderLeftWidth: 3,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },

  hintText: { color: '#374151', fontSize: 13, lineHeight: 19 },

  feedbackCard: {
    backgroundColor: '#FFF5F5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FED7D7',
    padding: 12,
    marginBottom: 10,
  },

  feedbackText: { color: '#EF4444', fontSize: 13, fontWeight: '600' },

  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 4 },

  secondaryBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1.5,
  },

  secondaryBtnText: { fontSize: 13, fontWeight: '700' },

  primaryBtn: {
    flex: 1.4,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },

  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },

  // ── MODALS ──
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  successModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 28,
    width: '100%',
    alignItems: 'center',
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },

  successIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },

  successTitle: {
    color: '#0F141E',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 6,
  },

  successSub: {
    color: '#6B7280',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },

  beforeAfterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 22,
  },

  beforeAfterBox: { alignItems: 'center', gap: 6 },

  beforeAfterArrow: { alignItems: 'center' },

  beforeAfterLabel: { color: '#9CA3AF', fontSize: 11, fontWeight: '600' },

  demoBuilding: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },

  mapModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    width: '100%',
    maxHeight: '80%',
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },

  mapModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  mapModalTitle: { color: '#0F141E', fontSize: 18, fontWeight: '800' },

  mapModalClose: { color: '#9CA3AF', fontSize: 20, padding: 4 },

  mapDistrictCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FAFAFF',
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
  },

  mapDistrictIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },

  mapDistrictName: { fontSize: 13, fontWeight: '700', marginBottom: 2 },

  mapDistrictSub: { color: '#9CA3AF', fontSize: 11, marginBottom: 4 },

  mapProgressBg: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(0,0,0,0.07)',
    overflow: 'hidden',
  },

  mapProgressFill: { height: 4, borderRadius: 2 },

  mapStats: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    gap: 6,
  },

  mapStatsText: {
    color: '#0F141E',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
});