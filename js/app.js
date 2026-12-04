/* Слой — приложение: роутер, события, действия. */
(function (root) {
  'use strict';

  var App = root.App = {};
  var db = null;
  var pendingConfirm = null;

  var NAV = [
    { route: 'overview', icon: 'grid', label: 'Обзор', href: '#/overview' },
    { route: 'orders', icon: 'layers', label: 'Заказы', href: '#/orders' },
    { route: 'plastic', icon: 'spool', label: 'Пластик', href: '#/plastic/stock' },
    { route: 'printers', icon: 'printer', label: 'Принтеры', href: '#/printers' },
    { route: 'maintenance', icon: 'wrench', label: 'Обслуживание', href: '#/maintenance' },
    { route: 'settings', icon: 'sliders', label: 'Настройки', href: '#/settings' }
  ];

  var VIEWS = {
    overview: 'overview',
    orders: 'orders',
    orderEditor: 'orderEditor',
    orderDetail: 'orderDetail',
    plastic: 'plastic',
    printers: 'printers',
    maintenance: 'maintenance',
    settings: 'settings'
  };

  /* ---------- утилиты ---------- */

  function money(value) { return Calc.fmtMoney(value, db.settings.currency); }

  function readForm(form) {
    var data = {};
    new FormData(form).forEach(function (value, key) {
      data[key] = typeof value === 'string' ? value.trim() : value;
    });
    return data;
  }

  function saveDb() {
    var ok = Store.save(db);
    if (!ok) UI.toast('Не удалось сохранить данные в браузере', 'error');
    return ok;
  }

  function go(hash) {
    if (root.location.hash === hash) render();
    else root.location.hash = hash;
  }

  function confirmAction(options, action) {
    pendingConfirm = action;
    UI.confirm(options);
  }

  function runPendingConfirm() {
    var action = pendingConfirm;
    pendingConfirm = null;
    UI.closeModal();
    if (typeof action === 'function') {
      try { action(); } catch (err) { UI.toast('Что-то пошло не так: ' + err.message, 'error'); }
    }
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', db.settings.theme === 'dark' ? 'dark' : 'light');
    var themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute('content', db.settings.theme === 'dark' ? '#08080a' : '#f4f1ea');
    var toggle = document.querySelector('[data-theme-toggle]');
    if (toggle) {
      toggle.setAttribute('aria-label', db.settings.theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    }
  }

  function renderNav() {
    var nav = document.getElementById('nav');
    if (!nav) return;
    nav.innerHTML = NAV.map(function (item) {
      return '<a class="nav-link" href="' + item.href + '" data-nav="' + item.route + '">' +
        UI.icon(item.icon) + '<span>' + item.label + '</span></a>';
    }).join('');
  }

  function setActiveNav(section) {
    document.querySelectorAll('[data-nav]').forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('data-nav') === section);
    });
  }

  /* ---------- роутинг ---------- */

  function parseRoute() {
    var raw = String(root.location.hash || '').replace(/^#\/?/, '');
    var queryIndex = raw.indexOf('?');
    var queryPart = queryIndex >= 0 ? raw.slice(queryIndex + 1) : '';
    var path = queryIndex >= 0 ? raw.slice(0, queryIndex) : raw;
    var parts = path.split('/').filter(Boolean);
    var route = { name: 'overview', parts: parts, query: new URLSearchParams(queryPart), id: null, sub: null };
    var head = parts[0];

    if (head === 'orders') {
      if (!parts[1]) route.name = 'orders';
      else if (parts[1] === 'new') route.name = 'orderEditor';
      else if (parts[2] === 'edit') { route.name = 'orderEditor'; route.id = parts[1]; }
      else { route.name = 'orderDetail'; route.id = parts[1]; }
    } else if (head === 'plastic') {
      route.name = 'plastic';
      route.sub = parts[1] || 'stock';
    } else if (head === 'printers') {
      route.name = 'printers';
    } else if (head === 'maintenance') {
      route.name = 'maintenance';
    } else if (head === 'settings') {
      route.name = 'settings';
    }
    return route;
  }

  function render() {
    var route = parseRoute();
    var view = VIEWS[route.name] || 'overview';
    var template = null;
    if (view === 'orderEditor') {
      template = App._orderTemplate || null;
      App._orderTemplate = null;
    }
    var ctx = { db: db, route: route, ui: App.ui, template: template };
    var page;
    try {
      page = Views[view](ctx);
    } catch (err) {
      page = {
        title: 'Ошибка',
        subtitle: 'Не удалось отрисовать раздел',
        actions: '',
        html: '<div class="panel">' + UI.empty('alert', 'Ошибка', String(err && err.message ? err.message : err)) + '</div>'
      };
      if (root.console) console.error(err);
    }
    document.getElementById('page-title').textContent = page.title || '';
    document.getElementById('page-subtitle').textContent = page.subtitle || '';
    document.getElementById('topbar-actions').innerHTML = page.actions || '';
    var viewEl = document.getElementById('view');
    viewEl.innerHTML = page.html || '';
    viewEl.scrollTop = 0;
    document.title = (page.title ? page.title + ' — ' : '') + 'Слой';
    var section = route.name === 'orderEditor' || route.name === 'orderDetail' ? 'orders' : route.name;
    setActiveNav(section);
    document.body.classList.remove('nav-open');
    if (typeof page.after === 'function') page.after();
  }

  /* ---------- модалки ---------- */

  function openSpoolModal(id) {
    var spool = id ? Calc.findSpool(db, id) : null;
    UI.openModal(spool ? 'Изменить катушку' : 'Новая катушка', UI.spoolForm(db, spool), { wide: true });
  }

  function openUsageModal(spoolId) {
    if (!(db.spools || []).length) {
      UI.toast('Сначала добавьте катушку пластика', 'error');
      return;
    }
    UI.openModal('Списать пластик', UI.usageForm(db, spoolId || null), { wide: true });
  }

  function openMaintenanceModal(id) {
    var record = id ? (db.maintenance || []).filter(function (r) { return r.id === id; })[0] : null;
    UI.openModal(record ? 'Изменить расход' : 'Расход на обслуживание', UI.maintenanceForm(db, record), { wide: true });
  }

  function openPrinterModal(id) {
    var printer = id ? (db.printers || []).filter(function (p) { return p.id === id; })[0] : null;
    UI.openModal(printer ? 'Изменить принтер' : 'Новый принтер', UI.printerForm(db, printer), { wide: true });
  }

  /* ---------- действия ---------- */

  function handleAction(action, el, event) {
    switch (action) {
      case 'close-modal': UI.closeModal(); break;
      case 'modal-backdrop':
        /* Закрываем только если кликнули именно по затемнению, а не по полям внутри окна */
        if (event && event.target === el) UI.closeModal();
        break;
      case 'confirm-yes': runPendingConfirm(); break;
      case 'toggle-mobile': document.body.classList.toggle('nav-open'); break;
      case 'start-tour':
        document.body.classList.remove('nav-open');
        if (root.Tour) {
          root.Tour.dismissIntro();
          root.Tour.start();
        }
        break;
      case 'dismiss-tour-intro':
        if (root.Tour) root.Tour.dismissIntro();
        render();
        break;
      case 'theme-toggle':
        db.settings.theme = db.settings.theme === 'dark' ? 'light' : 'dark';
        saveDb();
        applyTheme();
        if (parseRoute().name === 'settings') render();
        break;
      case 'open-spool-modal': openSpoolModal(el.getAttribute('data-id')); break;
      case 'open-usage-modal': openUsageModal(el.getAttribute('data-spool')); break;
      case 'open-maintenance-modal': openMaintenanceModal(el.getAttribute('data-id')); break;
      case 'open-printer-modal': openPrinterModal(el.getAttribute('data-id')); break;
      case 'open-order':
        if (event && event.target.closest('a,button,select,input')) return;
        go('#/orders/' + el.getAttribute('data-id'));
        break;
      case 'add-plastic-line':
        if (!(db.spools || []).length) { UI.toast('Сначала добавьте катушку пластика', 'error'); return; }
        var linesEl = document.getElementById('plastic-lines');
        if (linesEl) {
          linesEl.insertAdjacentHTML('beforeend', Views.orderLineRow(db, {}));
          updateOrderTotals();
        }
        break;
      case 'remove-plastic-line':
        var line = el.closest('.plastic-line');
        if (line) line.parentNode.removeChild(line);
        updateOrderTotals();
        break;
      case 'filter-orders':
        App.ui.ordersStatus = el.getAttribute('data-status') || 'all';
        render();
        break;
      case 'delete-order': {
        var orderId = el.getAttribute('data-id');
        var order = Store.findOrder(db, orderId);
        if (!order) return;
        confirmAction({
          title: 'Удалить заказ?',
          text: 'Заказ ' + order.number + ' исчезнет из истории. Списания пластика по нему вернутся на склад.',
          label: 'Удалить заказ'
        }, function () {
          var wasHere = String(root.location.hash).indexOf('#/orders/' + orderId) === 0;
          Store.deleteOrder(db, orderId);
          saveDb();
          UI.toast('Заказ удалён');
          if (wasHere) go('#/orders'); else render();
        });
        break;
      }
      case 'duplicate-order': {
        var copyId = el.getAttribute('data-id');
        var source = Store.findOrder(db, copyId);
        if (!source) return;
        App._orderTemplate = source;
        go('#/orders/new');
        break;
      }
      case 'print-order': root.print(); break;
      case 'delete-spool': {
        var spool = Calc.findSpool(db, el.getAttribute('data-id'));
        if (!spool) return;
        confirmAction({
          title: 'Удалить катушку?',
          text: '«' + spool.brand + ' · ' + spool.color + '» пропадёт со склада. История списаний и заказы сохранятся.',
          label: 'Удалить катушку'
        }, function () {
          db.spools = db.spools.filter(function (s) { return s.id !== spool.id; });
          saveDb();
          render();
          UI.toast('Катушка удалена');
        });
        break;
      }
      case 'delete-usage': {
        var usageId = el.getAttribute('data-id');
        var usage = (db.usage || []).filter(function (u) { return u.id === usageId; })[0];
        if (!usage || usage.source === 'order') return;
        confirmAction({
          title: 'Удалить списание?',
          text: 'Запись о расходе пластика будет удалена, остаток катушки пересчитается.',
          label: 'Удалить'
        }, function () {
          db.usage = db.usage.filter(function (u) { return u.id !== usageId; });
          saveDb();
          render();
          UI.toast('Списание удалено');
        });
        break;
      }
      case 'delete-maintenance': {
        var recId = el.getAttribute('data-id');
        var record = (db.maintenance || []).filter(function (r) { return r.id === recId; })[0];
        if (!record) return;
        confirmAction({
          title: 'Удалить расход?',
          text: 'Запись «' + (record.note || record.category) + '» на ' + money(record.amount) + ' будет удалена.',
          label: 'Удалить'
        }, function () {
          db.maintenance = db.maintenance.filter(function (r) { return r.id !== recId; });
          saveDb();
          render();
          UI.toast('Расход удалён');
        });
        break;
      }
      case 'delete-printer': {
        if ((db.printers || []).length <= 1) {
          UI.toast('Должен остаться хотя бы один принтер', 'error');
          return;
        }
        var printer = db.printers.filter(function (p) { return p.id === el.getAttribute('data-id'); })[0];
        if (!printer) return;
        confirmAction({
          title: 'Удалить принтер?',
          text: '«' + printer.name + '» будет удалён из настроек. История заказов и обслуживания сохранится.',
          label: 'Удалить принтер'
        }, function () {
          db.printers = db.printers.filter(function (p) { return p.id !== printer.id; });
          saveDb();
          render();
          UI.toast('Принтер удалён');
        });
        break;
      }
      case 'delete-category': {
        var name = el.getAttribute('data-name');
        db.maintenanceCategories = (db.maintenanceCategories || []).filter(function (c) { return c !== name; });
        saveDb();
        render();
        UI.toast('Категория удалена');
        break;
      }
      case 'dismiss-demo':
        db.meta.banner = false;
        saveDb();
        render();
        break;
      case 'clear-demo':
      case 'reset-all':
        confirmAction({
          title: 'Очистить все данные?',
          text: 'Заказы, пластик, обслуживание и настройки будут удалены из этого браузера. Действие нельзя отменить.',
          label: 'Очистить всё'
        }, function () {
          db = App.db = Store.defaults();
          Store.save(db);
          applyTheme();
          go('#/overview');
          UI.toast('Данные очищены — можно начинать');
        });
        break;
      case 'seed-demo':
        confirmAction({
          title: 'Загрузить демо-данные?',
          text: 'Текущие данные будут заменены демонстрационными: 8 заказов, 6 катушек пластика и расходы на обслуживание.',
          label: 'Загрузить демо',
          danger: false
        }, function () {
          db = App.db = Store.demo();
          Store.save(db);
          applyTheme();
          App.ui = {};
          go('#/overview');
          UI.toast('Демо-данные загружены');
        });
        break;
      case 'export-data':
        exportData();
        break;
      case 'import-data':
        var input = document.getElementById('import-file');
        if (input) input.click();
        break;
      /* ---------- формы ---------- */
      case 'submit-spool': break;
      default:
        if (action && action.indexOf('noop') !== 0 && root.console) console.warn('Неизвестное действие:', action);
    }
  }

  /* ---------- формы ---------- */

  function handleSubmit(form) {
    var type = form.getAttribute('data-form');
    var data = readForm(form);

    if (type === 'spool') {
      var brand = String(data.brand || '').trim();
      var price = Calc.num(data.pricePerSpool);
      var total = Calc.num(data.totalWeightG) || 1000;
      if (!brand) { UI.toast('Укажите бренд катушки', 'error'); return; }
      if (price <= 0) { UI.toast('Укажите цену катушки', 'error'); return; }
      var start = data.startRemainingG === '' ? total : Math.max(0, Calc.num(data.startRemainingG));
      var spool = {
        id: data.id || Calc.uid('sp'),
        brand: brand,
        material: data.material || 'PLA',
        color: String(data.color || '').trim() || Calc.material(data.material).name,
        colorHex: data.colorHex || Calc.material(data.material).color,
        totalWeightG: total,
        pricePerSpool: price,
        startRemainingG: start,
        purchasedAt: data.purchasedAt || Calc.todayISO(),
        note: data.note || ''
      };
      if (data.id) {
        var idx = db.spools.findIndex(function (s) { return s.id === data.id; });
        if (idx >= 0) db.spools[idx] = spool; else db.spools.push(spool);
      } else {
        db.spools.unshift(spool);
      }
      saveDb();
      UI.closeModal();
      render();
      UI.toast(data.id ? 'Катушка обновлена' : 'Катушка добавлена');
      return;
    }

    if (type === 'usage') {
      var targetSpool = Calc.findSpool(db, data.spoolId);
      var grams = Calc.num(data.grams);
      if (!targetSpool) { UI.toast('Выберите катушку', 'error'); return; }
      if (grams <= 0) { UI.toast('Укажите количество граммов', 'error'); return; }
      var remaining = Calc.spoolRemainingG(targetSpool, db);
      Store.addManualUsage(db, { spoolId: targetSpool.id, grams: grams, date: data.date, note: data.note });
      saveDb();
      UI.closeModal();
      render();
      UI.toast(grams > remaining
        ? 'Списано ' + Calc.fmtGrams(grams) + ' — остаток ушёл в минус'
        : 'Списано ' + Calc.fmtGrams(grams) + ' с катушки', grams > remaining ? 'warn' : 'success');
      return;
    }

    if (type === 'maintenance') {
      var amount = Calc.num(data.amount);
      if (amount <= 0) { UI.toast('Укажите сумму расхода', 'error'); return; }
      var printer = (db.printers || []).filter(function (p) { return p.id === data.printerId; })[0];
      var record = {
        id: data.id || Calc.uid('mt'),
        date: data.date || Calc.todayISO(),
        printerId: printer ? printer.id : null,
        printerName: printer ? printer.name : 'Без принтера',
        category: data.category || 'Прочее',
        amount: amount,
        note: data.note || ''
      };
      if (data.id) {
        var ridx = db.maintenance.findIndex(function (r) { return r.id === data.id; });
        if (ridx >= 0) db.maintenance[ridx] = record; else db.maintenance.push(record);
      } else {
        db.maintenance.push(record);
      }
      saveDb();
      UI.closeModal();
      render();
      UI.toast(data.id ? 'Расход обновлён' : 'Расход добавлен');
      return;
    }

    if (type === 'printer') {
      var printerName = String(data.name || '').trim();
      if (!printerName) { UI.toast('Укажите название принтера', 'error'); return; }
      var printerData = {
        id: data.id || Calc.uid('prn'),
        name: printerName,
        powerW: Math.max(0, Calc.num(data.powerW)),
        serviceRate: Math.max(0, Calc.num(data.serviceRate)),
        purchasePrice: Math.max(0, Calc.num(data.purchasePrice)),
        purchaseDate: data.purchaseDate || ''
      };
      if (data.id) {
        var pidx = db.printers.findIndex(function (p) { return p.id === data.id; });
        if (pidx >= 0) db.printers[pidx] = printerData; else db.printers.push(printerData);
      } else {
        db.printers.push(printerData);
      }
      saveDb();
      UI.closeModal();
      render();
      UI.toast(data.id ? 'Принтер обновлён' : 'Принтер добавлен');
      return;
    }

    if (type === 'settings') {
      db.settings.currency = String(data.currency || '₽').slice(0, 4) || '₽';
      db.settings.laborRate = Math.max(0, Calc.num(data.laborRate));
      db.settings.electricityTariff = Math.max(0, Calc.num(data.electricityTariff));
      db.settings.defaultMarkup = Calc.num(data.defaultMarkup);
      db.settings.theme = data.theme === 'dark' ? 'dark' : 'light';
      saveDb();
      applyTheme();
      render();
      UI.toast('Настройки сохранены');
      return;
    }

    if (type === 'category') {
      var categoryName = String(data.name || '').trim();
      if (!categoryName) { UI.toast('Введите название категории', 'error'); return; }
      if ((db.maintenanceCategories || []).indexOf(categoryName) >= 0) {
        UI.toast('Такая категория уже есть', 'error');
        return;
      }
      db.maintenanceCategories.push(categoryName);
      saveDb();
      render();
      UI.toast('Категория добавлена');
      return;
    }

    if (type === 'order-status') {
      var changed = Store.setOrderStatus(db, data.id, data.status);
      if (!changed) { UI.toast('Не удалось изменить статус', 'error'); return; }
      saveDb();
      render();
      UI.toast('Статус: ' + Calc.statusLabel(data.status));
      return;
    }

    if (type === 'order') {
      handleOrderSubmit(form);
      return;
    }
  }

  function handleOrderSubmit(form) {
    var data = readForm(form);
    var title = String(data.title || '').trim();
    if (!title) {
      UI.toast('Укажите название заказа', 'error');
      var titleInput = form.querySelector('[name="title"]');
      if (titleInput) titleInput.focus();
      return;
    }
    var lines = [];
    form.querySelectorAll('.plastic-line').forEach(function (row) {
      var spoolSelect = row.querySelector('.line-spool');
      var gramsInput = row.querySelector('.line-grams');
      var spoolId = spoolSelect ? spoolSelect.value : '';
      var grams = Calc.num(gramsInput ? gramsInput.value : 0);
      if (spoolId && grams > 0) lines.push({ spoolId: spoolId, grams: grams });
    });
    var priceOverride = String(data.price || '').trim();
    if (!lines.length && Calc.num(priceOverride) <= 0) {
      UI.toast('Добавьте пластик или укажите цену клиенту', 'error');
      return;
    }
    if (data.number) {
      var duplicate = (db.orders || []).some(function (o) {
        return o.number === String(data.number).trim() && o.id !== data.id;
      });
      if (duplicate) {
        UI.toast('Заказ с таким номером уже есть', 'error');
        return;
      }
    }
    var order = Store.upsertOrder(db, {
      id: data.id || null,
      number: data.number,
      date: data.date,
      client: data.client,
      title: title,
      status: data.status,
      printerId: data.printerId,
      printHours: data.printHours,
      laborHours: data.laborHours,
      otherCost: data.otherCost,
      otherNote: data.otherNote,
      markup: data.markup,
      priceOverride: priceOverride === '' ? null : priceOverride,
      note: data.note,
      lines: lines
    });
    saveDb();
    UI.toast(order.id && data.id ? 'Заказ сохранён' : 'Заказ создан');
    go('#/orders/' + order.id);
  }

  /* ---------- живые расчёты ---------- */

  function setSum(form, name, value) {
    var el = form.querySelector('[data-sum="' + name + '"]');
    if (el) el.textContent = value;
  }

  App.updateOrderTotals = function () {
    var form = document.getElementById('order-form');
    if (!form) return;
    var plasticCost = 0;
    var plasticGrams = 0;
    form.querySelectorAll('.plastic-line').forEach(function (row) {
      var select = row.querySelector('.line-spool');
      var option = select && select.selectedOptions ? select.selectedOptions[0] : null;
      var cpg = option ? Calc.num(option.getAttribute('data-cpg')) : 0;
      var grams = Calc.num(row.querySelector('.line-grams').value);
      plasticCost += grams * cpg;
      plasticGrams += grams;
      var costEl = row.querySelector('.line-cost');
      if (costEl) costEl.textContent = money(grams * cpg);
      var swatch = row.querySelector('.swatch-line');
      if (swatch && option) swatch.style.setProperty('--swatch', option.getAttribute('data-color') || '#999');
    });
    var printerSelect = form.querySelector('[name="printerId"]');
    var printer = (db.printers || []).filter(function (p) { return p.id === (printerSelect ? printerSelect.value : null); })[0] ||
      (db.printers || [])[0] || null;
    var printerInfo = form.querySelector('[data-printer-info]');
    if (printerInfo && printer) printerInfo.textContent = Calc.fmtNum(printer.powerW, 0) + ' Вт · обслуживание ' + money(printer.serviceRate) + '/ч';

    var priceInput = form.querySelector('[name="price"]');
    var totals = Calc.orderTotals({
      plasticCost: plasticCost,
      printHours: form.querySelector('[name="printHours"]').value,
      powerW: printer ? printer.powerW : 0,
      electricityTariff: db.settings.electricityTariff,
      serviceRate: printer ? printer.serviceRate : 0,
      laborHours: form.querySelector('[name="laborHours"]').value,
      laborRate: db.settings.laborRate,
      otherCost: form.querySelector('[name="otherCost"]').value,
      markup: form.querySelector('[name="markup"]').value,
      priceOverride: priceInput ? priceInput.value : ''
    });

    var lineCostEl = form.querySelector('[data-line-total="plastic-cost"]');
    if (lineCostEl) lineCostEl.textContent = money(totals.plasticCost);
    var lineGramsEl = form.querySelector('[data-line-total="plastic-grams"]');
    if (lineGramsEl) lineGramsEl.textContent = Calc.fmtGrams(plasticGrams);
    setSum(form, 'plastic-cost', money(totals.plasticCost));
    setSum(form, 'electricity', money(totals.electricityCost));
    setSum(form, 'service', money(totals.serviceCost));
    setSum(form, 'labor', money(totals.laborCost));
    setSum(form, 'other', money(totals.otherCost));
    setSum(form, 'total-cost', money(totals.totalCost));
    setSum(form, 'price', money(totals.price));
    setSum(form, 'profit', money(totals.profit));
    setSum(form, 'margin', Calc.fmtPct(totals.marginPercent));

    var printerNameEl = form.querySelector('[data-sum="printer"]');
    if (printerNameEl) printerNameEl.textContent = printer ? printer.name : '—';
    var printHoursValue = Calc.num(form.querySelector('[name="printHours"]').value);
    var laborHoursValue = Calc.num(form.querySelector('[name="laborHours"]').value);
    var totalTime = Calc.round(printHoursValue + laborHoursValue, 2);
    var timeEl = form.querySelector('[data-sum="time"]');
    if (timeEl) {
      timeEl.textContent = totalTime > 0 ? Calc.fmtHours(totalTime) : '—';
      timeEl.title = totalTime > 0
        ? Calc.fmtNum(printHoursValue, 1) + ' ч печати + ' + Calc.fmtNum(laborHoursValue, 1) + ' ч работы'
        : '';
    }
    var hint = form.querySelector('[data-sum="price-hint"]');
    if (hint) {
      hint.textContent = priceInput && String(priceInput.value).trim() !== ''
        ? 'Цена задана вручную. Очистите поле, чтобы посчитать по наценке.'
        : 'Цена посчитана автоматически: себестоимость + ' + Calc.fmtNum(Calc.num(form.querySelector('[name="markup"]').value), 0) + '% наценки.';
    }
  };

  function filterOrders(value) {
    var query = String(value || '').toLowerCase();
    var rows = document.querySelectorAll('tr[data-search]');
    var visible = 0;
    rows.forEach(function (row) {
      var match = !query || String(row.getAttribute('data-search') || '').indexOf(query) >= 0;
      row.hidden = !match;
      if (match) visible += 1;
    });
    var noResults = document.querySelector('.no-results');
    if (noResults) noResults.hidden = visible > 0;
    var cards = document.querySelectorAll('.order-card');
    var cardsVisible = 0;
    cards.forEach(function (card) {
      var match = !query || String(card.getAttribute('data-search') || '').indexOf(query) >= 0;
      card.hidden = !match;
      if (match) cardsVisible += 1;
    });
    var cardsEmpty = document.querySelector('.order-cards-empty');
    if (cardsEmpty) cardsEmpty.hidden = cardsVisible > 0;
  }

  function updateUsageHint(select) {
    var form = select.closest('form');
    if (!form) return;
    var spool = Calc.findSpool(db, select.value);
    var hint = form.querySelector('[data-usage-hint]');
    if (hint) {
      hint.textContent = spool
        ? 'Сейчас на катушке: ' + Calc.fmtGrams(Math.max(0, Calc.spoolRemainingG(spool, db)))
        : '';
    }
  }

  /* ---------- данные ---------- */

  function exportData() {
    var payload = JSON.stringify(db, null, 2);
    var blob = new Blob([payload], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'sloi-backup-' + Calc.todayISO() + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    UI.toast('Копия сохранена в файл');
  }

  function importFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var parsed;
      try {
        parsed = JSON.parse(String(reader.result));
      } catch (err) {
        UI.toast('Не удалось прочитать файл: это не JSON', 'error');
        return;
      }
      if (!parsed || typeof parsed !== 'object' ||
          !Array.isArray(parsed.spools) || !Array.isArray(parsed.orders)) {
        UI.toast('Файл не похож на резервную копию «Слоя»', 'error');
        return;
      }
      var imported = Store.normalize(parsed);
      imported.meta.demo = false;
      imported.meta.banner = false;
      confirmAction({
        title: 'Загрузить резервную копию?',
        text: 'Текущие данные будут заменены данными из файла: ' + imported.orders.length + ' заказов, ' +
          imported.spools.length + ' катушек, ' + imported.maintenance.length + ' записей обслуживания.',
        label: 'Загрузить',
        danger: false
      }, function () {
        db = App.db = imported;
        Store.save(db);
        applyTheme();
        App.ui = {};
        go('#/overview');
        UI.toast('Данные загружены');
      });
    };
    reader.onerror = function () { UI.toast('Не удалось прочитать файл', 'error'); };
    reader.readAsText(file);
  }

  /* ---------- события ---------- */

  function bindEvents() {
    document.addEventListener('click', function (event) {
      var actionEl = event.target.closest('[data-action]');
      if (actionEl) {
        handleAction(actionEl.getAttribute('data-action'), actionEl, event);
        return;
      }
      if (event.target.closest('a[href^="#/"]')) document.body.classList.remove('nav-open');
    });

    document.addEventListener('submit', function (event) {
      var form = event.target.closest('form[data-form]');
      if (!form) return;
      event.preventDefault();
      handleSubmit(form);
    });

    document.addEventListener('input', function (event) {
      if (event.target.closest('#order-form')) {
        App.updateOrderTotals();
        return;
      }
      if (event.target.matches('[data-order-search]')) {
        App.ui.ordersQuery = event.target.value;
        filterOrders(event.target.value);
      }
    });

    document.addEventListener('change', function (event) {
      if (event.target.matches('[data-status-order]')) {
        var statusOrderId = event.target.getAttribute('data-status-order');
        var changedOrder = Store.setOrderStatus(db, statusOrderId, event.target.value);
        if (changedOrder) {
          saveDb();
          render();
          UI.toast('Статус: ' + Calc.statusLabel(event.target.value));
        }
        return;
      }
      if (event.target.matches('[data-filter-printer]')) {
        var printerValue = event.target.value;
        App.go(printerValue === 'all' ? '#/orders' : '#/orders?printer=' + encodeURIComponent(printerValue));
        return;
      }
      if (event.target.matches('[data-filter-usage]')) {
        App.ui.usageMaterial = event.target.value;
        render();
        return;
      }
      if (event.target.matches('[data-filter-maint]')) {
        App.ui.maintCategory = event.target.value;
        render();
        return;
      }
      if (event.target.matches('[data-usage-spool]')) {
        updateUsageHint(event.target);
        return;
      }
      if (event.target.closest('#order-form')) App.updateOrderTotals();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        if (UI.isModalOpen()) { UI.closeModal(); pendingConfirm = null; }
        else document.body.classList.remove('nav-open');
      }
    });

    root.addEventListener('hashchange', function () {
      if (UI.isModalOpen()) UI.closeModal();
      pendingConfirm = null;
      render();
    });

    var importInput = document.getElementById('import-file');
    if (importInput) {
      importInput.addEventListener('change', function () {
        var file = importInput.files && importInput.files[0];
        importInput.value = '';
        importFile(file);
      });
    }

    var scrim = document.querySelector('.scrim');
    if (scrim) scrim.addEventListener('click', function () { document.body.classList.remove('nav-open'); });
  }

  /* ---------- запуск ---------- */

  function init() {
    App.ui = {};
    var loaded = Store.load();
    var firstRun = !loaded;
    db = App.db = loaded || Store.demo();
    if (firstRun) Store.save(db);
    App.firstRun = firstRun;

    renderNav();
    applyTheme();
    bindEvents();
    if (!root.location.hash) {
      try { root.history.replaceState(null, '', '#/overview'); } catch (err) { /* noop */ }
    }
    render();

    if (!Store.save(db)) {
      setTimeout(function () {
        UI.toast('Браузер не сохраняет данные — изменения пропадут после обновления', 'warn');
      }, 800);
    }
  }

  App.render = render;
  App.go = go;
  App.filterOrders = filterOrders;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof self !== 'undefined' ? self : this);
