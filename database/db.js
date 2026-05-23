import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('webguide.db');

export const initDatabase = () => {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      module_id TEXT NOT NULL,
      topic_id TEXT NOT NULL,
      percent INTEGER DEFAULT 0,
      is_completed INTEGER DEFAULT 0,
      last_opened TEXT,
      completed_at TEXT,
      needs_review INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      topic_id TEXT NOT NULL,
      content TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS quiz_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      topic_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      is_correct INTEGER DEFAULT 0,
      attempts INTEGER DEFAULT 0,
      needs_repeat INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS quiz_weak_sections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      topic_id TEXT NOT NULL,
      section_title TEXT NOT NULL,
      miss_count INTEGER DEFAULT 1,
      retry_status TEXT DEFAULT 'pending',
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS flashcards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      topic_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      show_count INTEGER DEFAULT 0,
      last_shown TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS learning_activity (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      topics_completed INTEGER DEFAULT 0,
      quizzes_passed INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS quiz_sr_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      topic_id TEXT NOT NULL,
      question_text TEXT NOT NULL,
      options TEXT NOT NULL,
      correct_index INTEGER NOT NULL,
      language TEXT NOT NULL DEFAULT 'uk',
      fails_during_sr INTEGER DEFAULT 0,
      next_review_at TEXT NOT NULL,
      added_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS search_index
    USING fts5(
      item_id,
      type,
      module_id,
      title,
      keywords
    );
  `);

  try {
    const tables = db.getAllSync(
      `SELECT name FROM sqlite_master WHERE type='table'`,
    );
    console.log('[DB] Таблиці:', tables.map((t) => t.name).join(', '));

    const users = db.getAllSync(`SELECT id, username, email FROM users`);
    console.log('[DB] Користувачі в БД:', JSON.stringify(users));
  } catch (e) {
    console.warn('[DB] Помилка діагностики:', e.message);
  }
};

// ─── PROGRESS ────────────────────────────────────────────────────────────────

export const createProgress = (userId, moduleId, topicId) => {
  db.runSync(
    `INSERT OR IGNORE INTO progress (user_id, module_id, topic_id, percent, is_completed, last_opened)
     VALUES (?, ?, ?, 0, 0, datetime('now'))`,
    [userId, moduleId, topicId],
  );
};

export const updateProgress = (userId, topicId, percent, isCompleted) => {
  db.runSync(
    `UPDATE progress 
     SET percent = ?, is_completed = ?, completed_at = datetime('now')
     WHERE user_id = ? AND topic_id = ?`,
    [percent, isCompleted ? 1 : 0, userId, topicId],
  );
};

export const getModuleProgress = (userId, moduleId) => {
  return db.getAllSync(
    `SELECT * FROM progress WHERE user_id = ? AND module_id = ?`,
    [userId, moduleId],
  );
};

export const resetProgress = (userId) => {
  db.runSync(`DELETE FROM progress WHERE user_id = ?`, [userId]);
  db.runSync(`DELETE FROM quiz_results WHERE user_id = ?`, [userId]);
  db.runSync(`DELETE FROM quiz_weak_sections WHERE user_id = ?`, [userId]);
  db.runSync(`DELETE FROM flashcards WHERE user_id = ?`, [userId]);
  db.runSync(`DELETE FROM learning_activity WHERE user_id = ?`, [userId]);
  db.runSync(`DELETE FROM quiz_sr_queue WHERE user_id = ?`, [userId]);
};

// ─── NOTES ───────────────────────────────────────────────────────────────────

export const saveNote = (userId, topicId, content) => {
  const existing = db.getFirstSync(
    `SELECT id FROM notes WHERE user_id = ? AND topic_id = ?`,
    [userId, topicId],
  );
  if (existing) {
    db.runSync(
      `UPDATE notes SET content = ?, updated_at = datetime('now')
       WHERE user_id = ? AND topic_id = ?`,
      [content, userId, topicId],
    );
  } else {
    db.runSync(
      `INSERT INTO notes (user_id, topic_id, content) VALUES (?, ?, ?)`,
      [userId, topicId, content],
    );
  }
};

export const getNote = (userId, topicId) => {
  return db.getFirstSync(
    `SELECT * FROM notes WHERE user_id = ? AND topic_id = ?`,
    [userId, topicId],
  );
};

export const deleteNote = (userId, topicId) => {
  db.runSync(`DELETE FROM notes WHERE user_id = ? AND topic_id = ?`, [
    userId,
    topicId,
  ]);
};

// ─── SEARCH ──────────────────────────────────────────────────────────────────

export const searchContent = (query, moduleFilter, typeFilter) => {
  let sql = `SELECT * FROM search_index WHERE search_index MATCH ?`;
  const params = [query];

  if (moduleFilter && moduleFilter !== 'all') {
    sql += ` AND module_id = ?`;
    params.push(moduleFilter);
  }

  if (typeFilter && typeFilter.length > 0) {
    sql += ` AND type IN (${typeFilter.map(() => '?').join(',')})`;
    params.push(...typeFilter);
  }

  return db.getAllSync(sql, params);
};

// ─── QUIZ RESULTS ─────────────────────────────────────────────────────────────

export const saveQuizResult = (userId, topicId, correct, total) => {
  const existing = db.getFirstSync(
    `SELECT id FROM quiz_results WHERE user_id = ? AND topic_id = ? LIMIT 1`,
    [userId, topicId],
  );
  if (existing) return;

  db.runSync(
    `INSERT INTO quiz_results (user_id, topic_id, question_id, is_correct, attempts, needs_repeat)
     VALUES (?, ?, 'summary', ?, 1, ?)`,
    [userId, topicId, correct, total - correct > 0 ? 1 : 0],
  );
  db.runSync(
    `INSERT INTO quiz_results (user_id, topic_id, question_id, is_correct, attempts)
     VALUES (?, ?, 'total', ?, 1)`,
    [userId, topicId, total],
  );
};

export const getQuizStats = (userId) => {
  return db.getAllSync(
    `SELECT 
       topic_id,
       MAX(CASE WHEN question_id = 'summary' THEN is_correct END) as correct,
       MAX(CASE WHEN question_id = 'total'   THEN is_correct END) as total
     FROM quiz_results 
     WHERE user_id = ?
     GROUP BY topic_id`,
    [userId],
  );
};

// ─── QUIZ WEAK SECTIONS ───────────────────────────────────────────────────────

export const saveQuizWeakSections = (userId, topicId, weakSections) => {
  const existing = db.getFirstSync(
    `SELECT id FROM quiz_weak_sections WHERE user_id = ? AND topic_id = ? LIMIT 1`,
    [userId, topicId],
  );
  if (existing) return;

  weakSections.forEach(({ sectionTitle, missCount, retryStatus }) => {
    db.runSync(
      `INSERT INTO quiz_weak_sections (user_id, topic_id, section_title, miss_count, retry_status)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, topicId, sectionTitle, missCount, retryStatus],
    );
  });
};

// ─── LEARNING ACTIVITY ────────────────────────────────────────────────────────

export const recordDailyActivity = (userId) => {
  const today = new Date().toISOString().slice(0, 10);

  const existing = db.getFirstSync(
    `SELECT id, topics_completed FROM learning_activity WHERE user_id = ? AND date = ?`,
    [userId, today],
  );

  if (existing) {
    db.runSync(
      `UPDATE learning_activity SET topics_completed = topics_completed + 1 WHERE id = ?`,
      [existing.id],
    );
  } else {
    db.runSync(
      `INSERT INTO learning_activity (user_id, date, topics_completed, quizzes_passed)
       VALUES (?, ?, 1, 0)`,
      [userId, today],
    );
  }
};

export const recordQuizPassed = (userId) => {
  const today = new Date().toISOString().slice(0, 10);

  const existing = db.getFirstSync(
    `SELECT id FROM learning_activity WHERE user_id = ? AND date = ?`,
    [userId, today],
  );

  if (existing) {
    db.runSync(
      `UPDATE learning_activity SET quizzes_passed = quizzes_passed + 1 WHERE id = ?`,
      [existing.id],
    );
  } else {
    db.runSync(
      `INSERT INTO learning_activity (user_id, date, topics_completed, quizzes_passed)
       VALUES (?, ?, 0, 1)`,
      [userId, today],
    );
  }
};

export const getLearningActivity = (userId, days = 14) => {
  return db.getAllSync(
    `SELECT date, topics_completed, quizzes_passed
     FROM learning_activity
     WHERE user_id = ?
       AND date >= date('now', ? || ' days')
     ORDER BY date ASC`,
    [userId, `-${days}`],
  );
};

// ─── FEEDBACK ─────────────────────────────────────────────────────────────────

export const saveFeedback = (userId, subject, message) => {
  const now = new Date().toISOString();
  db.runSync(
    `INSERT INTO feedback (user_id, subject, message, created_at)
     VALUES (?, ?, ?, ?)`,
    [userId ?? null, subject, message, now],
  );
};

export const getAllFeedback = () => {
  return db.getAllSync(
    `SELECT f.id, f.subject, f.message, f.created_at, u.username
     FROM feedback f
     LEFT JOIN users u ON f.user_id = u.id
     ORDER BY f.created_at DESC`,
  );
};

// ─── SR QUEUE ─────────────────────────────────────────────────────────────────

export const addToSRQueue = (userId, topicId, questionText, options, correctIndex, language) => {
  console.log('[SR] addToSRQueue викликано:', { userId, topicId, question: questionText?.slice(0, 30) });

  const existing = db.getFirstSync(
    `SELECT id FROM quiz_sr_queue WHERE user_id = ? AND question_text = ?`,
    [userId, questionText],
  );
  if (existing) {
    console.log('[SR] питання вже є в черзі, пропускаємо');
    return;
  }

  const nextReviewAt = new Date().toISOString().slice(0, 10);

  db.runSync(
    `INSERT INTO quiz_sr_queue
       (user_id, topic_id, question_text, options, correct_index, language, fails_during_sr, next_review_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    [userId, topicId, questionText, JSON.stringify(options), correctIndex, language, nextReviewAt],
  );
  console.log('[SR] питання збережено в чергу ✓');
};

export const getSRDueItems = (userId) => {
  const today = new Date().toISOString().slice(0, 10);
  return db.getAllSync(
    `SELECT * FROM quiz_sr_queue
     WHERE user_id = ? AND next_review_at <= ?
     ORDER BY next_review_at ASC`,
    [userId, today],
  );
};

export const updateSRItem = (id, isCorrect) => {
  if (isCorrect) {
    db.runSync(`DELETE FROM quiz_sr_queue WHERE id = ?`, [id]);
    return;
  }

  const item = db.getFirstSync(
    `SELECT fails_during_sr FROM quiz_sr_queue WHERE id = ?`,
    [id],
  );
  const newFails = (item?.fails_during_sr ?? 0) + 1;

  const intervalDays = [1, 3, 7, 14, 30];
  const daysToAdd = intervalDays[Math.min(newFails, intervalDays.length - 1)];

  const next = new Date();
  next.setDate(next.getDate() + daysToAdd);
  const nextReviewAt = next.toISOString().slice(0, 10);

  db.runSync(
    `UPDATE quiz_sr_queue SET fails_during_sr = ?, next_review_at = ? WHERE id = ?`,
    [newFails, nextReviewAt, id],
  );
};

export const getSRPendingCount = (userId) => {
  const today = new Date().toISOString().slice(0, 10);
  const result = db.getFirstSync(
    `SELECT COUNT(*) as count FROM quiz_sr_queue WHERE user_id = ? AND next_review_at <= ?`,
    [userId, today],
  );
  return result?.count ?? 0;
};

export default db;