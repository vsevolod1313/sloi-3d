/* Слой — интерактивное обучение по разделам сайта. */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'sloi3d:tour-done';
  var INTRO_SEEN_KEY = 'sloi3d:tour-intro-seen';
  var INTRO_DISMISSED_KEY = 'sloi3d:tour-intro-dismissed';
  var STEPS = [
    {
      page: null,
      target: null,
      title: 'Привет! Я проведу по «Слою»',
      text: 'За пару минут покажу, где вести пластик, заказы, обслуживание принтеров и как считается цена. Листайте кнопкой «Далее», стрелками или закройте в любой момент.'
    },
    {
      page: '#/overview',
      target: '.stat-grid',
      title: 'Статистика за всё время',
      text: 'Сверху — главные цифры: выручка, себестоимость заказов, прибыль, израсходованный пластик и обслуживание. Всё считается автоматически по вашим данным.'
    },
    {
      page: '#/overview',
      target: '.printer-mini-grid',
      title: 'Принтеры и окупаемость',
      text: 'Здесь видно, какой принтер сейчас печатает, какой свободен и насколько каждый уже окупился. Подробнее — в разделе «Принтеры».'
    },
    {
      page: '#/overview',
      target: '.charts-row',
      title: 'Графики',
      text: 'Динамика выручки и себестоимости по месяцам и структура расхода пластика по материалам. Когда данных мало, графики просто пустые.'
    },
    {
      page: '#/orders',
      target: '.table-toolbar',
      title: 'Заказы',
      text: 'Это история заказов. Фильтруйте по статусу и принтеру, ищите по клиенту или номеру. Статус меняется прямо в строке, а по клику на заказ открывается его расчёт.'
    },
    {
      page: '#/orders',
      target: ['#topbar-actions .btn.primary', 'a[href="#/orders/new"]'],
      title: 'Новый заказ',
      text: 'Кнопка «Новый заказ» — здесь начинается расчёт. Укажете пластик, время печати и работы, наценку; цена, себестоимость и прибыль посчитаются сами.'
    },
    {
      page: '#/orders/new',
      target: ['.editor-main .panel:nth-of-type(2)', '#plastic-lines'],
      title: 'Пластик в заказе',
      text: 'Выберите катушку и количество граммов. Стоимость посчитается по цене катушки, а при сохранении заказа пластик спишется со склада автоматически.'
    },
    {
      page: '#/orders/new',
      target: ['#order-form [name="printerId"]', '#order-form [name="printerId"]'],
      title: 'Принтер для заказа',
      text: 'От выбранного принтера зависят электричество и обслуживание в себестоимости. Можно выбрать здесь или из карточки принтера — тогда он подставится сам.'
    },
    {
      page: '#/orders/new',
      target: ['#order-form [name="printHours"]'],
      title: 'Время на заказ',
      text: 'Введите часы печати и часы работы. «Слой» покажет общее время на заказ и посчитает электричество, работу и заложенное обслуживание.'
    },
    {
      page: '#/orders/new',
      target: '.cost-card',
      title: 'Расчёт справа',
      text: 'Здесь видно себестоимость, цену клиенту и прибыль. Цену можно оставить автоматической (по наценке) или вписать вручную.'
    },
    {
      page: '#/plastic/stock',
      target: '.table-toolbar',
      title: 'Пластик: склад',
      text: 'Катушки по 1 кг: материал, цвет, цена и остаток. Остаток уменьшается сам при списаниях. Кнопки вверху — добавить катушку или списать пластик.'
    },
    {
      page: '#/plastic/usage',
      target: '.table-toolbar',
      title: 'Расход пластика',
      text: 'Все списания: автоматические из заказов и ручные — калибровка, брак, тестовая печать. Источник и стоимость видны в каждой записи.'
    },
    {
      page: '#/plastic/categories',
      target: ['.stack-bar', '.material-grid'],
      title: 'Пластик по категориям',
      text: 'Сколько каждого материала израсходовано за всё время, его доля в общем расходе, стоимость и остаток на складе.'
    },
    {
      page: '#/printers',
      target: '.printer-grid',
      title: 'Принтеры',
      text: 'Карточка принтера: печатает он сейчас или свободен, сколько заказов и часов, прибыль, обслуживание и прогресс окупаемости. Отсюда можно сразу создать заказ на этом принтере.'
    },
    {
      page: '#/maintenance',
      target: ['.grid-2', '.category-list'],
      title: 'Обслуживание принтера',
      text: 'Сопла, ремонт, расходники и ТО по категориям и принтерам. Расходы помогают видеть реальную стоимость печати — добавляйте их кнопкой вверху.'
    },
    {
      page: '#/settings',
      target: ['.settings-grid .panel'],
      title: 'Настройки',
      text: 'Тарифы, ставка работы, наценка по умолчанию, принтеры, категории и тема. От этих цифр зависят все расчёты на сайте.'
    },
    {
      page: '#/settings',
      target: '.data-actions',
      title: 'Данные и бэкап',
      text: 'Данные хранятся в браузере каждого устройства. Скачивайте JSON-копию и загружайте её на другом устройстве, чтобы перенести учёт.'
    },
    {
      page: '#/overview',
      target: null,
      title: 'Готово!',
      text: 'Начните с катушки пластика, затем создайте первый заказ. В демо можно посмотреть примеры, а когда будете готовы — очистить данные в настройках. Удачной печати!'
    }
  ];

  var state = {
    active: false,
    index: 0,
    run: 0,
    lastFocus: null,
    savedRoute: null,
    target: null,
    els: null
  };

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function waitFor(fn, timeout) {
    timeout = timeout || 1400;
    return new Promise(function (resolve) {
      var started = Date.now();
      (function attempt() {
        var value = null;
        try { value = fn(); } catch (err) { value = null; }
        if (value) return resolve(value);
        if (Date.now() - started >= timeout) return resolve(null);
        setTimeout(attempt, 45);
      })();
    });
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    var style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
    var rect = el.getBoundingClientRect();
    return rect.width > 1 && rect.height > 1;
  }

  function findTarget(step) {
    if (!step.target) return null;
    var selectors = Array.isArray(step.target) ? step.target : [step.target];
    for (var i = 0; i < selectors.length; i++) {
      var nodes = document.querySelectorAll(selectors[i]);
      for (var j = 0; j < nodes.length; j++) {
        if (isVisible(nodes[j])) return nodes[j];
      }
    }
    return null;
  }

  function currentHash() {
    return root.location.hash || '#/overview';
  }

  function unlockScroll() {
    var view = document.querySelector('.view');
    if (view) view.style.overflowY = '';
  }

  function lockScroll() {
    var view = document.querySelector('.view');
    if (view) view.style.overflowY = 'hidden';
  }

  function go(page) {
    return new Promise(function (resolve) {
      if (!page) return resolve();
      if (currentHash() === page) {
        if (root.App && root.App.render) root.App.render();
        return setTimeout(resolve, 180);
      }
      root.location.hash = page;
      setTimeout(resolve, 280);
    });
  }

  /* ---------- разметка ---------- */

  function build() {
    var blocker = document.createElement('div');
    blocker.className = 'tour-blocker';

    var spotlight = document.createElement('div');
    spotlight.className = 'tour-spotlight';
    spotlight.style.display = 'none';

    var tip = document.createElement('div');
    tip.className = 'tour-tip';
    tip.setAttribute('role', 'dialog');
    tip.setAttribute('aria-modal', 'true');
    tip.setAttribute('aria-live', 'polite');

    blocker.addEventListener('wheel', function (event) { event.preventDefault(); }, { passive: false });
    blocker.addEventListener('touchmove', function (event) { event.preventDefault(); }, { passive: false });

    document.body.appendChild(blocker);
    document.body.appendChild(spotlight);
    document.body.appendChild(tip);

    tip.addEventListener('click', function (event) {
      var button = event.target.closest('[data-tour-action]');
      if (!button) return;
      var action = button.getAttribute('data-tour-action');
      if (action === 'next') next();
      else if (action === 'prev') prev();
      else if (action === 'close') finish(false);
    });

    state.els = { blocker: blocker, spotlight: spotlight, tip: tip };
    state.onKey = onKey;
    state.onResize = function () { if (state.active) place(state.target, true); };
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', state.onResize);
  }

  function destroy() {
    document.removeEventListener('keydown', state.onKey, true);
    window.removeEventListener('resize', state.onResize);
    if (state.els) {
      if (state.els.blocker.parentNode) state.els.blocker.parentNode.removeChild(state.els.blocker);
      if (state.els.spotlight.parentNode) state.els.spotlight.parentNode.removeChild(state.els.spotlight);
      if (state.els.tip.parentNode) state.els.tip.parentNode.removeChild(state.els.tip);
    }
    state.els = null;
    state.target = null;
    state.active = false;
    document.body.classList.remove('tour-active');
    unlockScroll();
  }

  function onKey(event) {
    if (!state.active) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      finish(false);
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      next();
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      prev();
    }
  }

  /* ---------- отрисовка шага ---------- */

  function updateTip(step) {
    var el = state.els;
    var total = STEPS.length;
    var dots = '';
    for (var i = 0; i < total; i++) {
      dots += '<span class="tour-dot' + (i === state.index ? ' is-active' : '') + '"></span>';
    }
    var nextLabel = state.index === total - 1 ? 'Готово' : 'Далее';
    el.tip.innerHTML =
      '<div class="tour-tip-head">' +
        '<span class="tour-step">Шаг ' + (state.index + 1) + ' из ' + total + '</span>' +
        '<button type="button" class="icon-btn" data-tour-action="close" aria-label="Закрыть обучение">' +
          '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
        '</button>' +
      '</div>' +
      '<h3>' + UI.esc(step.title) + '</h3>' +
      '<p>' + UI.esc(step.text) + '</p>' +
      '<div class="tour-dots">' + dots + '</div>' +
      '<div class="tour-actions">' +
        (state.index > 0 ? '<button type="button" class="btn ghost" data-tour-action="prev">Назад</button>' : '') +
        '<button type="button" class="tour-skip" data-tour-action="close">Пропустить</button>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn primary" data-tour-action="next">' + nextLabel + '</button>' +
      '</div>';
    el.tip.style.display = 'none';
  }

  function place(target, keepVisible) {
    if (!state.active || !state.els) return;
    state.target = target;
    var els = state.els;
    var tip = els.tip;
    var spot = els.spotlight;
    var gap = 14;
    var margin = 12;

    tip.style.display = 'block';
    tip.classList.add('is-visible');

    var tipWidth = tip.offsetWidth || 340;
    var tipHeight = tip.offsetHeight || 180;
    var left;
    var top;

    if (target && isVisible(target)) {
      var rect = target.getBoundingClientRect();
      var pad = 6;
      var spotLeft = Math.max(6, rect.left - pad);
      var spotTop = Math.max(6, rect.top - pad);
      var spotWidth = Math.min(window.innerWidth - spotLeft - 6, rect.width + pad * 2);
      var spotHeight = Math.min(window.innerHeight - spotTop - 6, rect.height + pad * 2);

      spot.style.display = 'block';
      spot.style.left = spotLeft + 'px';
      spot.style.top = spotTop + 'px';
      spot.style.width = spotWidth + 'px';
      spot.style.height = spotHeight + 'px';
      els.blocker.classList.remove('is-dim');
      els.blocker.style.cursor = 'default';

      var spaceBelow = window.innerHeight - (rect.bottom + gap + margin);
      var spaceAbove = rect.top - gap - margin;
      if (spaceBelow >= tipHeight || spaceBelow >= spaceAbove) {
        top = rect.bottom + gap;
      } else {
        top = rect.top - tipHeight - gap;
      }
      top = Math.max(margin, Math.min(top, window.innerHeight - tipHeight - margin));
      left = rect.left + rect.width / 2 - tipWidth / 2;
      left = Math.max(margin, Math.min(left, window.innerWidth - tipWidth - margin));

      /* если подсказка перекрыла подсветку — сдвигаем к центру */
      var overlaps = !(top + tipHeight < spotTop || top > spotTop + spotHeight || left + tipWidth < spotLeft || left > spotLeft + spotWidth);
      if (overlaps) {
        top = Math.max(margin, Math.min(window.innerHeight - tipHeight - margin,
          rect.bottom + gap + tipHeight < window.innerHeight ? rect.bottom + gap : window.innerHeight / 2 - tipHeight / 2));
      }
    } else {
      spot.style.display = 'none';
      els.blocker.classList.add('is-dim');
      left = window.innerWidth / 2 - tipWidth / 2;
      top = window.innerHeight / 2 - tipHeight / 2;
    }

    tip.style.left = Math.max(margin, Math.min(left, window.innerWidth - tipWidth - margin)) + 'px';
    tip.style.top = Math.max(margin, Math.min(top, window.innerHeight - tipHeight - margin)) + 'px';
    if (!keepVisible) {
      tip.classList.remove('is-visible');
      void tip.offsetWidth;
      tip.classList.add('is-visible');
    }
  }

  async function showStep() {
    if (!state.active || !state.els) return;
    var run = ++state.run;
    var step = STEPS[state.index];

    updateTip(step);
    state.els.blocker.classList.toggle('is-dim', true);
    state.els.spotlight.style.display = 'none';
    state.els.tip.style.display = 'none';
    unlockScroll();

    await go(step.page);
    if (!state.active || run !== state.run) return;

    var target = null;
    if (step.target) {
      target = await waitFor(function () { return findTarget(step); }, 1500);
    }
    if (!state.active || run !== state.run) return;

    if (target) {
      try { target.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (err) { /* noop */ }
      await wait(120);
      if (!state.active || run !== state.run) return;
      lockScroll();
    } else {
      lockScroll();
    }
    place(target);
  }

  function next() {
    if (!state.active) return;
    if (state.index >= STEPS.length - 1) {
      finish(true);
      return;
    }
    state.index += 1;
    runStep();
  }

  function prev() {
    if (!state.active || state.index === 0) return;
    state.index -= 1;
    runStep();
  }

  function finish(completed) {
    if (!state.active) return;
    var returnHash = completed ? '#/overview' : (state.savedRoute || '#/overview');
    destroy();
    if (completed) {
      try { localStorage.setItem(STORAGE_KEY, '1'); } catch (err) { /* noop */ }
      if (root.UI && UI.toast) UI.toast('Обучение пройдено — можно работать');
    }
    if (root.location.hash !== returnHash) root.location.hash = returnHash;
    else if (root.App && root.App.render) root.App.render();
  }

  function runStep() {
    showStep().catch(function () {
      if (state.active) place(null);
    });
  }

  function start() {
    if (state.active) return;
    if (root.UI && UI.isModalOpen && UI.isModalOpen()) UI.closeModal();
    state.active = true;
    state.index = 0;
    state.savedRoute = currentHash();
    state.lastFocus = document.activeElement;
    document.body.classList.add('tour-active');
    build();
    runStep();
  }

  function isActive() {
    return state.active;
  }

  function isDone() {
    try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch (err) { return false; }
  }

  function introWasShown() {
    try {
      return isDone() ||
        localStorage.getItem(INTRO_SEEN_KEY) === '1' ||
        localStorage.getItem(INTRO_DISMISSED_KEY) === '1';
    } catch (err) {
      return false;
    }
  }

  function claimIntro() {
    if (introWasShown()) return false;
    try { localStorage.setItem(INTRO_SEEN_KEY, '1'); } catch (err) { /* noop */ }
    return true;
  }

  function dismissIntro() {
    try {
      localStorage.setItem(INTRO_SEEN_KEY, '1');
      localStorage.setItem(INTRO_DISMISSED_KEY, '1');
    } catch (err) { /* noop */ }
  }

  root.Tour = {
    start: start,
    isActive: isActive,
    isDone: isDone,
    claimIntro: claimIntro,
    dismissIntro: dismissIntro,
    introWasShown: introWasShown,
    steps: STEPS.length
  };
})(typeof self !== 'undefined' ? self : this);
