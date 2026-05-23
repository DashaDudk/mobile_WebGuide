/* ═══════════════════════════════════════════════════════════
   WebGuide Admin — Lesson Editor (Content + Practice)
   lesson-editor.js  ·  підключати після admin.js

   Публічні функції (викликаються з admin.js / HTML):
     openLessonEditor(lessonId, lessonData)   ← відкриває модалку
     openAddLesson()                          ← новий урок
   ═══════════════════════════════════════════════════════════ */

/* global db, selectedModule, selectedTopic,
          openModal, closeModal, toast,
          escHtml, escAttr, gv, ICONS,
          recalcModuleCounters, showPage */

// ══════════════════════════════════════════════════════════
// ENTRY POINTS
// ══════════════════════════════════════════════════════════
/* eslint-disable no-unused-vars */
/** Відкрити редактор існуючого уроку */
function openLessonEditor(lessonId, lessonData) {
  openModal(lessonEditorModal(lessonId, lessonData || {}));
  _updatePreview();
}

/** Відкрити редактор нового уроку */
function openAddLesson() {
  openModal(lessonEditorModal(null, {}));
  _updatePreview();
}

// ══════════════════════════════════════════════════════════
// MAIN MODAL
// ══════════════════════════════════════════════════════════
function lessonEditorModal(id, data) {
  const isEdit = !!id;
  const sections = Array.isArray(data.sections) ? data.sections : [];

  return `
    <div class="modal le-modal" style="max-width:1100px">
      <div class="modal-title">
        ${isEdit ? ICONS.edit + ' Редагувати урок' : ICONS.plus + ' Новий урок'}
      </div>

      <!-- TABS -->
      <div class="le-tabs">
        <button class="le-tab active" data-tab="le_info"    onclick="leTab(this,'le_info')">📝 Основне</button>
        <button class="le-tab"        data-tab="le_content" onclick="leTab(this,'le_content')">📄 Контент</button>
        <button class="le-tab"        data-tab="le_practice" onclick="leTab(this,'le_practice')">💻 Практика</button>
      </div>

      <!-- ── TAB: INFO ──────────────────────────────────── -->
      <div id="le_info" class="le-tab-panel">
        <div class="grid2" style="gap:14px">
          <div class="form-group">
            <label class="form-label">🇺🇦 Назва уроку (UA)</label>
            <input class="form-input" id="les_title_uk"
              value="${escAttr(data.title_uk || '')}"
              oninput="_updatePreview()"
              placeholder="Що таке HTML?">
          </div>
          <div class="form-group">
            <label class="form-label">🇬🇧 Title (EN)</label>
            <input class="form-input" id="les_title_en"
              value="${escAttr(data.title_en || '')}"
              placeholder="What is HTML?">
          </div>
        </div>

        <div style="display:flex;gap:12px;margin-top:14px">
          <div class="form-group" style="flex:1">
            <label class="form-label">ID уроку</label>
            <input class="form-input" id="les_id"
              value="${escAttr(id || '')}"
              placeholder="html-1-1"
              ${isEdit ? 'disabled' : ''}>
          </div>
          <div class="form-group" style="width:110px">
            <label class="form-label">Порядок</label>
            <input class="form-input" id="les_order" type="number"
              value="${data.order || 1}">
          </div>
        </div>

        <div class="le-info-note">
          ${ICONS.file}
          Контент уроку будується у вкладці <strong>📄 Контент</strong>.
          Кожна секція — окремий блок із заголовком.
          Усередині: текст, код, підзаголовки та практичне завдання.
        </div>
      </div>

      <!-- ── TAB: CONTENT ──────────────────────────────── -->
      <div id="le_content" class="le-tab-panel" style="display:none">
        <div class="le-content-layout">

          <!-- LEFT: section editor -->
          <div class="le-sections-col">
            <div class="le-sections-toolbar">
              <span class="le-col-label">Секції уроку</span>
              <div style="display:flex;gap:6px">
                <button class="btn btn-sm btn-warn" onclick="_openJsonImport()">
                  ${ICONS.upload} JSON
                </button>
                <button class="btn btn-sm btn-ghost" onclick="_addSection()">
                  ${ICONS.plus} Секція
                </button>
              </div>
            </div>

            <div id="leSectionsContainer">
              ${sections.map((s, i) => _sectionForm(s, i)).join('')}
            </div>
          </div>

          <!-- RIGHT: phone preview -->
          <div class="le-preview-col">
            <div class="le-preview-label">📱 Превʼю</div>
            <div class="le-phone" id="lePhonePreview">
              <div class="le-phone-empty">Додайте секцію для превʼю</div>
            </div>
          </div>

        </div>
      </div>

      <!-- ── TAB: PRACTICE ─────────────────────────────── -->
      <div id="le_practice" class="le-tab-panel" style="display:none">
        <div class="le-practice-note">
          💻 Це <strong>глобальне</strong> практичне завдання для всього уроку.
          Завдання до окремих секцій додаються через блок «practice» у вкладці Контент.
        </div>

        <div class="grid2" style="gap:14px;margin-top:14px">
          <div class="form-group">
            <label class="form-label">🇺🇦 Завдання (UA)</label>
            <textarea class="form-textarea" id="prac_task_uk"
              rows="4">${escHtml(data.practice_task_uk || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">🇬🇧 Task (EN)</label>
            <textarea class="form-textarea" id="prac_task_en"
              rows="4">${escHtml(data.practice_task_en || '')}</textarea>
          </div>
        </div>

        <div class="form-group" style="margin-top:14px">
          <label class="form-label">Стартовий код</label>
          <textarea class="form-textarea code" id="prac_startCode"
            rows="6">${escHtml(data.practice_startCode || '')}</textarea>
        </div>

        <div class="form-group" style="margin-top:14px">
          <label class="form-label">Зразок рішення</label>
          <textarea class="form-textarea code" id="prac_solution"
            rows="6">${escHtml(data.practice_solution || '')}</textarea>
        </div>
      </div>

      <!-- FOOTER -->
      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="closeModal()">Скасувати</button>
        <button class="btn btn-primary" onclick="_saveLesson('${escAttr(id || '')}')">
          ${ICONS.check} Зберегти урок
        </button>
      </div>
    </div>
  `;
}

// ══════════════════════════════════════════════════════════
// TABS
// ══════════════════════════════════════════════════════════
function leTab(btn, tabId) {
  const modal = btn.closest('.le-modal');
  modal.querySelectorAll('.le-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  modal.querySelectorAll('.le-tab-panel').forEach(p => { p.style.display = 'none'; });
  document.getElementById(tabId).style.display = 'block';
  if (tabId === 'le_content') _updatePreview();
}

// ══════════════════════════════════════════════════════════
// SECTION FORM
// ══════════════════════════════════════════════════════════
function _sectionForm(s, i) {
  const blocks = Array.isArray(s.blocks) ? s.blocks : [];
  return `
    <div class="le-section" id="leSection_${i}">
      <div class="le-section-head">
        <span class="section-label">Секція ${i + 1}</span>
        <div style="flex:1"></div>
        <button class="btn-icon" title="Видалити секцію"
          onclick="_removeSection(${i});_updatePreview()">
          ${ICONS.close}
        </button>
      </div>

      <div class="grid2" style="gap:10px;margin-bottom:12px">
        <div class="form-group">
          <label class="form-label">🇺🇦 Заголовок (UA)</label>
          <input class="form-input" id="sec${i}_title_uk"
            value="${escAttr(s.sectionTitle_uk || s.sectionTitle || '')}"
            oninput="_updatePreview()"
            placeholder="Що таке HTML?">
        </div>
        <div class="form-group">
          <label class="form-label">🇬🇧 Title (EN)</label>
          <input class="form-input" id="sec${i}_title_en"
            value="${escAttr(s.sectionTitle_en || '')}"
            placeholder="What is HTML?">
        </div>
      </div>

      <div id="leBlocks_${i}" style="display:flex;flex-direction:column;gap:8px">
        ${blocks.map((b, bi) => _blockForm(b, i, bi)).join('')}
      </div>

      <div class="le-block-add-row">
        <button class="btn btn-xs btn-ghost"  onclick="_addBlock(${i},'text')">+ Текст</button>
        <button class="btn btn-xs btn-ghost"  onclick="_addBlock(${i},'code')">+ Код</button>
        <button class="btn btn-xs btn-ghost"  onclick="_addBlock(${i},'heading')">+ Підзаголовок</button>
        <button class="btn btn-xs btn-danger" onclick="_addBlock(${i},'practice')">+ Практика</button>
      </div>
    </div>
  `;
}

// ══════════════════════════════════════════════════════════
// BLOCK FORM
// ══════════════════════════════════════════════════════════
function _blockForm(b, si, bi) {
  const typeClass = { text: 'type-text', code: 'type-code', heading: 'type-heading', practice: 'type-practice' }[b.type] || 'type-text';
  const isPractice = b.type === 'practice';
  const isCode = b.type === 'code';

  const inner = isPractice ? `
    <div class="grid2" style="gap:8px">
      <div class="form-group">
        <label class="form-label">🇺🇦 Завдання</label>
        <textarea class="form-textarea" id="blk${si}_${bi}_task_uk"
          oninput="_updatePreview()">${escHtml(b.task_uk || b.task || '')}</textarea>
      </div>
      <div class="form-group">
        <label class="form-label">🇬🇧 Task</label>
        <textarea class="form-textarea" id="blk${si}_${bi}_task_en">${escHtml(b.task_en || '')}</textarea>
      </div>
    </div>
    <div class="form-group" style="margin-top:8px">
      <label class="form-label">Стартовий код</label>
      <textarea class="form-textarea code" id="blk${si}_${bi}_startCode"
        oninput="_updatePreview()">${escHtml(b.startCode || '')}</textarea>
    </div>
  ` : `
    <div class="grid2" style="gap:8px">
      <div class="form-group">
        <label class="form-label">🇺🇦 Контент</label>
        <textarea class="${isCode ? 'form-textarea code' : 'form-textarea'}"
          id="blk${si}_${bi}_content_uk"
          oninput="_updatePreview()">${escHtml(b.content_uk || b.content || '')}</textarea>
      </div>
      <div class="form-group">
        <label class="form-label">🇬🇧 Content</label>
        <textarea class="${isCode ? 'form-textarea code' : 'form-textarea'}"
          id="blk${si}_${bi}_content_en">${escHtml(b.content_en || '')}</textarea>
      </div>
    </div>
  `;

  return `
    <div class="block-editor" id="leBlock_${si}_${bi}">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
        <span class="block-type-badge ${typeClass}">${b.type}</span>
        <div style="flex:1"></div>
        <button class="btn-icon" title="Видалити блок"
          onclick="_removeBlock(${si},${bi});_updatePreview()">
          ${ICONS.close}
        </button>
      </div>
      ${inner}
    </div>
  `;
}

// ══════════════════════════════════════════════════════════
// ADD / REMOVE HELPERS
// ══════════════════════════════════════════════════════════
function _addSection() {
  const container = document.getElementById('leSectionsContainer');
  if (!container) return;
  const i = container.querySelectorAll('.le-section').length;
  const div = document.createElement('div');
  div.innerHTML = _sectionForm({ sectionTitle_uk: '', sectionTitle_en: '', blocks: [] }, i);
  container.appendChild(div.firstElementChild);
  _updatePreview();
}

function _removeSection(i) {
  const el = document.getElementById(`leSection_${i}`);
  if (el) el.remove();
  _updatePreview();
}

function _addBlock(si, type) {
  const container = document.getElementById(`leBlocks_${si}`);
  if (!container) return;
  const bi = container.querySelectorAll('.block-editor').length;
  const div = document.createElement('div');
  div.innerHTML = _blockForm({ type, content_uk: '', content_en: '', task_uk: '', task_en: '', startCode: '' }, si, bi);
  container.appendChild(div.firstElementChild);
  _updatePreview();
}

function _removeBlock(si, bi) {
  const el = document.getElementById(`leBlock_${si}_${bi}`);
  if (el) el.remove();
  _updatePreview();
}

// ══════════════════════════════════════════════════════════
// LIVE PREVIEW
// ══════════════════════════════════════════════════════════
function _updatePreview() {
  const preview = document.getElementById('lePhonePreview');
  if (!preview) return;

  const title = (document.getElementById('les_title_uk') || { value: '' }).value || 'Урок';
  const sEls = document.querySelectorAll('.le-section');

  if (!sEls.length) {
    preview.innerHTML = '<div class="le-phone-empty">Додайте секцію для превʼю</div>';
    return;
  }

  let html = `
    <div class="le-ph-header">
      <div class="le-ph-breadcrumb">Урок</div>
      <div class="le-ph-title">${escHtml(title)}</div>
    </div>
  `;

  sEls.forEach((el, i) => {
    const secTitle = (document.getElementById(`sec${i}_title_uk`) || { value: '' }).value;
    if (secTitle) html += `<div class="le-ph-sec-title">${escHtml(secTitle)}</div>`;

    el.querySelectorAll('.block-editor').forEach((be, bi) => {
      const badge = be.querySelector('.block-type-badge');
      const type = badge ? badge.textContent.trim() : 'text';

      if (type === 'text') {
        const v = (document.getElementById(`blk${i}_${bi}_content_uk`) || { value: '' }).value;
        if (v) html += `<div class="le-ph-text">${escHtml(v)}</div>`;
      } else if (type === 'code') {
        const v = (document.getElementById(`blk${i}_${bi}_content_uk`) || { value: '' }).value;
        if (v) html += `<div class="le-ph-code">${escHtml(v)}</div>`;
      } else if (type === 'heading') {
        const v = (document.getElementById(`blk${i}_${bi}_content_uk`) || { value: '' }).value;
        if (v) html += `<div class="le-ph-heading">${escHtml(v)}</div>`;
      } else if (type === 'practice') {
        const task = (document.getElementById(`blk${i}_${bi}_task_uk`) || { value: '' }).value;
        const code = (document.getElementById(`blk${i}_${bi}_startCode`) || { value: '' }).value;
        if (task || code) {
          html += `<div class="le-ph-practice">
            <div class="le-ph-prac-label">ПРАКТИКА</div>
            ${task ? `<div class="le-ph-prac-text">${escHtml(task)}</div>` : ''}
            ${code ? `<div class="le-ph-code" style="margin-top:6px">${escHtml(code)}</div>` : ''}
          </div>`;
        }
      }
    });
  });

  preview.innerHTML = html;
}

// ══════════════════════════════════════════════════════════
// JSON IMPORT — SECTIONS
// ══════════════════════════════════════════════════════════
function _openJsonImport() {
  const exNew = JSON.stringify({
    sections: [{
      sectionTitle_uk: 'Що таке HTML',
      sectionTitle_en: 'What is HTML',
      blocks: [
        { type: 'text',     content_uk: 'HTML — мова розмітки.', content_en: 'HTML is a markup language.' },
        { type: 'code',     content_uk: '<p>Hello</p>',           content_en: '<p>Hello</p>' },
        { type: 'heading',  content_uk: 'Важливо',                content_en: 'Important' },
        { type: 'practice', task_uk: 'Створи тег', task_en: 'Create a tag', startCode: '<p></p>' },
      ],
    }],
  }, null, 2);

  const exOld = JSON.stringify({
    sections: [{
      sectionTitle: 'Що таке HTML',
      blocks: [
        { type: 'text', content: 'HTML — мова розмітки.' },
        { type: 'code', content: '<p>Hello</p>' },
      ],
      practice: { task: 'Напиши тег', startCode: '<p></p>' },
    }],
  }, null, 2);

  window._leImportExamples = { new: exNew, old: exOld };

  // Відкриваємо поверх існуючої модалки (не закриваючи її)
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'leImportOverlay';
  overlay.innerHTML = `
    <div class="modal" style="max-width:720px">
      <div class="modal-title">${ICONS.upload} Імпорт секцій з JSON</div>

      <div class="le-import-info">
        <strong>Підтримувані формати:</strong><br>
        • <strong>Новий</strong> — поля <code>content_uk</code> / <code>content_en</code> (двомовний)<br>
        • <strong>Старий (.ts)</strong> — поле <code>content</code> → стане <code>content_uk</code><br>
        • Старе поле <code>practice: {task, startCode}</code> → блок типу <code>practice</code>
      </div>

      <div class="le-import-mode-tabs">
        <div class="le-mode-tab active" id="leImodeNew" onclick="_setImportMode('new')">✨ Новий формат</div>
        <div class="le-mode-tab"        id="leImodeOld" onclick="_setImportMode('old')">📁 Старий (.ts)</div>
      </div>

      <div style="font-size:11px;color:var(--text3);margin-bottom:4px">Приклад структури:</div>
      <pre class="le-json-example" id="leImportExample">${escHtml(exNew)}</pre>

      <div class="form-group" style="margin-top:14px">
        <label class="form-label">Вставте JSON</label>
        <textarea class="form-textarea code" id="leJsonInput"
          style="min-height:180px"
          placeholder="Вставте ваш JSON сюди..."></textarea>
      </div>

      <label style="display:flex;align-items:center;gap:8px;margin-top:10px;cursor:pointer;font-size:13px;color:var(--text2)">
        <input type="checkbox" id="leImportReplace" style="accent-color:var(--red);width:15px;height:15px">
        🗑️ Замінити існуючі секції (інакше — додати до поточних)
      </label>

      <div id="leImportResult" style="display:none;margin-top:12px;padding:10px 14px;border-radius:10px;font-size:13px;font-weight:600"></div>

      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="document.getElementById('leImportOverlay').remove()">Скасувати</button>
        <button class="btn btn-warn"  onclick="_previewJsonImport()">👁 Перевірити</button>
        <button class="btn btn-primary" onclick="_applyJsonImport()">✅ Імпортувати</button>
      </div>
    </div>
  `;
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}

function _setImportMode(mode) {
  document.getElementById('leImodeNew').classList.toggle('active', mode === 'new');
  document.getElementById('leImodeOld').classList.toggle('active', mode === 'old');
  document.getElementById('leImportExample').textContent = window._leImportExamples[mode] || '';
}

function _parseSectionsJson(raw) {
  raw = raw.trim()
    .replace(/^export\s+const\s+\w+\s*:\s*\w+\s*=\s*/, '')
    .replace(/;\s*$/, '');

  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('JSON обʼєкт не знайдено');

  const parsed = JSON.parse(match[0]);
  const sections = Array.isArray(parsed) ? parsed : (parsed.sections || []);
  if (!sections.length) throw new Error('Секції не знайдено. Перевірте структуру.');

  return sections.map(s => {
    const title_uk = s.sectionTitle_uk || s.sectionTitle || '';
    const title_en = s.sectionTitle_en || '';

    const blocks = (s.blocks || []).map(b => {
      if (b.type === 'practice') {
        return { type: 'practice', task_uk: b.task_uk || b.task || '', task_en: b.task_en || '', startCode: b.startCode || '' };
      }
      return { type: b.type || 'text', content_uk: b.content_uk || b.content || '', content_en: b.content_en || '' };
    });

    // Старе поле practice → блок
    if (s.practice && s.practice.task) {
      blocks.push({ type: 'practice', task_uk: s.practice.task_uk || s.practice.task || '', task_en: s.practice.task_en || '', startCode: s.practice.startCode || '' });
    }

    return { sectionTitle_uk: title_uk, sectionTitle_en: title_en, blocks };
  });
}

function _previewJsonImport() {
  const res = document.getElementById('leImportResult');
  try {
    const sections = _parseSectionsJson(document.getElementById('leJsonInput').value);
    const blockCount = sections.reduce((a, s) => a + (s.blocks || []).length, 0);
    res.style.display = 'block';
    res.style.background = 'var(--green-light)';
    res.style.color = 'var(--green)';
    res.style.border = '1px solid rgba(22,163,74,0.2)';
    res.textContent = `✅ Знайдено ${sections.length} секцій, ${blockCount} блоків. Натисніть «Імпортувати».`;
  } catch (e) {
    res.style.display = 'block';
    res.style.background = 'var(--red-light)';
    res.style.color = 'var(--red)';
    res.style.border = '1px solid rgba(220,38,38,0.2)';
    res.textContent = `❌ ${e.message}`;
  }
}

function _applyJsonImport() {
  try {
    const sections = _parseSectionsJson(document.getElementById('leJsonInput').value);
    const replace  = document.getElementById('leImportReplace').checked;
    const container = document.getElementById('leSectionsContainer');
    if (!container) { toast('error', 'Відкрийте редактор уроку спочатку'); return; }

    if (replace) container.innerHTML = '';

    const startIdx = container.querySelectorAll('.le-section').length;
    sections.forEach((s, i) => {
      const div = document.createElement('div');
      div.innerHTML = _sectionForm(s, startIdx + i);
      container.appendChild(div.firstElementChild);
    });

    _updatePreview();
    document.getElementById('leImportOverlay').remove();
    toast('ok', `Імпортовано ${sections.length} секцій!`);
  } catch (e) {
    const res = document.getElementById('leImportResult');
    if (res) {
      res.style.display = 'block';
      res.style.background = 'var(--red-light)';
      res.style.color = 'var(--red)';
      res.style.border = '1px solid rgba(220,38,38,0.2)';
      res.textContent = `❌ ${e.message}`;
    }
  }
}

// ══════════════════════════════════════════════════════════
// SAVE LESSON
// ══════════════════════════════════════════════════════════
function _saveLesson(existingId) {
  const lesId = (document.getElementById('les_id') || { value: '' }).value.trim() || existingId;
  if (!lesId)            { toast('warn', 'Вкажіть ID уроку'); return; }
  if (!selectedModule)   { toast('warn', 'Оберіть модуль'); return; }
  if (!selectedTopic)    { toast('warn', 'Оберіть тему'); return; }

  // ── Collect sections ───────────────────
  const sEls = document.querySelectorAll('.le-section');
  const sections = Array.from(sEls).map((el, i) => {
    const bEls = el.querySelectorAll('.block-editor');
    return {
      sectionTitle_uk: (document.getElementById(`sec${i}_title_uk`) || { value: '' }).value,
      sectionTitle_en: (document.getElementById(`sec${i}_title_en`) || { value: '' }).value,
      blocks: Array.from(bEls).map((be, bi) => {
        const badge = be.querySelector('.block-type-badge');
        const type  = badge ? badge.textContent.trim() : 'text';

        if (type === 'practice') {
          return {
            type: 'practice',
            task_uk:   (document.getElementById(`blk${i}_${bi}_task_uk`)   || { value: '' }).value,
            task_en:   (document.getElementById(`blk${i}_${bi}_task_en`)   || { value: '' }).value,
            startCode: (document.getElementById(`blk${i}_${bi}_startCode`) || { value: '' }).value,
          };
        }
        return {
          type,
          content_uk: (document.getElementById(`blk${i}_${bi}_content_uk`) || { value: '' }).value,
          content_en: (document.getElementById(`blk${i}_${bi}_content_en`) || { value: '' }).value,
        };
      }),
    };
  });

  // ── Build data object ───────────────────
  const data = {
    title_uk:           gv('les_title_uk'),
    title_en:           gv('les_title_en'),
    order:              parseInt(gv('les_order'), 10) || 1,
    sections,
    practice_task_uk:   gv('prac_task_uk'),
    practice_task_en:   gv('prac_task_en'),
    practice_startCode: gv('prac_startCode'),
    practice_solution:  gv('prac_solution'),
  };

  const lesRef = db
    .collection('modules').doc(selectedModule)
    .collection('topics').doc(selectedTopic)
    .collection('lessons').doc(lesId);

  lesRef.set(data, { merge: true })
    .then(() => recalcModuleCounters(selectedModule))
    .then(() => {
      toast('ok', 'Урок збережено!');
      closeModal();
      showPage('lessons');
    })
    .catch(e => toast('error', e.message));
}

// ══════════════════════════════════════════════════════════
// CSS — інʼєктується в <head> при першому запуску
// ══════════════════════════════════════════════════════════
(function _injectLessonEditorCSS() {
  if (document.getElementById('leStyles')) return;
  const style = document.createElement('style');
  style.id = 'leStyles';
  style.textContent = `
    /* ── Lesson Editor Tabs ── */
    .le-tabs {
      display: flex;
      gap: 4px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 22px;
    }
    .le-tab {
      padding: 8px 15px;
      font-size: 13px;
      font-weight: 700;
      color: var(--text2);
      cursor: pointer;
      border: none;
      background: transparent;
      border-bottom: 2px solid transparent;
      font-family: 'Plus Jakarta Sans', sans-serif;
      transition: all 0.15s;
      border-radius: 8px 8px 0 0;
    }
    .le-tab:hover { color: var(--text); }
    .le-tab.active { color: var(--accent); border-bottom-color: var(--accent); background: var(--accent-light); }

    /* ── Info Tab ── */
    .le-info-note {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      margin-top: 18px;
      padding: 13px 16px;
      background: var(--accent-light);
      border: 1px solid var(--border);
      border-radius: 12px;
      font-size: 13px;
      color: var(--text2);
      line-height: 1.55;
    }
    .le-info-note svg {
      width: 16px; height: 16px;
      stroke: var(--accent); flex-shrink: 0; margin-top: 2px;
    }
    .le-info-note strong { color: var(--accent); }

    /* ── Content Layout ── */
    .le-content-layout {
      display: grid;
      grid-template-columns: 1fr 310px;
      gap: 18px;
      align-items: start;
    }
    .le-col-label {
      font-size: 11px;
      font-weight: 700;
      color: var(--text2);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .le-sections-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }

    /* ── Section ── */
    .le-section {
      background: var(--surface2);
      border: 1px solid var(--border2);
      border-radius: 14px;
      padding: 16px;
      margin-bottom: 10px;
    }
    .le-section-head {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 14px;
    }
    .le-block-add-row {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px dashed var(--border);
    }

    /* ── Preview Col ── */
    .le-preview-col {
      position: sticky;
      top: 16px;
    }
    .le-preview-label {
      font-size: 11px;
      font-weight: 700;
      color: var(--text3);
      text-transform: uppercase;
      letter-spacing: 0.8px;
      margin-bottom: 8px;
    }
    .le-phone {
      background: #0f1117;
      border-radius: 20px;
      padding: 14px;
      border: 1px solid var(--border2);
      min-height: 200px;
      max-height: 72vh;
      overflow-y: auto;
      font-family: 'Plus Jakarta Sans', sans-serif;
    }
    .le-phone-empty {
      color: var(--text3);
      font-size: 12px;
      text-align: center;
      padding: 30px 10px;
    }

    /* Phone content blocks */
    .le-ph-header {
      background: var(--accent);
      border-radius: 12px;
      padding: 11px 13px;
      margin-bottom: 12px;
    }
    .le-ph-breadcrumb { font-size: 9px; color: rgba(255,255,255,0.6); margin-bottom: 2px; }
    .le-ph-title      { font-size: 15px; font-weight: 700; color: #fff; }
    .le-ph-sec-title  { font-size: 13px; font-weight: 700; color: #e8eaf0; margin: 10px 0 4px; border-left: 3px solid var(--accent); padding-left: 8px; }
    .le-ph-text       { font-size: 11px; color: #9ca3af; line-height: 1.6; margin-bottom: 5px; white-space: pre-wrap; }
    .le-ph-code       { background: #1e2029; border-radius: 8px; padding: 9px; margin: 5px 0; font-family: 'JetBrains Mono', monospace; font-size: 10px; color: #a6e3a1; line-height: 1.5; white-space: pre-wrap; }
    .le-ph-heading    { font-size: 12px; font-weight: 700; color: #fff; margin: 7px 0 3px; }
    .le-ph-practice   { background: rgba(244,63,94,0.1); border: 1px solid rgba(244,63,94,0.25); border-radius: 8px; padding: 8px 10px; margin: 6px 0; }
    .le-ph-prac-label { font-size: 9px; font-weight: 700; color: var(--red); letter-spacing: 1px; margin-bottom: 3px; }
    .le-ph-prac-text  { font-size: 10px; color: #9ca3af; }

    /* ── Practice Tab ── */
    .le-practice-note {
      padding: 12px 16px;
      background: var(--red-light);
      border: 1px solid rgba(220,38,38,0.18);
      border-radius: 12px;
      font-size: 13px;
      color: var(--text2);
      line-height: 1.5;
    }
    .le-practice-note strong { color: var(--red); }

    /* ── JSON Import ── */
    .le-import-info {
      background: var(--yellow-light);
      border: 1px solid rgba(217,119,6,0.22);
      border-radius: 10px;
      padding: 12px 14px;
      font-size: 12px;
      color: var(--text2);
      line-height: 1.7;
      margin-bottom: 14px;
    }
    .le-import-info strong { color: var(--yellow); }
    .le-import-info code {
      background: var(--surface3);
      padding: 1px 5px;
      border-radius: 4px;
      font-size: 11px;
    }
    .le-import-mode-tabs {
      display: flex;
      gap: 6px;
      margin-bottom: 12px;
    }
    .le-mode-tab {
      flex: 1;
      padding: 8px;
      text-align: center;
      border-radius: 8px;
      cursor: pointer;
      font-size: 12px;
      font-weight: 700;
      border: 1px solid var(--border2);
      color: var(--text2);
      transition: all 0.15s;
    }
    .le-mode-tab.active {
      background: var(--yellow-light);
      border-color: var(--yellow);
      color: var(--yellow);
    }
    .le-json-example {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      color: var(--text);
      line-height: 1.6;
      white-space: pre-wrap;
      max-height: 160px;
      overflow-y: auto;
      margin-bottom: 8px;
    }
  `;
  document.head.appendChild(style);
})();