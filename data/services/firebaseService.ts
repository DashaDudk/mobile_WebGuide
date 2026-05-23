import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
} from 'firebase/firestore';
import { db } from './firebase';
import i18n from '../../i18n';

export const lang = () => (i18n.language === 'uk' ? 'uk' : 'en');

export const loc = (obj: any, field: string) =>
  obj[`${field}_${lang()}`] ?? obj[`${field}_uk`] ?? '';

export type FireBlock =
  | {
      type: 'text' | 'code' | 'heading';
      content_uk: string;
      content_en: string;
    }
  | { type: 'practice'; task_uk: string; task_en: string; startCode?: string };

export type FireSection = {
  sectionTitle_uk: string;
  sectionTitle_en: string;
  blocks: FireBlock[];
};

export type FireQuizRephrased = {
  question: string;
  options: string[];
};

export type FireQuizQuestion = {
  question_uk: string;
  question_en: string;
  options_uk: string[];
  options_en: string[];
  correct: number;
  sectionTitle?: string;
  rephrased_uk?: FireQuizRephrased | null;
  rephrased_en?: FireQuizRephrased | null;
};

export type FireLesson = {
  id: string;
  title_uk: string;
  title_en: string;
  order: number;
  sections: FireSection[];
  quiz?: FireQuizQuestion[];
  practice_task_uk?: string;
  practice_startCode?: string;
};

export type FireTopic = {
  id: string;
  title_uk: string;
  title_en: string;
  subtitle_uk: string;
  subtitle_en: string;
  order: number;
  isProject?: boolean;
};

export type FireModule = {
  id: string;
  key?: string;
  title_uk: string;
  title_en: string;
  subtitle_uk?: string;
  subtitle_en?: string;
  description_uk: string;
  description_en: string;
  color: string;
  bgLight?: string;
  icon?: string;
  imageUrl?: string;
  order: number;
  level: string;
  level_uk?: string;
  level_en?: string;

  // lessonCount = кількість уроків
  lessonCount: number;

  // topicCount = кількість тем
  topicCount?: number;

  // projectCount = кількість міні-проєктів
  projectCount?: number;

  // levelColor = колір бейджа рівня з адмінки
  levelColor?: string;
};

export async function getModules(): Promise<FireModule[]> {
  const q = query(collection(db, 'modules'), orderBy('order'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as FireModule[];
}

export async function getModule(moduleId: string): Promise<FireModule | null> {
  const ref = doc(db, 'modules', moduleId);
  const snap = await getDoc(ref);

  if (!snap.exists()) return null;

  return { id: snap.id, ...snap.data() } as FireModule;
}

export async function getTopics(moduleId: string): Promise<FireTopic[]> {
  const q = query(
    collection(db, 'modules', moduleId, 'topics'),
    orderBy('order'),
  );

  const snap = await getDocs(q);

  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as FireTopic[];
}

export async function getLessonsForTopic(
  moduleId: string,
  topicId: string,
): Promise<FireLesson[]> {
  const q = query(
    collection(db, 'modules', moduleId, 'topics', topicId, 'lessons'),
    orderBy('order'),
  );

  const snap = await getDocs(q);

  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as FireLesson[];
}

export async function getLesson(
  moduleId: string,
  topicId: string,
  lessonId: string,
): Promise<FireLesson | null> {
  const ref = doc(
    db,
    'modules',
    moduleId,
    'topics',
    topicId,
    'lessons',
    lessonId,
  );

  const snap = await getDoc(ref);

  if (!snap.exists()) return null;

  return { id: snap.id, ...snap.data() } as FireLesson;
}

export async function getTopic(
  moduleId: string,
  topicId: string,
): Promise<FireTopic | null> {
  const ref = doc(db, 'modules', moduleId, 'topics', topicId);
  const snap = await getDoc(ref);

  if (!snap.exists()) return null;

  return { id: snap.id, ...snap.data() } as FireTopic;
}