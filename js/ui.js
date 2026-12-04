/* Слой — интерфейсные примитивы: иконки, модалки, тосты, формы. */
(function (root) {
  'use strict';

  var UI = {};
  root.UI = UI;

  function esc(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  UI.esc = esc;

  var ICONS = {
    grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6"/>',
    layers: '<path d="m12 3 8.5 4.7L12 12.4 3.5 7.7 12 3Z"/><path d="m3.5 12 8.5 4.7 8.5-4.7"/><path d="m3.5 16.3 8.5 4.7 8.5-4.7"/>',
    spool: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.1"/><path d="M12 3.5v3.2M12 17.3v3.2M3.5 12h3.2M17.3 12h3.2"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><path d="M1 14h6M9 8h6M17 16h6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    upload: '<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
    printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 17v4h10v-4"/><path d="M7.5 13h.01M10.5 13h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    bolt: '<path d="M13 2 4.5 14H11l-1 8 8.5-12H12l1-8Z"/>',
    'arrow-left': '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="7" rx="2"/><path d="M7 14h10v7H7z"/>',
    alert: '<path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.7 2.7 0 0 1 5.2.9c0 1.6-2.4 1.9-2.4 3.5"/><path d="M12 17h.01"/>',
    ruble: '<path d="M8 21V4h5a4.2 4.2 0 0 1 0 8.4H8"/><path d="M6 16.4h9"/>',
    box: '<path d="m21 8-9-5-9 5v8l9 5 9-5V8Z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    chart: '<path d="M4 20V11M10 20V5M16 20v-6M22 20H2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
    'trend-up': '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    percent: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.3"/><circle cx="17" cy="17" r="2.3"/>',
    layers2: '<path d="m12 3 8.5 4.7L12 12.4 3.5 7.7 12 3Z"/><path d="m3.5 12 8.5 4.7 8.5-4.7"/>',
    file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5Z"/><path d="M14 3v5h5"/>'
  };

  function icon(name, cls) {
    var body = ICONS[name] || ICONS.info;
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }
  UI.icon = icon;

  function statusPill(status) {
    var meta = Calc.STATUSES[status] || Calc.STATUSES.new;
    return '<span class="pill pill--' + esc(status) + '"><i></i>' + esc(meta.label) + '</span>';
  }
  UI.statusPill = statusPill;

  function statusOptions(selected) {
    return Calc.STATUS_LIST.map(function (s) {
      return '<option value="' + s.key + '"' + (s.key === selected ? ' selected' : '') + '>' + esc(s.label) + '</option>';
    }).join('');
  }
  UI.statusOptions = statusOptions;

  function materialTag(key) {
    var m = Calc.material(key);
    return '<span class="mat-tag"><i style="background:' + m.color + '"></i>' + esc(m.name) + '</span>';
  }
  UI.materialTag = materialTag;

  function spoolLabel(spool) {
    if (!spool) return 'Пластик';
    var parts = [spool.material || '', spool.color || '', spool.brand || ''].filter(Boolean);
    return parts.join(' · ');
  }
  UI.spoolLabel = spoolLabel;

  function progress(percent, color) {
    var p = Math.max(0, Math.min(100, Calc.num(percent)));
    return '<div class="meter"><span style="width:' + p + '%;background:' + (color || 'var(--accent)') + '"></span></div>';
  }
  UI.progress = progress;

  function empty(iconName, title, text, actionHtml) {
    return '<div class="empty"><div class="empty-icon">' + icon(iconName) + '</div>' +
      '<h3>' + esc(title) + '</h3>' +
      '<p>' + esc(text) + '</p>' +
      (actionHtml ? '<div class="empty-actions">' + actionHtml + '</div>' : '') +
      '</div>';
  }
  UI.empty = empty;

  /* ---------- модальные окна ---------- */

  var modalRoot = null;

  function getModalRoot() {
    if (!modalRoot) modalRoot = document.getElementById('modal-root');
    return modalRoot;
  }

  function openModal(title, body, options) {
    options = options || {};
    var rootEl = getModalRoot();
    if (!rootEl) return;
    rootEl.innerHTML =
      '<div class="modal-backdrop" data-action="modal-backdrop">' +
        '<div class="modal' + (options.wide ? ' modal--wide' : '') + (options.small ? ' modal--small' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
          (title ? '<div class="modal-head"><h2>' + esc(title) + '</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="Закрыть">' + icon('x') + '</button></div>' : '') +
          '<div class="modal-body">' + body + '</div>' +
        '</div>' +
      '</div>';
    document.body.classList.add('modal-open');
    var focusable = rootEl.querySelector('input:not([type="hidden"]), select, textarea, button');
    if (focusable) setTimeout(function () { focusable.focus({ preventScroll: true }); }, 40);
  }
  UI.openModal = openModal;

  function closeModal() {
    var rootEl = getModalRoot();
    if (rootEl) rootEl.innerHTML = '';
    document.body.classList.remove('modal-open');
  }
  UI.closeModal = closeModal;

  function isModalOpen() {
    var rootEl = getModalRoot();
    return !!(rootEl && rootEl.firstElementChild);
  }
  UI.isModalOpen = isModalOpen;

  /* ---------- тосты ---------- */

  function toast(message, type) {
    var rootEl = document.getElementById('toast-root');
    if (!rootEl) return;
    var el = document.createElement('div');
    el.className = 'toast toast--' + (type || 'success');
    var icons = { success: 'check', error: 'alert', info: 'info', warn: 'alert' };
    el.innerHTML = icon(icons[type] || icons.success) + '<span></span>';
    el.querySelector('span').textContent = message;
    rootEl.appendChild(el);
    setTimeout(function () {
      el.classList.add('toast--out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, 3200);
  }
  UI.toast = toast;

  /* ---------- формы ---------- */

  function formActions(submitLabel, cancelLabel) {
    return '<div class="form-actions">' +
      '<button type="button" class="btn ghost" data-action="close-modal">' + esc(cancelLabel || 'Отмена') + '</button>' +
      '<button type="submit" class="btn primary">' + esc(submitLabel || 'Сохранить') + '</button>' +
      '</div>';
  }

  UI.spoolForm = function (db, spool) {
    var isEdit = !!spool;
    var s = spool || { material: 'PLA', totalWeightG: 1000, colorHex: '#232323', startRemainingG: '' };
    var materialOptions = Calc.MATERIALS.map(function (m) {
      return '<option value="' + m.key + '"' + (m.key === s.material ? ' selected' : '') + '>' + esc(m.name) + '</option>';
    }).join('');
    var currency = esc(db.settings.currency);
    return '<form class="form" data-form="spool">' +
      (isEdit ? '<input type="hidden" name="id" value="' + esc(s.id) + '">' : '') +
      '<div class="form-grid form-grid--2">' +
        '<label class="field"><span class="field-label">Бренд</span><input class="input" name="brand" value="' + esc(s.brand || '') + '" placeholder="Bambu Lab, FDPlast…" maxlength="60" required></label>' +
        '<label class="field"><span class="field-label">Материал</span><select class="input" name="material">' + materialOptions + '</select></label>' +
        '<label class="field"><span class="field-label">Цвет</span><input class="input" name="color" value="' + esc(s.color || '') + '" placeholder="Чёрный" maxlength="40"></label>' +
        '<label class="field"><span class="field-label">Оттенок</span><span class="color-field"><input type="color" name="colorHex" value="' + esc(s.colorHex || '#232323') + '"><span>на складе</span></span></label>' +
        '<label class="field"><span class="field-label">Вес катушки, г</span><input class="input" type="number" name="totalWeightG" min="50" step="10" value="' + esc(s.totalWeightG || 1000) + '" required></label>' +
        '<label class="field"><span class="field-label">Цена катушки, ' + currency + '</span><input class="input" type="number" name="pricePerSpool" min="0" step="1" value="' + (s.pricePerSpool || '') + '" placeholder="1500" required></label>' +
        '<label class="field"><span class="field-label">Начальный остаток, г</span><input class="input" type="number" name="startRemainingG" min="0" step="1" value="' + (s.startRemainingG === undefined || s.startRemainingG === null ? '' : esc(s.startRemainingG)) + '" placeholder="полная катушка"><span class="hint">Пусто — считаем полной</span></label>' +
        '<label class="field"><span class="field-label">Дата покупки</span><input class="input" type="date" name="purchasedAt" value="' + esc(s.purchasedAt || Calc.todayISO()) + '"></label>' +
      '</div>' +
      '<label class="field"><span class="field-label">Заметка</span><input class="input" name="note" value="' + esc(s.note || '') + '" placeholder="Например: для AMS, сушил перед печатью" maxlength="140"></label>' +
      '<p class="hint form-hint">Катушка обычно идёт на 1 кг — это стандарт. Стоимость грамма считается от полного веса катушки.</p>' +
      formActions(isEdit ? 'Сохранить' : 'Добавить катушку') +
      '</form>';
  };

  UI.usageForm = function (db, spoolId) {
    var spools = db.spools || [];
    var options = spools.map(function (sp) {
      var remaining = Calc.spoolRemainingG(sp, db);
      var disabled = remaining <= 0 ? ' disabled' : '';
      return '<option value="' + esc(sp.id) + '"' + (sp.id === spoolId ? ' selected' : '') + disabled + '>' +
        esc(UI.spoolLabel(sp)) + ' · остаток ' + esc(Calc.fmtGrams(remaining)) + '</option>';
    }).join('');
    var selected = spools.filter(function (sp) { return sp.id === spoolId; })[0] || spools[0] || null;
    var current = selected ? 'Сейчас на катушке: ' + Calc.fmtGrams(Math.max(0, Calc.spoolRemainingG(selected, db))) : '';
    return '<form class="form" data-form="usage">' +
      '<label class="field"><span class="field-label">Катушка</span><select class="input" name="spoolId" data-usage-spool required>' + options + '</select><span class="hint" data-usage-hint>' + esc(current) + '</span></label>' +
      '<div class="form-grid form-grid--2">' +
        '<label class="field"><span class="field-label">Сколько потрачено, г</span><input class="input" type="number" name="grams" min="1" step="1" placeholder="50" required></label>' +
        '<label class="field"><span class="field-label">Дата</span><input class="input" type="date" name="date" value="' + Calc.todayISO() + '"></label>' +
      '</div>' +
      '<label class="field"><span class="field-label">Комментарий</span><input class="input" name="note" placeholder="Калибровка, брак, тестовая печать…" maxlength="120"></label>' +
      '<p class="hint form-hint">Списание само уменьшит остаток катушки. Заказы списывают пластик автоматически при сохранении.</p>' +
      formActions('Списать пластик') +
      '</form>';
  };

  UI.maintenanceForm = function (db, record) {
    var isEdit = !!record;
    var r = record || { date: Calc.todayISO(), amount: '', printerId: (db.printers[0] || {}).id, category: db.maintenanceCategories[0], note: '' };
    var printerOptions = (db.printers || []).map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (p.id === r.printerId ? ' selected' : '') + '>' + esc(p.name) + '</option>';
    }).join('');
    var categoryOptions = (db.maintenanceCategories || []).map(function (c) {
      return '<option value="' + esc(c) + '"' + (c === r.category ? ' selected' : '') + '>' + esc(c) + '</option>';
    }).join('');
    return '<form class="form" data-form="maintenance">' +
      (isEdit ? '<input type="hidden" name="id" value="' + esc(r.id) + '">' : '') +
      '<div class="form-grid form-grid--2">' +
        '<label class="field"><span class="field-label">Дата</span><input class="input" type="date" name="date" value="' + esc(r.date || Calc.todayISO()) + '"></label>' +
        '<label class="field"><span class="field-label">Сумма, ' + esc(db.settings.currency) + '</span><input class="input" type="number" name="amount" min="1" step="1" value="' + (r.amount || '') + '" placeholder="1200" required></label>' +
        '<label class="field"><span class="field-label">Принтер</span><select class="input" name="printerId">' + printerOptions + '</select></label>' +
        '<label class="field"><span class="field-label">Категория</span><select class="input" name="category">' + categoryOptions + '</select></label>' +
      '</div>' +
      '<label class="field"><span class="field-label">Описание</span><input class="input" name="note" value="' + esc(r.note || '') + '" placeholder="Замена сопла, смазка, запчасть…" maxlength="160"></label>' +
      '<p class="hint form-hint">Категории расходов можно менять в настройках.</p>' +
      formActions(isEdit ? 'Сохранить' : 'Добавить расход') +
      '</form>';
  };

  UI.printerForm = function (db, printer) {
    var isEdit = !!printer;
    var p = printer || { name: '', powerW: 250, serviceRate: 10, purchasePrice: 0, purchaseDate: '' };
    return '<form class="form" data-form="printer">' +
      (isEdit ? '<input type="hidden" name="id" value="' + esc(p.id) + '">' : '') +
      '<label class="field"><span class="field-label">Название</span><input class="input" name="name" value="' + esc(p.name || '') + '" placeholder="Bambu Lab P1S" maxlength="60" required></label>' +
      '<div class="form-grid form-grid--2">' +
        '<label class="field"><span class="field-label">Мощность, Вт</span><input class="input" type="number" name="powerW" min="0" step="10" value="' + esc(p.powerW || 0) + '"><span class="hint">Для расчёта электричества</span></label>' +
        '<label class="field"><span class="field-label">Обслуживание, ' + esc(db.settings.currency) + '/ч</span><input class="input" type="number" name="serviceRate" min="0" step="1" value="' + esc(p.serviceRate || 0) + '"><span class="hint">Амортизация в расчёте заказа</span></label>' +
        '<label class="field"><span class="field-label">Стоимость принтера, ' + esc(db.settings.currency) + '</span><input class="input" type="number" name="purchasePrice" min="0" step="100" value="' + esc(p.purchasePrice || 0) + '" placeholder="65000"><span class="hint">Для расчёта окупаемости</span></label>' +
        '<label class="field"><span class="field-label">Дата покупки</span><input class="input" type="date" name="purchaseDate" value="' + esc(p.purchaseDate || '') + '"><span class="hint">От неё считаем темп окупаемости</span></label>' +
      '</div>' +
      '<p class="hint form-hint">Электричество = время печати × мощность × тариф. Обслуживание = время печати × ставка. Окупаемость = прибыль заказов на принтере ÷ стоимость принтера.</p>' +
      formActions(isEdit ? 'Сохранить' : 'Добавить принтер') +
      '</form>';
  };

  UI.confirm = function (options) {
    options = options || {};
    var body = '<div class="confirm">' +
      '<p>' + esc(options.text || 'Действие нельзя отменить.') + '</p>' +
      '<div class="form-actions">' +
        '<button type="button" class="btn ghost" data-action="close-modal">Отмена</button>' +
        '<button type="button" class="btn ' + (options.danger === false ? 'primary' : 'danger') + '" data-action="confirm-yes">' + esc(options.label || 'Удалить') + '</button>' +
      '</div></div>';
    openModal(options.title || 'Подтвердите действие', body, { small: true });
  };

  root.UI = UI;
})(typeof self !== 'undefined' ? self : this);
