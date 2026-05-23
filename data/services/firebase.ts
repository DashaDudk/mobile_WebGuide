import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyBSKxTENCaJ-Ppv9MjTYqmz6TPL0E3SRWw',
  authDomain: 'webguide-f861c.firebaseapp.com',
  projectId: 'webguide-f861c',
  storageBucket: 'webguide-f861c.firebasestorage.app',
  messagingSenderId: '894136984783',
  appId: '1:894136984783:web:cc4cdc6da1de279d68c3ba',
};

const app = initializeApp(firebaseConfig);

// firestore — використовується в login/register
export const firestore = getFirestore(app);

// db — залишаємо для зворотної сумісності (notes, stats, home та інші)
export const db = firestore;