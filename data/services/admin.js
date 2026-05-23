/* eslint-disable no-unused-vars */
/* ═══════════════════════════════════════
   WebGuide Admin — Logic
   ═══════════════════════════════════════ */

/* global firebase */

// ── SVG Icons ───────────────────────────
const ICONS = {
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14m-7-7h14"/></svg>',

  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',

  trash:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/></svg>',

  close:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',

  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',

  quiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',

  upload:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',

  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/><line x1="8" y1="9" x2="10" y2="9"/></svg>',

  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',

  download:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',

  code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
};

// ── Admin Credentials ───────────────────
const ADMIN_ACCOUNTS = [
  { email: 'admin@webguide.com', password: 'Admin2024!' },
  { email: 'editor@webguide.com', password: 'Editor2024!' },
];

// ── Global State ─────────────────────────
let db = null;
let storage = null;
let selectedModule = null;
let selectedTopic = null;
let currentAdmin = null;

// ── Theme ────────────────────────────────
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('wg_theme', theme);

  const loginLabel = document.getElementById('themeLoginLabel');
  if (loginLabel) {
    loginLabel.textContent = theme === 'dark' ? 'Світла тема' : 'Темна тема';
  }
}

function toggleTheme() {
  const current =
    document.documentElement.getAttribute('data-theme') || 'light';

  applyTheme(current === 'light' ? 'dark' : 'light');
}

// ── Boot ─────────────────────────────────
(() => {
  const savedTheme = localStorage.getItem('wg_theme') || 'light';
  applyTheme(savedTheme);

  const savedAdmin = sessionStorage.getItem('wg_admin_session');

  if (savedAdmin) {
    try {
      currentAdmin = JSON.parse(savedAdmin);
      enterAdminPanel();
    } catch {
      showLoginScreen();
    }
  } else {
    showLoginScreen();
  }
})();

// ── Login / Logout ───────────────────────
function showLoginScreen() {
  document.getElementById('loginScreen').classList.remove('hidden');
  document.getElementById('adminPanel').classList.add('hidden');
  document.getElementById('loginError').textContent = '';
  document.getElementById('loginEmail').value = '';
  document.getElementById('loginPass').value = '';
}

function enterAdminPanel() {
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('adminPanel').classList.remove('hidden');

  if (currentAdmin) {
    const initial = (currentAdmin.email || 'A').charAt(0).toUpperCase();
    document.getElementById('userInitial').textContent = initial;
  }

  const savedCfg = localStorage.getItem('wg_firebase_config');

  if (savedCfg) {
    try {
      initFirebase(JSON.parse(savedCfg));
    } catch {
      /* ignore */
    }
  }

  showPage('dashboard');
}

function doLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPass').value;
  const errEl = document.getElementById('loginError');
  const btn = document.getElementById('loginBtn');

  errEl.textContent = '';

  if (!email || !pass) {
    errEl.textContent = 'Заповніть всі поля';
    return;
  }

  btn.disabled = true;
  document.getElementById('loginBtnText').textContent = 'Перевіряємо...';

  setTimeout(() => {
    const match = ADMIN_ACCOUNTS.find(
      (a) => a.email === email && a.password === pass,
    );

    if (match) {
      currentAdmin = { email: match.email };
      sessionStorage.setItem('wg_admin_session', JSON.stringify(currentAdmin));
      enterAdminPanel();
    } else {
      errEl.textContent = 'Невірний email або пароль';
      btn.disabled = false;
      document.getElementById('loginBtnText').textContent = 'Увійти';

      const card = document.querySelector('.login-card');
      card.style.animation = 'none';
      void card.offsetHeight;
      card.style.animation = 'shake 0.4s ease';
    }
  }, 500);
}

function doLogout() {
  if (!confirm('Вийти з панелі?')) return;

  sessionStorage.removeItem('wg_admin_session');
  currentAdmin = null;
  db = null;
  storage = null;

  document.getElementById('dbDot').classList.remove('ok');
  document.getElementById('dbLabel').textContent = "Немає з'єднання";

  showLoginScreen();
}

function togglePassword() {
  const input = document.getElementById('loginPass');
  const icon = document.getElementById('eyeIcon');

  if (input.type === 'password') {
    input.type = 'text';
    icon.innerHTML =
      '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>';
  } else {
    input.type = 'password';
    icon.innerHTML =
      '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
  }
}

document.addEventListener('keydown', (e) => {
  if (
    e.key === 'Enter' &&
    !document.getElementById('loginScreen').classList.contains('hidden')
  ) {
    doLogin();
  }
});

const shakeStyle = document.createElement('style');
shakeStyle.textContent = `@keyframes shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}`;
document.head.appendChild(shakeStyle);

// ════════════════════════════════════════
// Firebase
// ════════════════════════════════════════
function initFirebase(cfg) {
  try {
    if (firebase.apps.length) {
      firebase.apps.forEach((a) => {
        try {
          a.delete();
        } catch {
          /* ignore */
        }
      });
    }

    firebase.initializeApp(cfg);
    db = firebase.firestore();
    storage = firebase.storage();

    document.getElementById('dbDot').classList.add('ok');
    document.getElementById('dbLabel').textContent = 'Підключено';

    localStorage.setItem('wg_firebase_config', JSON.stringify(cfg));

    return true;
  } catch (e) {
    toast('error', `Помилка: ${e.message}`);
    return false;
  }
}

// ════════════════════════════════════════
// Navigation
// ════════════════════════════════════════
function showPage(page) {
  document
    .querySelectorAll('.nav-item, .nav-pill')
    .forEach((n) => n.classList.remove('active'));

  const el = document.getElementById(`nav-${page}`);
  if (el) el.classList.add('active');

  const pill = document.getElementById(
    `pill-${page === 'modules' || page === 'topics' || page === 'lessons' ? 'modules' : page}`,
  );

  if (pill) pill.classList.add('active');

  const pages = {
    dashboard: renderDashboard,
    modules: renderModules,
    topics: renderTopics,
    lessons: renderLessons,
    users: renderUsers,
    config: renderConfig,
  };

  const main = document.getElementById('mainArea');

  if (pages[page]) pages[page](main);
}

// ════════════════════════════════════════
// Helpers
// ════════════════════════════════════════
function toast(type, msg) {
  const t = document.getElementById('toast');

  document.getElementById('toastMsg').textContent = msg;
  document.getElementById('toastIcon').innerHTML =
    type === 'error' ? '❌' : type === 'ok' ? '✅' : '⚠️';

  t.className = 'toast';

  setTimeout(() => {
    t.className = 'toast hide';
  }, 3000);
}

function openModal(html) {
  document.getElementById('modalContainer').innerHTML =
    `<div class="modal-overlay" onclick="if(event.target===this)closeModal()">${html}</div>`;
}

function closeModal() {
  document.getElementById('modalContainer').innerHTML = '';
}

function noDbMsg() {
  return `<div class="empty">
    <div class="empty-icon">🔌</div>
    <div class="empty-text">Підключіть Firebase в налаштуваннях</div>
  </div>`;
}

function gv(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}

function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escAttr(s) {
  return escHtml(s).replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function normalizeFour(arr) {
  const out = Array.isArray(arr) ? arr.slice(0, 4) : [];

  while (out.length < 4) out.push('');

  return out;
}
// ════════════════════════════════════════
// Config
// ════════════════════════════════════════
function renderConfig(main) {
  const cfg = JSON.parse(localStorage.getItem('wg_firebase_config') || '{}');

  const keys = [
    'apiKey',
    'authDomain',
    'projectId',
    'storageBucket',
    'messagingSenderId',
    'appId',
  ];

  const fields = keys
    .map(
      (k) => `
        <div class="form-group">
          <label class="form-label">${k}</label>
          <input class="form-input" id="cfg_${k}" value="${escAttr(cfg[k] || '')}">
        </div>
      `,
    )
    .join('');

  main.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title">Налаштування</div>
        <div class="page-sub">Firebase та зʼєднання</div>
      </div>
    </div>

    <div class="cfg-card">
      <div class="card-title">Firebase Config</div>
      <div class="grid2" style="margin-bottom:18px">${fields}</div>
      <button class="btn btn-primary" onclick="saveConfig()">
        ${ICONS.check} Зберегти та підключити
      </button>
    </div>
  `;
}

function saveConfig() {
  const keys = [
    'apiKey',
    'authDomain',
    'projectId',
    'storageBucket',
    'messagingSenderId',
    'appId',
  ];

  const cfg = {};
  let ok = true;

  keys.forEach((k) => {
    const v = gv(`cfg_${k}`);
    if (!v) ok = false;
    cfg[k] = v;
  });

  if (!ok) {
    toast('warn', 'Заповніть всі поля');
    return;
  }

  if (initFirebase(cfg)) toast('ok', 'Firebase підключено');
}

// ════════════════════════════════════════
// Dashboard
// ════════════════════════════════════════
function renderDashboard(main) {
  if (!db) {
    main.innerHTML = noDbMsg();
    return;
  }

  main.innerHTML = '<div class="loader"><div class="spinner"></div></div>';

  Promise.all([db.collection('modules').get(), db.collection('users').get()])
    .then(([modulesSnap, usersSnap]) => {
      const modCount = modulesSnap.size;
      const userCount = usersSnap.size;

      main.innerHTML = `
        <div class="page-header">
          <div>
            <div class="page-title">Дашборд</div>
            <div class="page-sub">Огляд платформи WebGuide</div>
          </div>
        </div>

        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon-wrap purple">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
              </svg>
            </div>
            <div class="stat-num">${modCount}</div>
            <div class="stat-label">Модулів курсу</div>
          </div>

          <div class="stat-card">
            <div class="stat-icon-wrap blue">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
            </div>
            <div class="stat-num">${userCount}</div>
            <div class="stat-label">Користувачів</div>
          </div>
        </div>
      `;
    })
    .catch((e) => {
      main.innerHTML = `<div class="empty"><div class="empty-text">Помилка: ${e.message}</div></div>`;
    });
}

// ════════════════════════════════════════
// Users
// ════════════════════════════════════════
function renderUsers(main) {
  if (!db) {
    main.innerHTML = noDbMsg();
    return;
  }

  main.innerHTML = '<div class="loader"><div class="spinner"></div></div>';

  db.collection('users')
    .limit(50)
    .get()
    .then((snap) => {
      const rows = snap.docs
        .map((d) => {
          const u = d.data();

          return `
            <tr>
              <td class="mono" style="font-size:11px;color:var(--text3)">
                ${d.id.substring(0, 12)}…
              </td>
              <td class="td-main">${escHtml(u.name || '—')}</td>
              <td>${escHtml(u.email || '—')}</td>
            </tr>
          `;
        })
        .join('');

      main.innerHTML = `
        <div class="page-header">
          <div>
            <div class="page-title">Користувачі</div>
            <div class="page-sub">Акаунти платформи (${snap.size})</div>
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Імʼя</th>
                <th>Email</th>
              </tr>
            </thead>
            <tbody>
              ${
                rows ||
                '<tr><td colspan="3" style="text-align:center;padding:32px;color:var(--text3)">Немає користувачів</td></tr>'
              }
            </tbody>
          </table>
        </div>
      `;
    })
    .catch((e) => toast('error', e.message));
}

// ════════════════════════════════════════
// Modules
// ════════════════════════════════════════
function renderModules(main) {
  if (!db) {
    main.innerHTML = noDbMsg();
    return;
  }

  main.innerHTML = '<div class="loader"><div class="spinner"></div></div>';

  db.collection('modules')
    .orderBy('order')
    .get()
    .then((snap) => {
      const cards = snap.docs
        .map((d) => {
          const m = d.data();
          const img = m.imageUrl ? `<img src="${m.imageUrl}">` : '🖼️';

          return `
            <div class="module-card" onclick="selectModule('${d.id}')">
              <div class="mod-icon-wrap" style="background:${m.bgLight};color:${m.color}">
                ${img}
              </div>

              <div class="mod-name">${escHtml(m.title_uk)}</div>
              <div class="mod-meta">${m.lessonCount || 0} уроків</div>

              <div class="mod-footer">
                <div
                  class="badge"
                  style="
                    background:${hexToRgba(m.levelColor || m.color || '#7c6ef5', 0.16)};
                    color:${m.levelColor || m.color || '#7c6ef5'};
                    border:1px solid ${hexToRgba(m.levelColor || m.color || '#7c6ef5', 0.28)}
                  "
                >
                  ${m.level || 'beginner'}
                </div>

                <div class="mod-actions">
                  <button
                    class="btn-icon"
                    onclick="event.stopPropagation();openEditModule('${d.id}','${encodeURIComponent(JSON.stringify(m))}')"
                  >
                    ${ICONS.edit}
                  </button>

                  <button
                    class="btn-icon"
                    onclick="event.stopPropagation();deleteModule('${d.id}')"
                  >
                    ${ICONS.trash}
                  </button>
                </div>
              </div>
            </div>
          `;
        })
        .join('');

      main.innerHTML = `
        <div class="page-header">
          <div>
            <div class="page-title">Модулі курсу</div>
            <div class="page-sub">${snap.size} модулів</div>
          </div>

          <button class="btn btn-primary" onclick="openAddModule()">
            ${ICONS.plus} Новий модуль
          </button>
        </div>

        <div class="module-grid">
          ${
            cards ||
            '<div class="empty"><div class="empty-icon">📦</div><div class="empty-text">Немає модулів</div></div>'
          }
        </div>
      `;
    })
    .catch((e) => toast('error', e.message));
}

function selectModule(id) {
  selectedModule = id;
  showPage('topics');
}

function openAddModule() {
  openModal(moduleFormModal(null, null));
}

function openEditModule(id, ds) {
  openModal(moduleFormModal(id, JSON.parse(decodeURIComponent(ds))));
}

function hexToRgba(hex, alpha = 0.14) {
  const clean = String(hex || '')
    .replace('#', '')
    .trim();

  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `rgba(124, 110, 245, ${alpha})`;
  }

  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);

  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function syncColorInput(textId, pickerId) {
  const text = document.getElementById(textId);
  const picker = document.getElementById(pickerId);

  if (!text || !picker) return;

  const value = text.value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(value)) picker.value = value;

  updateModPreview();
}

function setColorFromPicker(textId, pickerId) {
  const text = document.getElementById(textId);
  const picker = document.getElementById(pickerId);

  if (!text || !picker) return;

  text.value = picker.value;
  updateModPreview();
}

function updateFileLabel(input) {
  const label = document.getElementById('mod_file_name');
  if (!label) return;

  label.textContent = input?.files?.[0]?.name || 'Файл не вибрано';
}
function moduleFormModal(id, data) {
  const lv = data?.level || 'beginner';
  const curColor = data?.color || '#7c6ef5';
  const curBg = data?.bgLight || '#f5f5ff';
  const levelColor = data?.levelColor || curColor;
  const curImg = data?.imageUrl || '';
  const projects = Number(data?.projectCount || 0);
  const topics = Number(data?.topicCount || 0);

  const levelOptions = ['beginner', 'intermediate', 'advanced']
    .map(
      (v) =>
        `<option value="${v}" ${lv === v ? 'selected' : ''}>${v.charAt(0).toUpperCase() + v.slice(1)}</option>`,
    )
    .join('');

  const displayLevel =
    {
      beginner: 'Beginner',
      intermediate: 'Intermediate',
      advanced: 'Advanced',
    }[lv] || 'Beginner';

  return `
    <div class="modal" style="max-width:900px">
      <div class="modal-title">${id ? 'Редагувати модуль' : 'Новий модуль'}</div>

      <div class="grid2">
        <div>
          <div class="form-group" style="margin-bottom:12px">
            <label class="form-label">Назва (UA) — велика назва на картці</label>
            <input
              class="form-input"
              id="mod_title_uk"
              value="${escAttr(data?.title_uk || '')}"
              oninput="updateModPreview()"
            >
          </div>

          <div class="form-group" style="margin-bottom:12px">
            <label class="form-label">Title (EN)</label>
            <input
              class="form-input"
              id="mod_title_en"
              value="${escAttr(data?.title_en || '')}"
            >
          </div>

          <div class="form-group" style="margin-bottom:12px">
            <label class="form-label">Опис (UA) — текст на картці</label>
            <textarea
              class="form-textarea"
              id="mod_desc_uk"
              oninput="updateModPreview()"
            >${escHtml(data?.description_uk || '')}</textarea>
          </div>

          <div class="form-group" style="margin-bottom:12px">
            <label class="form-label">Description (EN)</label>
            <textarea class="form-textarea" id="mod_desc_en">${escHtml(data?.description_en || '')}</textarea>
          </div>

          <div class="grid2" style="margin-bottom:12px">
            <div class="form-group">
              <label class="form-label">Порядок відображення</label>
              <input
                class="form-input"
                type="number"
                id="mod_order"
                value="${data?.order || 1}"
              >
            </div>

            <div class="form-group">
              <label class="form-label">Рівень</label>
              <select
                class="form-select"
                id="mod_level"
                onchange="updateModPreview()"
              >
                ${levelOptions}
              </select>
            </div>
          </div>

          <div class="auto-count-note">
            <span>📚</span>
            <span>
              Теми, уроки та міні-проєкти рахуються автоматично.
              Зараз: <strong>${topics}</strong> тем,
              <strong>${data?.lessonCount || 0}</strong> уроків,
              <strong id="mod_auto_project_count">${projects}</strong> міні-проєктів
            </span>
          </div>
        </div>

        <div>
          <div class="form-group" style="margin-bottom:12px">
            <label class="form-label">📸 Зображення модуля</label>

            <div class="file-upload">
              <input
                type="file"
                id="mod_image_file"
                accept="image/*"
                onchange="updateFileLabel(this);previewModImage(this)"
              >

              <label class="file-upload-btn" for="mod_image_file">
                ${ICONS.plus} Вибрати файл
              </label>

              <span class="file-upload-name" id="mod_file_name">
                Файл не вибрано
              </span>
            </div>

            <input type="hidden" id="mod_imageUrl" value="${escAttr(curImg)}">
          </div>

          <div class="grid2" style="margin-bottom:12px">
            <div class="form-group">
              <label class="form-label">🎨 Колір тексту/акценту</label>

              <div class="color-control">
                <input
                  type="color"
                  id="mod_color_picker"
                  value="${curColor}"
                  onchange="setColorFromPicker('mod_color','mod_color_picker')"
                >

                <input
                  class="form-input"
                  id="mod_color"
                  value="${curColor}"
                  oninput="syncColorInput('mod_color','mod_color_picker')"
                  placeholder="#7c6ef5"
                >
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">🖼️ Фон картки</label>

              <div class="color-control">
                <input
                  type="color"
                  id="mod_bglight_picker"
                  value="${curBg}"
                  onchange="setColorFromPicker('mod_bglight','mod_bglight_picker')"
                >

                <input
                  class="form-input"
                  id="mod_bglight"
                  value="${curBg}"
                  oninput="syncColorInput('mod_bglight','mod_bglight_picker')"
                  placeholder="#f0effd"
                >
              </div>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:12px">
            <label class="form-label">🏷️ Колір бейджа рівня</label>

            <div class="color-control">
              <input
                type="color"
                id="mod_level_color_picker"
                value="${levelColor}"
                onchange="setColorFromPicker('mod_level_color','mod_level_color_picker')"
              >

              <input
                class="form-input"
                id="mod_level_color"
                value="${levelColor}"
                oninput="syncColorInput('mod_level_color','mod_level_color_picker')"
                placeholder="#7c6ef5"
              >
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
            <div class="form-label" style="margin:0">
              Превʼю картки у застосунку
            </div>

            <span style="font-size:10px;color:var(--text3);font-style:italic">
              оновлюється в реальному часі
            </span>
          </div>

          <div
            id="modCardPreview"
            style="
              background:#FFFFFF;
              border-radius:20px;
              overflow:hidden;
              box-shadow:0 3px 14px rgba(0,0,0,0.10);
              padding:6px;
              padding-bottom:12px;
            "
          >
            <div
              id="mprevInner"
              style="
                background:${curBg};
                border-radius:14px;
                padding:14px;
                position:relative;
              "
            >
              <div style="display:flex;align-items:flex-start;gap:8px;margin-bottom:10px">
                <div style="flex:1">
                  <div
                    id="mprevBadge"
                    style="
                      display:inline-block;
                      background:${hexToRgba(levelColor, 0.16)};
                      border:1px solid ${hexToRgba(levelColor, 0.28)};
                      border-radius:20px;
                      padding:3px 10px;
                      font-size:10px;
                      font-weight:700;
                      color:${levelColor};
                      margin-bottom:8px;
                    "
                  >
                    ${displayLevel}
                  </div>

                  <div
                    id="mprevTitle"
                    style="
                      font-size:20px;
                      font-weight:700;
                      color:${curColor};
                      margin-bottom:5px;
                      line-height:1.2;
                    "
                  >
                    ${escHtml(data?.title_uk || 'Назва модуля')}
                  </div>

                  <div
                    id="mprevDesc"
                    style="
                      font-size:11px;
                      color:#6B7280;
                      line-height:1.5;
                    "
                  >
                    ${escHtml(data?.description_uk || 'Опис модуля...')}
                  </div>
                </div>

                <div
                  id="mprevImgWrap"
                  style="
                    width:90px;
                    height:90px;
                    flex-shrink:0;
                    margin-top:-4px;
                  "
                >
                  ${
                    curImg
                      ? `<img id="mprevImg" src="${curImg}" style="width:90px;height:90px;object-fit:contain">`
                      : `<div id="mprevImg" style="width:90px;height:90px;border-radius:12px;background:rgba(0,0,0,0.06);display:flex;align-items:center;justify-content:center;font-size:28px">🖼️</div>`
                  }
                </div>
              </div>

              <div
                style="
                  border-top:1px solid rgba(0,0,0,0.06);
                  padding-top:8px;
                  margin-bottom:10px;
                  display:flex;
                  align-items:center;
                  gap:6px;
                  font-size:10px;
                  color:#6B7280;
                "
              >
                <span>📋</span>
                <span id="mprevLessonCount">${data?.lessonCount || 0} уроків</span>
                <span style="color:#D1D5DB">·</span>
                <span>🏆</span>
                <span id="mprevProjectCount">${projects} міні-проєктів</span>
              </div>

              <div
                style="
                  display:flex;
                  justify-content:space-between;
                  margin-bottom:4px;
                  font-size:11px;
                "
              >
                <span style="color:#9CA3AF">Прогрес</span>

                <span
                  style="color:${curColor};font-weight:600"
                  id="mprevColor0"
                >
                  —
                </span>
              </div>

              <div
                style="
                  height:5px;
                  background:rgba(0,0,0,0.08);
                  border-radius:3px;
                  overflow:hidden;
                "
              >
                <div
                  id="mprevBar"
                  style="
                    height:5px;
                    width:1.5%;
                    border-radius:3px;
                    background:${curColor};
                  "
                ></div>
              </div>
            </div>

            <div
              style="
                display:flex;
                justify-content:space-between;
                align-items:center;
                padding:8px 6px 0;
              "
            >
              <span style="font-size:11px;color:#9CA3AF">
                Теми:
                <span
                  id="mprevTopicCount"
                  style="font-weight:600;color:#0F141E"
                >
                  ${topics}
                </span>
              </span>

              <div
                id="mprevBtn"
                style="
                  background:${curColor};
                  border-radius:20px;
                  padding:8px 16px;
                  font-size:12px;
                  font-weight:600;
                  color:#fff;
                  display:inline-flex;
                  align-items:center;
                  gap:6px;
                "
              >
                Почати →
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="closeModal()">
          Скасувати
        </button>

        <button
          class="btn btn-primary"
          onclick="saveModule('${id || ''}', ${JSON.stringify(data ? data.lessonCount || 0 : 0)})"
        >
          ${ICONS.check} Зберегти модуль
        </button>
      </div>
    </div>
  `;
}

function updateModPreview() {
  const color = gv('mod_color') || '#7c6ef5';
  const bgLight = gv('mod_bglight') || '#f5f5ff';
  const levelColor = gv('mod_level_color') || color;
  const title = gv('mod_title_uk') || 'Назва модуля';
  const desc = gv('mod_desc_uk') || 'Опис модуля...';
  const projects =
    document.getElementById('mod_auto_project_count')?.textContent || '0';
  const levelEl = document.getElementById('mod_level');

  const levelMap = {
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced',
  };

  const level = levelEl ? levelMap[levelEl.value] || 'Beginner' : 'Beginner';

  const inner = document.getElementById('mprevInner');
  const badge = document.getElementById('mprevBadge');
  const titleEl = document.getElementById('mprevTitle');
  const descEl = document.getElementById('mprevDesc');
  const btnEl = document.getElementById('mprevBtn');
  const barEl = document.getElementById('mprevBar');
  const projectEl = document.getElementById('mprevProjectCount');

  if (inner) inner.style.background = bgLight;

  if (badge) {
    badge.textContent = level;
    badge.style.color = levelColor;
    badge.style.background = hexToRgba(levelColor, 0.16);
    badge.style.borderColor = hexToRgba(levelColor, 0.28);
  }

  if (titleEl) {
    titleEl.textContent = title;
    titleEl.style.color = color;
  }

  if (descEl) descEl.textContent = desc;
  if (btnEl) btnEl.style.background = color;
  if (barEl) barEl.style.background = color;

  if (projectEl) {
    projectEl.textContent = `${projects} міні-проєктів`;
  }

  const colorSpan = document.getElementById('mprevColor0');
  if (colorSpan) colorSpan.style.color = color;
}

function previewModImage(input) {
  if (!input.files || !input.files[0]) return;

  const file = input.files[0];
  updateFileLabel(input);

  if (file.size > 5 * 1024 * 1024) {
    toast('warn', 'Файл занадто великий (макс. 5MB)');
    input.value = '';
    updateFileLabel(input);
    return;
  }

  const reader = new FileReader();

  reader.onload = (e) => {
    const originalBase64 = e.target.result;
    const img = new Image();

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const MAX = 300;

      let w = img.width;
      let h = img.height;

      if (w > MAX || h > MAX) {
        if (w > h) {
          h = Math.round((h * MAX) / w);
          w = MAX;
        } else {
          w = Math.round((w * MAX) / h);
          h = MAX;
        }
      }

      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);

      const compressed = canvas.toDataURL('image/png', 0.85);

      const urlInput = document.getElementById('mod_imageUrl');
      if (urlInput) urlInput.value = compressed;

      const wrap = document.getElementById('mprevImgWrap');

      if (wrap) {
        wrap.innerHTML = `<img id="mprevImg" src="${compressed}" style="width:90px;height:90px;object-fit:contain">`;
      }

      toast('ok', 'Зображення готове');
    };

    img.src = originalBase64;
  };

  reader.readAsDataURL(file);
}

// ════════════════════════════════════════
// Counters
// ════════════════════════════════════════
async function getModuleCounters(moduleId) {
  if (!db || !moduleId) {
    return {
      topicCount: 0,
      lessonCount: 0,
      projectCount: 0,
    };
  }

  const topicsSnap = await db
    .collection('modules')
    .doc(moduleId)
    .collection('topics')
    .get();

  const topicCount = topicsSnap.size;
  let lessonCount = 0;
  let projectCount = 0;

  for (const topicDoc of topicsSnap.docs) {
    const topic = topicDoc.data();

    if (topic?.isProject === true) {
      projectCount += 1;
    }

    const lessonsSnap = await db
      .collection('modules')
      .doc(moduleId)
      .collection('topics')
      .doc(topicDoc.id)
      .collection('lessons')
      .get();

    lessonCount += lessonsSnap.size;
  }

  return {
    topicCount,
    lessonCount,
    projectCount,
  };
}

async function recalcModuleCounters(moduleId) {
  if (!db || !moduleId) return;

  const counters = await getModuleCounters(moduleId);

  await db.collection('modules').doc(moduleId).set(
    {
      topicCount: counters.topicCount,
      lessonCount: counters.lessonCount,
      projectCount: counters.projectCount,
    },
    { merge: true },
  );
}

async function saveModule(id, existingLessonCount) {
  const title_uk = gv('mod_title_uk');

  if (!title_uk) {
    toast('warn', 'Введіть назву UA');
    return;
  }

  const data = {
    title_uk,
    title_en: gv('mod_title_en'),
    description_uk: gv('mod_desc_uk'),
    description_en: gv('mod_desc_en'),
    color: gv('mod_color'),
    bgLight: gv('mod_bglight'),
    levelColor: gv('mod_level_color') || gv('mod_color'),
    order: parseInt(gv('mod_order'), 10) || 1,
    level: document.getElementById('mod_level').value || 'beginner',
    imageUrl: document.getElementById('mod_imageUrl').value,
  };

  if (id) {
    try {
      const counters = await getModuleCounters(id);

      data.topicCount = counters.topicCount;
      data.lessonCount = counters.lessonCount;
      data.projectCount = counters.projectCount;
    } catch {
      data.topicCount = 0;
      data.lessonCount =
        typeof existingLessonCount === 'number' ? existingLessonCount : 0;
      data.projectCount = 0;
    }
  } else {
    data.topicCount = 0;
    data.lessonCount = 0;
    data.projectCount = 0;
  }

  const fileInput = document.getElementById('mod_image_file');

  if (fileInput?.files.length > 0) {
    const base64 = document.getElementById('mod_imageUrl').value;

    if (!base64 || !base64.startsWith('data:')) {
      const file = fileInput.files[0];
      const reader = new FileReader();

      reader.onload = (e) => {
        const img = new Image();

        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX = 300;

          let w = img.width;
          let h = img.height;

          if (w > MAX || h > MAX) {
            if (w > h) {
              h = Math.round((h * MAX) / w);
              w = MAX;
            } else {
              w = Math.round((w * MAX) / h);
              h = MAX;
            }
          }

          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);

          data.imageUrl = canvas.toDataURL('image/png', 0.85);
          finishSavingModule(id, data);
        };

        img.src = e.target.result;
      };

      reader.readAsDataURL(file);
      return;
    }

    data.imageUrl = base64;
  }

  finishSavingModule(id, data);
}

function finishSavingModule(id, data) {
  const ref = db.collection('modules');
  const savePromise = id ? ref.doc(id).update(data) : ref.add(data);

  savePromise
    .then(() => {
      toast('ok', id ? 'Збережено' : 'Модуль створено');
      closeModal();
      showPage('modules');
    })
    .catch((e) => toast('error', e.message));
}

function deleteModule(id) {
  if (!confirm('Видалити модуль?')) return;

  db.collection('modules')
    .doc(id)
    .delete()
    .then(() => {
      toast('ok', 'Видалено');
      showPage('modules');
    })
    .catch((e) => toast('error', e.message));
}
// ════════════════════════════════════════
// Topics
// ════════════════════════════════════════
function renderTopics(main) {
  if (!db) {
    main.innerHTML = noDbMsg();
    return;
  }

  main.innerHTML = '<div class="loader"><div class="spinner"></div></div>';

  let modulesData = [];

  db.collection('modules')
    .orderBy('order')
    .get()
    .then((snap) => {
      modulesData = snap.docs.map((d) => ({
        id: d.id,
        title: d.data().title_uk,
      }));

      if (!selectedModule && modulesData.length > 0) {
        selectedModule = modulesData[0].id;
      }

      if (!selectedModule) {
        main.innerHTML =
          '<div class="empty"><div class="empty-icon">📚</div><div class="empty-text">Створіть модуль спочатку</div></div>';
        throw new Error('stop');
      }

      return db
        .collection('modules')
        .doc(selectedModule)
        .collection('topics')
        .orderBy('order')
        .get();
    })
    .then((snap) => {
      const moduleOptions = modulesData
        .map(
          (m) =>
            `<option value="${m.id}" ${m.id === selectedModule ? 'selected' : ''}>${escHtml(m.title)}</option>`,
        )
        .join('');

      let index = 1;

      const items = snap.docs
        .map((d) => {
          const topic = d.data();

          return `
            <div class="topic-item" onclick="selectedTopic='${d.id}';showPage('lessons')">
              <div class="item-num">${topic.isProject ? '🏆' : index++}</div>

              <div>
                <div class="item-title">${escHtml(topic.title_uk)}</div>
                <div class="item-sub">${escHtml(topic.subtitle_uk || '')}</div>
              </div>

              <div class="item-actions">
                <button
                  class="btn-icon"
                  onclick="event.stopPropagation();openEditTopic('${d.id}','${encodeURIComponent(JSON.stringify(topic))}')"
                >
                  ${ICONS.edit}
                </button>

                <button
                  class="btn-icon"
                  onclick="event.stopPropagation();deleteTopic('${d.id}')"
                >
                  ${ICONS.trash}
                </button>
              </div>
            </div>
          `;
        })
        .join('');

      main.innerHTML = `
        <div class="page-header">
          <div>
            <div class="page-title">Теми</div>
            <div class="page-sub">${snap.size} тем у модулі</div>
          </div>

          <div class="header-actions">
            <select
              class="form-select"
              style="width:200px"
              onchange="selectedModule=this.value;selectedTopic=null;showPage('topics')"
            >
              ${moduleOptions}
            </select>

            <button class="btn btn-primary" onclick="openAddTopic()">
              ${ICONS.plus} Додати тему
            </button>
          </div>
        </div>

        <div class="item-list">
          ${
            items ||
            '<div class="empty"><div class="empty-icon">📋</div><div class="empty-text">Немає тем</div></div>'
          }
        </div>
      `;
    })
    .catch((e) => {
      if (e.message !== 'stop') toast('error', e.message);
    });
}

function openAddTopic() {
  openModal(topicFormModal(null, null));
}

function openEditTopic(id, ds) {
  openModal(topicFormModal(id, JSON.parse(decodeURIComponent(ds))));
}

function topicFormModal(id, data) {
  return `
    <div class="modal">
      <div class="modal-title">${id ? 'Редагувати тему' : 'Нова тема'}</div>

      <div class="grid2">
        <div class="form-group">
          <label class="form-label">Назва (UA)</label>
          <input
            class="form-input"
            id="top_title_uk"
            value="${escAttr(data?.title_uk || '')}"
          >
        </div>

        <div class="form-group">
          <label class="form-label">Title (EN)</label>
          <input
            class="form-input"
            id="top_title_en"
            value="${escAttr(data?.title_en || '')}"
          >
        </div>

        <div class="form-group">
          <label class="form-label">Підзаголовок (UA)</label>
          <input
            class="form-input"
            id="top_sub_uk"
            value="${escAttr(data?.subtitle_uk || '')}"
          >
        </div>

        <div class="form-group">
          <label class="form-label">Subtitle (EN)</label>
          <input
            class="form-input"
            id="top_sub_en"
            value="${escAttr(data?.subtitle_en || '')}"
          >
        </div>

        <div class="form-group">
          <label class="form-label">Порядок</label>
          <input
            class="form-input"
            type="number"
            id="top_order"
            value="${data?.order || 1}"
          >
        </div>

        <div class="form-group" style="justify-content:flex-end">
          <label style="display:flex;align-items:center;gap:8px;margin-top:22px;cursor:pointer">
            <input
              type="checkbox"
              id="top_project"
              ${data?.isProject ? 'checked' : ''}
            >
            Фінальний проєкт 🏆
          </label>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="closeModal()">
          Скасувати
        </button>

        <button class="btn btn-primary" onclick="saveTopic('${id || ''}')">
          ${ICONS.check} Зберегти
        </button>
      </div>
    </div>
  `;
}

function saveTopic(id) {
  if (!selectedModule) {
    toast('error', 'Виберіть модуль');
    return;
  }

  const data = {
    title_uk: gv('top_title_uk'),
    title_en: gv('top_title_en'),
    subtitle_uk: gv('top_sub_uk'),
    subtitle_en: gv('top_sub_en'),
    order: parseInt(gv('top_order'), 10) || 1,
    isProject: document.getElementById('top_project')?.checked || false,
  };

  const ref = db.collection('modules').doc(selectedModule).collection('topics');
  const savePromise = id
    ? ref.doc(id).set(data, { merge: true })
    : ref.add(data);

  savePromise
    .then(async () => {
      await recalcModuleCounters(selectedModule);

      toast('ok', id ? 'Збережено' : 'Тему створено');
      closeModal();
      showPage('topics');
    })
    .catch((e) => toast('error', e.message));
}

function deleteTopic(id) {
  if (!confirm('Видалити тему?')) return;

  db.collection('modules')
    .doc(selectedModule)
    .collection('topics')
    .doc(id)
    .delete()
    .then(async () => {
      await recalcModuleCounters(selectedModule);

      toast('ok', 'Видалено');
      showPage('topics');
    })
    .catch((e) => toast('error', e.message));
}

// ════════════════════════════════════════
// Lessons
// ════════════════════════════════════════
function renderLessons(main) {
  if (!db) {
    main.innerHTML = noDbMsg();
    return;
  }

  main.innerHTML = '<div class="loader"><div class="spinner"></div></div>';

  let modulesData = [];
  let topicsData = [];

  db.collection('modules')
    .orderBy('order')
    .get()
    .then((modulesSnap) => {
      modulesData = modulesSnap.docs.map((d) => ({
        id: d.id,
        title: d.data().title_uk,
      }));

      if (!selectedModule && modulesData.length > 0) {
        selectedModule = modulesData[0].id;
      }

      return db
        .collection('modules')
        .doc(selectedModule)
        .collection('topics')
        .orderBy('order')
        .get();
    })
    .then((topicsSnap) => {
      topicsData = topicsSnap.docs.map((d) => ({
        id: d.id,
        title: d.data().title_uk,
      }));

      if (!selectedTopic && topicsData.length > 0) {
        selectedTopic = topicsData[0].id;
      }

      if (!selectedTopic) return { empty: true };

      return db
        .collection('modules')
        .doc(selectedModule)
        .collection('topics')
        .doc(selectedTopic)
        .collection('lessons')
        .orderBy('order')
        .get();
    })
    .then((snap) => {
      if (snap?.empty === true) {
        main.innerHTML =
          '<div class="empty"><div class="empty-icon">📚</div><div class="empty-text">Створіть тему спочатку</div></div>';
        return;
      }

      const moduleOptions = modulesData
        .map(
          (m) =>
            `<option value="${m.id}" ${m.id === selectedModule ? 'selected' : ''}>${escHtml(m.title)}</option>`,
        )
        .join('');

      const topicOptions = topicsData
        .map(
          (topic) =>
            `<option value="${topic.id}" ${topic.id === selectedTopic ? 'selected' : ''}>${escHtml(topic.title)}</option>`,
        )
        .join('');

      let index = 1;

      const items = snap
        ? snap.docs
            .map((d) => {
              const lesson = d.data();
              const quizCount = Array.isArray(lesson.quiz)
                ? lesson.quiz.length
                : 0;

              return `
  <div class="lesson-item">
    <div class="item-num">${index++}</div>

    <div>
      <div class="item-title">${escHtml(lesson.title_uk)}</div>
      <div class="item-sub">
        ${quizCount > 0 ? `Тест: ${quizCount} питань` : 'Тест ще не додано'}
      </div>
    </div>

    <div class="item-actions">
      <button
        class="btn btn-sm btn-ghost"
        type="button"
        onclick="openLessonEditor('${d.id}', JSON.parse(decodeURIComponent('${encodeURIComponent(JSON.stringify(lesson))}')))"
      >
        ${ICONS.edit} Урок
      </button>

      <button
        class="btn btn-sm btn-ghost"
        type="button"
        onclick="openQuizEditor('${d.id}')"
      >
        ${ICONS.quiz} Тест
      </button>

      <button
        class="btn-icon"
        type="button"
        onclick="deleteLesson('${d.id}')"
      >
        ${ICONS.trash}
      </button>
    </div>
  </div>
`;
            })
            .join('')
        : '';

      main.innerHTML = `
        <div class="page-header">
          <div>
            <div class="page-title">Уроки</div>
            <div class="page-sub">${snap ? snap.size : 0} уроків</div>
          </div>

          <div class="header-actions">
            <select
              class="form-select"
              style="min-width:160px"
              onchange="selectedModule=this.value;selectedTopic=null;showPage('lessons')"
            >
              ${moduleOptions}
            </select>

            <select
              class="form-select"
              style="min-width:160px"
              onchange="selectedTopic=this.value;showPage('lessons')"
            >
              ${topicOptions}
            </select>
          </div>
        </div>

        <div>
          <button
            class="btn btn-primary"
            onclick="openAddLesson()"
          >
            ${ICONS.plus} Додати урок
          </button>
        </div>

        <div class="item-list">
          ${
            items ||
            '<div class="empty"><div class="empty-icon">🎬</div><div class="empty-text">Немає уроків</div></div>'
          }
        </div>
      `;
    })
    .catch((e) => toast('error', e.message));
}

function deleteLesson(id) {
  if (!confirm('Видалити урок?')) return;

  db.collection('modules')
    .doc(selectedModule)
    .collection('topics')
    .doc(selectedTopic)
    .collection('lessons')
    .doc(id)
    .delete()
    .then(async () => {
      await recalcModuleCounters(selectedModule);

      toast('ok', 'Видалено');
      showPage('lessons');
    })
    .catch((e) => toast('error', e.message));
}
// ════════════════════════════════════════
// Quiz Editor
// ════════════════════════════════════════
function openQuizEditor(lessonId) {
  if (!db) {
    toast('error', 'Підключіть Firebase');
    return;
  }

  if (!selectedModule || !selectedTopic || !lessonId) {
    toast('error', 'Виберіть модуль, тему та урок');
    return;
  }

  db.collection('modules')
    .doc(selectedModule)
    .collection('topics')
    .doc(selectedTopic)
    .collection('lessons')
    .doc(lessonId)
    .get()
    .then((snap) => {
      if (!snap.exists) {
        toast('error', 'Урок не знайдено');
        return;
      }

      const lesson = snap.data() || {};
      openModal(quizEditorModal(lessonId, lesson));
    })
    .catch((e) => toast('error', e.message));
}

function quizEditorModal(lessonId, lesson) {
  const quiz = Array.isArray(lesson.quiz) ? lesson.quiz : [];

  const sections = Array.isArray(lesson.sections)
    ? lesson.sections
        .map((s) => s.sectionTitle_uk || s.sectionTitle_en || '')
        .filter(Boolean)
    : [];

  const sectionOptions = sections
    .map((s) => `<option value="${escAttr(s)}"></option>`)
    .join('');

  const rows = quiz.map((q, i) => quizQuestionHtml(q, i)).join('');

  return `
    <div class="modal quiz-modal">
      <div class="modal-title">
        Тест до уроку: ${escHtml(lesson.title_uk || lesson.title_en || '')}
      </div>

      <input type="hidden" id="quiz_lesson_id" value="${escAttr(lessonId)}">

      <datalist id="quiz_sections">
        ${sectionOptions}
      </datalist>

      <div class="quiz-help">
        Для кожного питання заповни: питання UA/EN, переформульоване питання UA/EN,
        4 варіанти UA/EN, 4 переформульовані варіанти UA/EN і правильну відповідь.
        Також можна імпортувати готові питання через JSON-файл або вставити JSON-код вручну.
      </div>

      <div id="quizQuestionsList">
        ${rows || ''}
      </div>

      <div class="quiz-import-row">
        <button class="btn btn-ghost" type="button" onclick="addQuizQuestion()">
          ${ICONS.plus} Додати питання вручну
        </button>

        <input
          type="file"
          id="quiz_json_file"
          accept=".json,application/json"
          style="display:none"
          onchange="importQuizFromJsonFile(this)"
        >

        <button
          class="btn btn-ghost"
          type="button"
          onclick="document.getElementById('quiz_json_file').click()"
        >
          ${ICONS.upload} Імпорт JSON
        </button>

        <button
          class="btn btn-ghost"
          type="button"
          onclick="showQuizJsonPasteModal('${escAttr(lessonId)}')"
        >
          ${ICONS.code} Вставити JSON
        </button>

        <button
          class="btn btn-ghost"
          type="button"
          onclick="showQuizJsonExample()"
        >
          ${ICONS.file} Приклад JSON
        </button>
      </div>

      <div class="modal-footer">
        <button class="btn btn-ghost" type="button" onclick="closeModal()">
          Скасувати
        </button>

        <button class="btn btn-primary" type="button" onclick="saveQuizEditor()">
          ${ICONS.check} Зберегти тест
        </button>
      </div>
    </div>
  `;
}

function quizQuestionHtml(q = {}, i = 0) {
  const optionsUk = normalizeFour(q.options_uk);
  const optionsEn = normalizeFour(q.options_en);

  const reUk = q.rephrased_uk || {};
  const reEn = q.rephrased_en || {};

  const reOptionsUk = normalizeFour(reUk.options);
  const reOptionsEn = normalizeFour(reEn.options);

  const letters = ['A', 'B', 'C', 'D'];
  const correct = Number.isInteger(Number(q.correct)) ? Number(q.correct) : 0;

  return `
    <div class="quiz-question-card" data-index="${i}">
      <div class="quiz-card-head">
        <div class="quiz-card-title">
          Питання <span class="quiz-num">${i + 1}</span>
        </div>

        <button class="btn btn-xs btn-danger" type="button" onclick="removeQuizQuestion(this)">
          ${ICONS.trash} Видалити
        </button>
      </div>

      <div class="form-group">
        <label class="form-label">Розділ / sectionTitle</label>
        <input
          class="form-input q_section"
          list="quiz_sections"
          value="${escAttr(q.sectionTitle || '')}"
          placeholder="Наприклад: HTML tags"
        >
      </div>

      <div class="grid2">
        <div class="form-group">
          <label class="form-label">Питання UA</label>
          <textarea class="form-textarea q_question_uk">${escHtml(q.question_uk || '')}</textarea>
        </div>

        <div class="form-group">
          <label class="form-label">Question EN</label>
          <textarea class="form-textarea q_question_en">${escHtml(q.question_en || '')}</textarea>
        </div>
      </div>

      <div class="quiz-subtitle">Варіанти відповідей</div>

      ${letters
        .map(
          (letter, idx) => `
            <div class="grid2 quiz-option-row">
              <div class="form-group">
                <label class="form-label">${letter} — варіант UA</label>
                <input class="form-input q_opt_uk" value="${escAttr(optionsUk[idx] || '')}">
              </div>

              <div class="form-group">
                <label class="form-label">${letter} — option EN</label>
                <input class="form-input q_opt_en" value="${escAttr(optionsEn[idx] || '')}">
              </div>
            </div>
          `,
        )
        .join('')}

      <div class="form-group">
        <label class="form-label">Правильна відповідь</label>

        <select class="form-select q_correct">
          ${letters
            .map(
              (letter, idx) => `
                <option value="${idx}" ${correct === idx ? 'selected' : ''}>
                  ${letter}
                </option>
              `,
            )
            .join('')}
        </select>
      </div>

      <div class="quiz-subtitle">
        Переформульоване питання, якщо відповідь неправильна
      </div>

      <div class="grid2">
        <div class="form-group">
          <label class="form-label">Переформульоване питання UA</label>
          <textarea class="form-textarea q_re_question_uk">${escHtml(reUk.question || '')}</textarea>
        </div>

        <div class="form-group">
          <label class="form-label">Rephrased question EN</label>
          <textarea class="form-textarea q_re_question_en">${escHtml(reEn.question || '')}</textarea>
        </div>
      </div>

      ${letters
        .map(
          (letter, idx) => `
            <div class="grid2 quiz-option-row">
              <div class="form-group">
                <label class="form-label">${letter} — переформульований варіант UA</label>
                <input class="form-input q_re_opt_uk" value="${escAttr(reOptionsUk[idx] || '')}">
              </div>

              <div class="form-group">
                <label class="form-label">${letter} — rephrased option EN</label>
                <input class="form-input q_re_opt_en" value="${escAttr(reOptionsEn[idx] || '')}">
              </div>
            </div>
          `,
        )
        .join('')}
    </div>
  `;
}

function addQuizQuestion() {
  const list = document.getElementById('quizQuestionsList');
  if (!list) return;

  const index = list.querySelectorAll('.quiz-question-card').length;

  list.insertAdjacentHTML('beforeend', quizQuestionHtml({}, index));
  renumberQuizQuestions();
}

function removeQuizQuestion(btn) {
  const card = btn.closest('.quiz-question-card');

  if (card) card.remove();

  renumberQuizQuestions();
}

function renumberQuizQuestions() {
  document.querySelectorAll('.quiz-question-card').forEach((card, i) => {
    card.dataset.index = String(i);

    const num = card.querySelector('.quiz-num');
    if (num) num.textContent = String(i + 1);
  });
}

function getInputValues(card, selector) {
  return Array.from(card.querySelectorAll(selector)).map((el) =>
    el.value.trim(),
  );
}

function getCardValue(card, selector) {
  const el = card.querySelector(selector);
  return el ? el.value.trim() : '';
}

function saveQuizEditor() {
  const lessonId = gv('quiz_lesson_id');
  const cards = Array.from(document.querySelectorAll('.quiz-question-card'));

  if (!db) {
    toast('error', 'Підключіть Firebase');
    return;
  }

  if (!selectedModule || !selectedTopic || !lessonId) {
    toast('error', 'Немає ID модуля, теми або уроку');
    return;
  }

  if (cards.length === 0 && !confirm('Зберегти урок без тесту?')) return;

  const quiz = [];

  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];

    const question_uk = getCardValue(card, '.q_question_uk');
    const question_en = getCardValue(card, '.q_question_en');

    const options_uk = getInputValues(card, '.q_opt_uk');
    const options_en = getInputValues(card, '.q_opt_en');

    const reQuestionUk = getCardValue(card, '.q_re_question_uk');
    const reQuestionEn = getCardValue(card, '.q_re_question_en');

    const reOptionsUk = getInputValues(card, '.q_re_opt_uk');
    const reOptionsEn = getInputValues(card, '.q_re_opt_en');

    const correct = parseInt(getCardValue(card, '.q_correct'), 10);
    const sectionTitle = getCardValue(card, '.q_section');

    const required = [
      question_uk,
      question_en,
      sectionTitle,
      ...options_uk,
      ...options_en,
      reQuestionUk,
      reQuestionEn,
      ...reOptionsUk,
      ...reOptionsEn,
    ];

    if (required.some((v) => !v)) {
      toast('warn', `Заповніть всі поля в питанні ${i + 1}`);
      return;
    }

    if (
      options_uk.length !== 4 ||
      options_en.length !== 4 ||
      reOptionsUk.length !== 4 ||
      reOptionsEn.length !== 4
    ) {
      toast('warn', `У питанні ${i + 1} має бути рівно 4 варіанти`);
      return;
    }

    if (!Number.isInteger(correct) || correct < 0 || correct > 3) {
      toast('warn', `Оберіть правильну відповідь у питанні ${i + 1}`);
      return;
    }

    quiz.push({
      question_uk,
      question_en,
      options_uk,
      options_en,
      correct,
      sectionTitle,
      rephrased_uk: {
        question: reQuestionUk,
        options: reOptionsUk,
      },
      rephrased_en: {
        question: reQuestionEn,
        options: reOptionsEn,
      },
    });
  }

  db.collection('modules')
    .doc(selectedModule)
    .collection('topics')
    .doc(selectedTopic)
    .collection('lessons')
    .doc(lessonId)
    .set({ quiz }, { merge: true })
    .then(() => {
      toast('ok', 'Тест збережено');
      closeModal();
      showPage('lessons');
    })
    .catch((e) => toast('error', e.message));
}

// ════════════════════════════════════════
// Quiz JSON Import
// ════════════════════════════════════════
function validateQuizQuestionFromJson(q, index) {
  const n = index + 1;

  if (!q || typeof q !== 'object') {
    throw new Error(`Питання ${n}: неправильний формат`);
  }

  if (!q.question_uk || !q.question_en) {
    throw new Error(`Питання ${n}: заповни question_uk і question_en`);
  }

  if (!Array.isArray(q.options_uk) || q.options_uk.length !== 4) {
    throw new Error(`Питання ${n}: options_uk має містити рівно 4 варіанти`);
  }

  if (!Array.isArray(q.options_en) || q.options_en.length !== 4) {
    throw new Error(`Питання ${n}: options_en має містити рівно 4 варіанти`);
  }

  if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct > 3) {
    throw new Error(`Питання ${n}: correct має бути 0, 1, 2 або 3`);
  }

  if (!q.sectionTitle) {
    throw new Error(`Питання ${n}: заповни sectionTitle`);
  }

  if (!q.rephrased_uk || !q.rephrased_uk.question) {
    throw new Error(`Питання ${n}: заповни rephrased_uk.question`);
  }

  if (
    !Array.isArray(q.rephrased_uk.options) ||
    q.rephrased_uk.options.length !== 4
  ) {
    throw new Error(
      `Питання ${n}: rephrased_uk.options має містити рівно 4 варіанти`,
    );
  }

  if (!q.rephrased_en || !q.rephrased_en.question) {
    throw new Error(`Питання ${n}: заповни rephrased_en.question`);
  }

  if (
    !Array.isArray(q.rephrased_en.options) ||
    q.rephrased_en.options.length !== 4
  ) {
    throw new Error(
      `Питання ${n}: rephrased_en.options має містити рівно 4 варіанти`,
    );
  }

  const cleaned = {
    question_uk: String(q.question_uk).trim(),
    question_en: String(q.question_en).trim(),
    options_uk: q.options_uk.map((v) => String(v).trim()),
    options_en: q.options_en.map((v) => String(v).trim()),
    correct: q.correct,
    sectionTitle: String(q.sectionTitle).trim(),
    rephrased_uk: {
      question: String(q.rephrased_uk.question).trim(),
      options: q.rephrased_uk.options.map((v) => String(v).trim()),
    },
    rephrased_en: {
      question: String(q.rephrased_en.question).trim(),
      options: q.rephrased_en.options.map((v) => String(v).trim()),
    },
  };

  const required = [
    cleaned.question_uk,
    cleaned.question_en,
    cleaned.sectionTitle,
    ...cleaned.options_uk,
    ...cleaned.options_en,
    cleaned.rephrased_uk.question,
    ...cleaned.rephrased_uk.options,
    cleaned.rephrased_en.question,
    ...cleaned.rephrased_en.options,
  ];

  if (required.some((v) => !v)) {
    throw new Error(`Питання ${n}: у JSON є порожні поля`);
  }

  return cleaned;
}

function parseQuizJsonText(text) {
  const parsed = JSON.parse(text);

  const rawQuiz = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed.quiz)
      ? parsed.quiz
      : null;

  if (!rawQuiz) {
    throw new Error(
      'JSON має бути масивом питань або обʼєктом { "quiz": [...] }',
    );
  }

  return rawQuiz.map((q, i) => validateQuizQuestionFromJson(q, i));
}

function renderImportedQuizToEditor(quiz) {
  const list = document.getElementById('quizQuestionsList');

  if (!list) {
    toast('error', 'Не знайдено список питань');
    return false;
  }

  if (
    list.querySelectorAll('.quiz-question-card').length > 0 &&
    !confirm('Замінити поточні питання питаннями з JSON?')
  ) {
    return false;
  }

  list.innerHTML = quiz.map((q, i) => quizQuestionHtml(q, i)).join('');
  renumberQuizQuestions();

  toast('ok', `Імпортовано питань: ${quiz.length}`);
  return true;
}

function importQuizFromJsonFile(input) {
  const file = input.files && input.files[0];

  if (!file) return;

  const reader = new FileReader();

  reader.onload = (e) => {
    try {
      const text = String(e.target.result || '');
      const quiz = parseQuizJsonText(text);

      renderImportedQuizToEditor(quiz);
    } catch (err) {
      toast('error', err.message || 'Помилка JSON');
    } finally {
      input.value = '';
    }
  };

  reader.onerror = () => {
    toast('error', 'Не вдалося прочитати файл');
    input.value = '';
  };

  reader.readAsText(file, 'UTF-8');
}

function showQuizJsonPasteModal(lessonId) {
  openModal(`
    <div class="modal quiz-json-paste-modal">
      <div class="modal-title">Вставити JSON код</div>

      <input type="hidden" id="quiz_paste_lesson_id" value="${escAttr(lessonId)}">

      <div class="quiz-help">
        Встав сюди JSON у форматі <strong>{ "quiz": [...] }</strong>.
        Після натискання “Зчитати JSON” питання автоматично зʼявляться у редакторі тесту.
      </div>

      <textarea
        class="form-textarea quiz-json-paste-textarea"
        id="quiz_json_paste_text"
        placeholder='Встав JSON код сюди'
      ></textarea>

      <div class="modal-footer">
        <button
          class="btn btn-ghost"
          type="button"
          onclick="openQuizEditor(gv('quiz_paste_lesson_id'))"
        >
          ${ICONS.close} Назад
        </button>

        <button
          class="btn btn-primary"
          type="button"
          onclick="importQuizFromPastedJson()"
        >
          ${ICONS.check} Зчитати JSON
        </button>
      </div>
    </div>
  `);
}

function importQuizFromPastedJson() {
  const text = gv('quiz_json_paste_text');
  const lessonId = gv('quiz_paste_lesson_id');

  if (!text) {
    toast('warn', 'Встав JSON код');
    return;
  }

  if (!lessonId) {
    toast('error', 'Не знайдено ID уроку');
    return;
  }

  let quiz;

  try {
    quiz = parseQuizJsonText(text);
  } catch (err) {
    toast('error', err.message || 'Помилка JSON');
    return;
  }

  if (!db || !selectedModule || !selectedTopic) {
    toast('error', 'Немає підключення або вибраного уроку');
    return;
  }

  db.collection('modules')
    .doc(selectedModule)
    .collection('topics')
    .doc(selectedTopic)
    .collection('lessons')
    .doc(lessonId)
    .get()
    .then((snap) => {
      if (!snap.exists) {
        toast('error', 'Урок не знайдено');
        return;
      }

      const lesson = snap.data() || {};

      openModal(quizEditorModal(lessonId, lesson));

      setTimeout(() => {
        renderImportedQuizToEditor(quiz);
      }, 0);
    })
    .catch((e) => toast('error', e.message));
}

// ════════════════════════════════════════
// Quiz JSON Example
// ════════════════════════════════════════
function getQuizJsonExampleText() {
  return `{
  "quiz": [
    {
      "question_uk": "Який тег використовується для створення головного заголовка на сторінці?",
      "question_en": "Which tag is used to create the main heading on a page?",
      "options_uk": [
        "<p>",
        "<h1>",
        "<div>",
        "<span>"
      ],
      "options_en": [
        "<p>",
        "<h1>",
        "<div>",
        "<span>"
      ],
      "correct": 1,
      "sectionTitle": "HTML заголовки",
      "rephrased_uk": {
        "question": "Який HTML-тег позначає найважливіший заголовок сторінки?",
        "options": [
          "<p>",
          "<h1>",
          "<div>",
          "<span>"
        ]
      },
      "rephrased_en": {
        "question": "Which HTML tag represents the most important heading on a page?",
        "options": [
          "<p>",
          "<h1>",
          "<div>",
          "<span>"
        ]
      }
    }
  ]
}`;
}

function showQuizJsonExample() {
  const example = getQuizJsonExampleText();

  openModal(`
    <div class="modal quiz-json-example-modal">
      <div class="modal-title">Приклад JSON для імпорту тесту</div>

      <div class="quiz-help">
        JSON-файл має містити обʼєкт <strong>{ "quiz": [...] }</strong>.
        У кожному питанні має бути рівно 4 варіанти відповіді.
        Поле <strong>correct</strong>: 0 = A, 1 = B, 2 = C, 3 = D.
      </div>

      <pre class="quiz-json-example-code"><code>${escHtml(example)}</code></pre>

      <div class="modal-footer">
        <button
          class="btn btn-ghost"
          type="button"
          onclick="copyQuizJsonExample()"
        >
          ${ICONS.copy} Скопіювати
        </button>

        <button
          class="btn btn-ghost"
          type="button"
          onclick="downloadQuizJsonExample()"
        >
          ${ICONS.download} Завантажити .json
        </button>

        <button
          class="btn btn-primary"
          type="button"
          onclick="closeModal()"
        >
          ${ICONS.check} Закрити
        </button>
      </div>
    </div>
  `);
}

function copyQuizJsonExample() {
  const text = getQuizJsonExampleText();

  navigator.clipboard
    .writeText(text)
    .then(() => toast('ok', 'JSON скопійовано'))
    .catch(() => toast('error', 'Не вдалося скопіювати'));
}

function downloadQuizJsonExample() {
  const text = getQuizJsonExampleText();
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = 'quiz-example.json';

  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);

  toast('ok', 'Приклад JSON завантажено');
}
