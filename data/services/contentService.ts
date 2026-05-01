import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from './firebase';

export async function getModules() {
  const q = query(collection(db, 'modules'), orderBy('order'));
  const snap = await getDocs(q);

  return snap.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
}

export async function getTopics(moduleId: string) {
  const q = query(
    collection(db, 'modules', moduleId, 'topics'),
    orderBy('order'),
  );

  const snap = await getDocs(q);

  return snap.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
}

export async function getLessons(moduleId: string, topicId: string) {
  const q = query(
    collection(db, 'modules', moduleId, 'topics', topicId, 'lessons'),
    orderBy('order'),
  );

  const snap = await getDocs(q);

  return snap.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
}
