/* Слой — раздел «Заказы»: история, расчёт, карточка заказа. */
(function (root) {
  'use strict';
  var Views = root.Views = root.Views || {};

  function moneyFn(db) {
    return function (v) { return Calc.fmtMoney(v, db.settings.currency); };
  }
  function str(value) { return UI.esc(value === null || value === undefined ? '' : value); }

  function sortOrders(list) {
    return list.slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || '')) ||
        String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
  }

  /* ---------- список заказов ---------- */

  Views.orders = function (ctx) {
    var db = ctx.db;
    var ui = ctx.ui || {};
    var m = moneyFn(db);
    var stats = Calc.orderStats(db);
    var activeStatus = ui.ordersStatus || 'all';
    var query = ui.ordersQuery || '';
    var urlPrinter = ctx.route.query ? ctx.route.query.get('printer') : null;
    var printerFilter = urlPrinter && (db.printers || []).some(function (p) { return p.id === urlPrinter; })
      ? urlPrinter : 'all';
    var filterPrinter = (db.printers || []).filter(function (p) { return p.id === printerFilter; })[0] || null;
    var all = sortOrders(db.orders || []);
    var list = activeStatus === 'all' ? all : all.filter(function (o) { return o.status === activeStatus; });
    if (printerFilter !== 'all') {
      list = list.filter(function (o) {
        return o.printerId === printerFilter || (filterPrinter && o.printerName === filterPrinter.name);
      });
    }
    var inWork = (stats.counts.new || 0) + (stats.counts.printing || 0);

    var printerOptions = '<option value="all">Все принтеры</option>' + (db.printers || []).map(function (p) {
      return '<option value="' + str(p.id) + '"' + (p.id === printerFilter ? ' selected' : '') + '>' + str(p.name) + '</option>';
    }).join('');

    var filters = ['all'].concat(Calc.STATUS_LIST.map(function (s) { return s.key; }));
    var filterHtml = filters.map(function (key) {
      var label = key === 'all' ? 'Все' : Calc.statusLabel(key);
      var count = key === 'all' ? stats.count : (stats.counts[key] || 0);
      return '<button type="button" class="chip' + (key === activeStatus ? ' is-active' : '') + '" data-action="filter-orders" data-status="' + key + '">' +
        str(label) + '<span class="chip-count">' + count + '</span></button>';
    }).join('');

    var rows = list.map(function (o) {
      var search = [o.number, o.client, o.title, o.printerName, Calc.statusLabel(o.status)].join(' ').toLowerCase();
      var totalHours = Calc.orderTotalHours(o);
      var timeTitle = Calc.fmtNum(o.printHours || 0, 1) + ' ч печати + ' + Calc.fmtNum(o.laborHours || 0, 1) + ' ч работы';
      return '<tr data-action="open-order" data-id="' + str(o.id) + '" data-search="' + str(search) + '">' +
        '<td><div class="order-cell"><span class="order-ref">' + str(o.number) + '</span><span class="order-name">' + str(o.title || 'Без названия') + '</span></div></td>' +
        '<td class="muted">' + Calc.fmtDate(o.date) + '</td>' +
        '<td>' + (o.client ? str(o.client) : '<span class="muted">—</span>') + '</td>' +
        '<td><span class="printer-cell" title="' + str(o.printerName || '') + '">' + UI.icon('printer') + str(o.printerName || '—') + '</span></td>' +
        '<td>' + quickStatus(o) + '</td>' +
        '<td class="num">' + Calc.fmtGrams(o.plasticGrams || 0) +
          '<span class="cell-sub" title="' + str(timeTitle) + '">' + (totalHours ? Calc.fmtHours(totalHours) : '—') + ' на заказ</span></td>' +
        '<td class="num strong">' + m(o.price || 0) + '<span class="cell-sub">себест. ' + m(o.totalCost || 0) + '</span></td>' +
        '<td class="num ' + ((o.profit || 0) >= 0 ? 'pos' : 'neg') + '">' + m(o.profit || 0) +
          '<span class="cell-sub">' + Calc.fmtPct(o.marginPercent || 0) + '</span></td>' +
        '<td class="row-actions">' +
          '<a class="icon-btn" href="#/orders/' + str(o.id) + '/edit" title="Изменить" aria-label="Изменить">' + UI.icon('pencil') + '</a>' +
          '<button type="button" class="icon-btn icon-btn--danger" data-action="delete-order" data-id="' + str(o.id) + '" title="Удалить" aria-label="Удалить">' + UI.icon('trash') + '</button>' +
        '</td>' +
      '</tr>';
    }).join('');

    var tableHtml;
    if (!all.length) {
      tableHtml = '<div class="panel">' + UI.empty('layers', 'Заказов пока нет',
        'Создайте первый заказ: укажите пластик в граммах, часы печати и работы — цена и прибыль посчитаются сами.',
        '<a class="btn primary" href="#/orders/new">' + UI.icon('plus') + 'Новый заказ</a>') + '</div>';
    } else {
      var cards = list.map(function (o) {
        var cardSearch = [o.number, o.client, o.title, o.printerName, Calc.statusLabel(o.status)].join(' ').toLowerCase();
        return '<div class="order-card" data-action="open-order" data-id="' + str(o.id) + '" data-search="' + str(cardSearch) + '">' +
          '<div class="order-card-head"><span class="order-ref">' + str(o.number) + '</span>' + quickStatus(o) + '</div>' +
          '<div class="order-card-title">' + str(o.title || 'Без названия') + '</div>' +
          '<div class="order-card-meta"><span>' + Calc.fmtDate(o.date) + '</span>' +
            (o.client ? '<span>' + str(o.client) + '</span>' : '') +
            '<span>' + str(o.printerName || '—') + '</span>' +
            '<span>' + Calc.fmtGrams(o.plasticGrams || 0) + '</span>' +
            '<span>' + (Calc.orderTotalHours(o) ? Calc.fmtHours(Calc.orderTotalHours(o)) : '—') + '</span></div>' +
          '<div class="order-card-foot">' +
            '<div class="oc-metric"><span>Себест.</span><strong>' + m(o.totalCost || 0) + '</strong></div>' +
            '<div class="oc-metric"><span>Цена</span><strong>' + m(o.price || 0) + '</strong></div>' +
            '<div class="oc-metric"><span>Прибыль</span><strong class="' + ((o.profit || 0) >= 0 ? 'pos' : 'neg') + '">' + m(o.profit || 0) + '</strong></div>' +
            '<a class="icon-btn" href="#/orders/' + str(o.id) + '/edit" title="Изменить" aria-label="Изменить">' + UI.icon('pencil') + '</a>' +
          '</div>' +
        '</div>';
      }).join('');
      tableHtml = '<div class="panel table-panel">' +
        '<div class="table-toolbar">' +
          '<div class="chips">' + filterHtml + '</div>' +
          '<div class="toolbar-filters">' +
            '<label class="select-field"><span>Принтер</span><select class="input input--sm" data-filter-printer>' + printerOptions + '</select></label>' +
            '<label class="search-field">' + UI.icon('search') +
            '<input type="search" data-order-search placeholder="Клиент, принтер или номер" value="' + str(query) + '">' +
            '</label>' +
          '</div>' +
        '</div>' +
        '<div class="order-cards">' + cards + '<div class="order-cards-empty" hidden><span class="muted">Ничего не найдено — попробуйте другой запрос.</span></div></div>' +
        '<div class="table-wrap orders-table-wrap">' +
          '<table class="table">' +
            '<thead><tr>' +
              '<th>Заказ</th><th>Дата</th><th>Клиент</th><th>Принтер</th><th>Статус</th>' +
              '<th class="num">Пластик / время</th><th class="num">Цена</th><th class="num">Прибыль</th><th></th>' +
            '</tr></thead>' +
            '<tbody>' + rows +
              '<tr class="no-results" hidden><td colspan="9"><span class="muted">Ничего не найдено — попробуйте другой запрос.</span></td></tr>' +
            '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>';
    }

    var html = '<div class="stat-grid stat-grid--4">' +
      miniStat('Заказов', stats.count, inWork + ' в работе · ' + (stats.counts.cancelled || 0) + ' отменено', 'layers') +
      miniStat('Выручка', m(stats.revenue), 'средний чек ' + m(stats.avgCheck), 'ruble') +
      miniStat('Себестоимость', m(stats.cost), 'пластик ' + m(stats.plasticCost || 0), 'chart') +
      miniStat('Прибыль', m(stats.profit), 'маржа ' + Calc.fmtPct(stats.margin), 'trend-up', stats.profit < 0) +
      '</div>' + tableHtml;

    return {
      title: 'Заказы',
      subtitle: 'Расчёт стоимости и история заказов',
      actions: '<a class="btn primary" href="#/orders/new">' + UI.icon('plus') + 'Новый заказ</a>',
      html: html,
      after: function () {
        if (root.App && root.App.filterOrders && ui.ordersQuery) root.App.filterOrders(ui.ordersQuery);
      }
    };
  };

  function quickStatus(order) {
    var options = Calc.STATUS_LIST.map(function (s) {
      return '<option value="' + s.key + '"' + (s.key === order.status ? ' selected' : '') + '>' + str(s.label) + '</option>';
    }).join('');
    return '<span class="status-quick status-quick--' + str(order.status) + '">' +
      '<select data-status-order="' + str(order.id) + '" aria-label="Статус заказа">' + options + '</select></span>';
  }

  function miniStat(label, value, sub, iconName, negative) {
    return '<div class="stat-card stat-card--compact">' +
      '<div class="stat-top"><span class="stat-label">' + str(label) + '</span><span class="stat-icon">' + UI.icon(iconName) + '</span></div>' +
      '<div class="stat-value' + (negative ? ' neg' : '') + '">' + value + '</div>' +
      '<div class="stat-sub">' + sub + '</div>' +
      '</div>';
  }

  /* ---------- строка пластика в редакторе ---------- */

  Views.orderLineRow = function (db, line) {
    line = line || {};
    var spools = db.spools || [];
    var options = spools.map(function (sp) {
      var remaining = Calc.spoolRemainingG(sp, db);
      var cpg = Calc.costPerGram(sp);
      var meta = Calc.material(sp.material);
      var selected = line.spoolId === sp.id ? ' selected' : '';
      return '<option value="' + str(sp.id) + '"' + selected +
        ' data-cpg="' + cpg + '" data-color="' + str(sp.colorHex || meta.color) + '"' +
        ' data-available="' + remaining + '">' +
        str(UI.spoolLabel(sp)) + ' · остаток ' + Calc.fmtGrams(remaining) + '</option>';
    }).join('');
    if (line.spoolId && !spools.some(function (sp) { return sp.id === line.spoolId; })) {
      options = '<option value="' + str(line.spoolId) + '" selected data-cpg="' + (line.costPerGram || 0) + '" data-color="' + str(line.colorHex || '#999') + '" data-available="0">' +
        str((line.material || 'Пластик') + ' · ' + (line.color || '') + ' · катушка удалена') + '</option>' + options;
    }
    var cpg = line.costPerGram || 0;
    var grams = line.grams || '';
    var cost = grams ? Calc.fmtMoney(Calc.num(grams) * cpg, db.settings.currency) : '0 ' + db.settings.currency;
    return '<div class="plastic-line">' +
      '<span class="swatch-line" style="--swatch:' + str(line.colorHex || '#999') + '"></span>' +
      '<select class="input line-spool" name="lineSpool" aria-label="Пластик">' + options + '</select>' +
      '<div class="grams-field"><input class="input line-grams" name="lineGrams" type="number" min="0" step="1" value="' + str(grams) + '" placeholder="0" inputmode="decimal"><span>г</span></div>' +
      '<span class="line-cost">' + cost + '</span>' +
      '<button type="button" class="icon-btn icon-btn--danger" data-action="remove-plastic-line" title="Убрать пластик" aria-label="Убрать">' + UI.icon('x') + '</button>' +
      '</div>';
  };

  /* ---------- редактор заказа ---------- */

  Views.orderEditor = function (ctx) {
    var db = ctx.db;
    var m = moneyFn(db);
    var id = ctx.route.id || null;
    var existing = id ? Store.findOrder(db, id) : null;
    if (id && !existing) return notFound(ctx);

    var today = Calc.todayISO();
    var template = ctx.template || null;
    var queryPrinter = ctx.route.query ? ctx.route.query.get('printer') : null;
    var presetPrinterId = queryPrinter && db.printers.some(function (p) { return p.id === queryPrinter; })
      ? queryPrinter : ((db.printers[0] || {}).id);
    var o = existing || {
      id: null,
      number: Store.nextOrderNumber(db, today),
      date: today,
      client: '',
      title: '',
      status: 'new',
      printerId: presetPrinterId,
      plasticLines: [],
      printHours: '',
      laborHours: '',
      otherCost: '',
      otherNote: '',
      markup: db.settings.defaultMarkup,
      price: '',
      note: ''
    };
    if (!existing && template) {
      o = {
        id: null,
        number: Store.nextOrderNumber(db, today),
        date: today,
        client: template.client || '',
        title: template.title || '',
        status: 'new',
        printerId: template.printerId || presetPrinterId,
        plasticLines: (template.plasticLines || []).slice(),
        printHours: template.printHours || '',
        laborHours: template.laborHours || '',
        otherCost: template.otherCost || '',
        otherNote: template.otherNote || '',
        markup: template.markup || db.settings.defaultMarkup,
        price: '',
        note: template.note || ''
      };
    }
    if (!o.plasticLines) o.plasticLines = [];
    var printer = db.printers.filter(function (p) { return p.id === o.printerId; })[0] || db.printers[0] || null;
    var lineRows = o.plasticLines.map(function (line) { return Views.orderLineRow(db, line); }).join('');
    if (!lineRows && db.spools.length) lineRows = Views.orderLineRow(db, {});
    var printerOptions = db.printers.map(function (p) {
      return '<option value="' + str(p.id) + '"' + (p.id === (printer && printer.id) ? ' selected' : '') + '>' + str(p.name) + '</option>';
    }).join('');
    var priceValue = existing ? o.price : '';

    var plasticSection;
    if (!db.spools.length) {
      plasticSection = '<div class="callout">' + UI.icon('spool') +
        '<div><strong>На складе нет пластика.</strong> Добавьте катушку — после этого можно будет указать расход в заказе.<br>' +
        '<a href="#/plastic/stock">Перейти в раздел «Пластик»</a></div></div>';
    } else {
      plasticSection = '<div id="plastic-lines" class="plastic-lines">' + lineRows + '</div>' +
        '<div class="lines-foot">' +
          '<button type="button" class="btn ghost sm" data-action="add-plastic-line">' + UI.icon('plus') + 'Добавить пластик</button>' +
          '<div class="lines-total">Итого: <strong data-line-total="plastic-grams">0 г</strong> · <strong data-line-total="plastic-cost">0</strong></div>' +
        '</div>';
    }

    var html = '<form id="order-form" class="order-form" data-form="order" novalidate>' +
      (existing ? '<input type="hidden" name="id" value="' + str(existing.id) + '">' : '') +
      '<div class="editor-grid">' +
        '<div class="editor-main">' +

          '<section class="panel">' +
            '<div class="panel-head"><div><h2>Заказ</h2><span class="panel-note">кому и что печатаем</span></div></div>' +
            '<div class="form-grid form-grid--2">' +
              '<label class="field"><span class="field-label">Номер заказа</span><input class="input" name="number" value="' + str(o.number) + '" maxlength="30"></label>' +
              '<label class="field"><span class="field-label">Дата</span><input class="input" type="date" name="date" value="' + str(o.date) + '"></label>' +
              '<label class="field field--wide"><span class="field-label">Название заказа</span><input class="input" name="title" value="' + str(o.title) + '" placeholder="Например: корпус датчика" maxlength="120" required></label>' +
              '<label class="field"><span class="field-label">Клиент</span><input class="input" name="client" value="' + str(o.client) + '" placeholder="Имя или организация" maxlength="80"></label>' +
              '<label class="field"><span class="field-label">Статус</span><select class="input" name="status">' + UI.statusOptions(o.status) + '</select></label>' +
              '<label class="field"><span class="field-label">Принтер</span><select class="input" name="printerId">' + printerOptions + '</select>' +
                '<span class="hint" data-printer-info>' + (printer ? printer.powerW + ' Вт · обслуживание ' + m(printer.serviceRate) + '/ч' : '') + '</span></label>' +
              '<label class="field"><span class="field-label">Комментарий</span><input class="input" name="note" value="' + str(o.note) + '" placeholder="Пожелания клиента, особенности печати" maxlength="160"></label>' +
            '</div>' +
          '</section>' +

          '<section class="panel">' +
            '<div class="panel-head"><div><h2>Пластик</h2><span class="panel-note">какой пластик и сколько граммов</span></div>' +
              '<a class="panel-link" href="#/plastic/stock">Склад' + UI.icon('arrow-right') + '</a></div>' +
            plasticSection +
          '</section>' +

          '<section class="panel">' +
            '<div class="panel-head"><div><h2>Печать и работа</h2><span class="panel-note">электричество и время посчитаются сами</span></div></div>' +
            '<div class="form-grid form-grid--2">' +
              '<label class="field"><span class="field-label">Время печати, ч</span><input class="input" type="number" name="printHours" min="0" step="0.1" value="' + str(o.printHours) + '" placeholder="0"><span class="hint">Умножается на мощность принтера и тариф</span></label>' +
              '<label class="field"><span class="field-label">Часы работы, ч</span><input class="input" type="number" name="laborHours" min="0" step="0.1" value="' + str(o.laborHours) + '" placeholder="0"><span class="hint">Подготовка, постобработка. Ставка: ' + m(db.settings.laborRate) + '/ч</span></label>' +
              '<label class="field"><span class="field-label">Прочие расходы, ' + str(db.settings.currency) + '</span><input class="input" type="number" name="otherCost" min="0" step="1" value="' + str(o.otherCost) + '" placeholder="0"><span class="hint">Упаковка, доставка, крепёж</span></label>' +
              '<label class="field"><span class="field-label">Комментарий к прочим</span><input class="input" name="otherNote" value="' + str(o.otherNote) + '" placeholder="Например: упаковка и доставка" maxlength="120"></label>' +
            '</div>' +
          '</section>' +

          '<section class="panel">' +
            '<div class="panel-head"><div><h2>Цена клиенту</h2><span class="panel-note">наценка от себестоимости</span></div></div>' +
            '<div class="form-grid form-grid--2">' +
              '<label class="field"><span class="field-label">Наценка, %</span><input class="input" type="number" name="markup" min="-100" step="1" value="' + str(o.markup) + '"><span class="hint">Ориентир из настроек: ' + Calc.fmtNum(db.settings.defaultMarkup, 0) + '%</span></label>' +
              '<label class="field"><span class="field-label">Цена клиенту, ' + str(db.settings.currency) + '</span><input class="input" type="number" name="price" min="0" step="1" value="' + str(priceValue) + '" placeholder="авто"><span class="hint">Пусто — посчитаем автоматически</span></label>' +
            '</div>' +
          '</section>' +

        '</div>' +

        '<aside class="editor-aside">' +
          '<div class="panel cost-card">' +
            '<div class="panel-head"><div><h2>Расчёт</h2><span class="panel-note">обновляется на лету</span></div></div>' +
            '<dl class="cost-list">' +
              '<div><dt>Принтер</dt><dd data-sum="printer">' + (printer ? str(printer.name) : '—') + '</dd></div>' +
              '<div><dt>Время на заказ</dt><dd data-sum="time" title="' + (o.printHours ? Calc.fmtNum(o.printHours, 1) + ' ч печати + ' + Calc.fmtNum(o.laborHours || 0, 1) + ' ч работы' : '') + '">' +
                (Calc.orderTotalHours(o) ? Calc.fmtHours(Calc.orderTotalHours(o)) : '—') + '</dd></div>' +
              '<div><dt>Пластик</dt><dd data-sum="plastic-cost">0</dd></div>' +
              '<div><dt>Электричество</dt><dd data-sum="electricity">0</dd></div>' +
              '<div><dt>Обслуживание принтера</dt><dd data-sum="service">0</dd></div>' +
              '<div><dt>Работа</dt><dd data-sum="labor">0</dd></div>' +
              '<div><dt>Прочие расходы</dt><dd data-sum="other">0</dd></div>' +
              '<div class="cost-total"><dt>Себестоимость</dt><dd data-sum="total-cost">0</dd></div>' +
              '<div class="cost-price"><dt>Цена клиенту</dt><dd data-sum="price">0</dd></div>' +
              '<div class="cost-profit"><dt>Прибыль</dt><dd><span data-sum="profit">0</span> <em data-sum="margin">0%</em></dd></div>' +
            '</dl>' +
            '<p class="hint cost-hint" data-sum="price-hint">Цена считается автоматически по наценке.</p>' +
            '<button class="btn primary wide" type="submit">' + (existing ? 'Сохранить изменения' : 'Создать заказ') + '</button>' +
            '<a class="btn ghost wide" href="' + (existing ? '#/orders/' + str(existing.id) : '#/orders') + '">Отмена</a>' +
          '</div>' +
        '</aside>' +
      '</div>' +
    '</form>';

    var actions = (existing
      ? '<a class="btn ghost" href="#/orders/' + str(existing.id) + '">' + UI.icon('arrow-left') + 'К заказу</a>'
      : '<a class="btn ghost" href="#/orders">' + UI.icon('arrow-left') + 'Все заказы</a>');

    return {
      title: existing ? 'Редактирование заказа' : (template ? 'Копия заказа' : 'Новый заказ'),
      subtitle: existing ? (o.number + ' · ' + (o.client || 'без клиента')) : (template ? 'Проверьте данные и сохраните' : 'Посчитайте себестоимость и цену'),
      actions: actions,
      html: html,
      after: function () { if (root.App && root.App.updateOrderTotals) root.App.updateOrderTotals(); }
    };
  };

  /* ---------- карточка заказа ---------- */

  Views.orderDetail = function (ctx) {
    var db = ctx.db;
    var m = moneyFn(db);
    var order = Store.findOrder(db, ctx.route.id);
    if (!order) return notFound(ctx);

    var lines = order.plasticLines || [];
    var lineRows = lines.map(function (line) {
      var meta = Calc.material(line.material || 'OTHER');
      var spool = Calc.findSpool(db, line.spoolId);
      return '<tr>' +
        '<td><div class="plastic-cell"><span class="swatch" style="--swatch:' + str(line.colorHex || meta.color) + '"></span>' +
          '<div><span class="strong">' + str(meta.name) + (line.color ? ' · ' + str(line.color) : '') + '</span>' +
          '<span class="cell-sub">' + str(line.brand || '') + (spool ? '' : ' · катушка удалена') + '</span></div></div></td>' +
        '<td class="num">' + Calc.fmtGrams(line.grams) + '</td>' +
        '<td class="num">' + m(line.cost) + '</td>' +
        '</tr>';
    }).join('');

    var costRows =
      costRow('Пластик', m(order.plasticCost), Calc.fmtGrams(order.plasticGrams || 0)) +
      costRow('Электричество', m(order.electricityCost), Calc.fmtNum(order.printHours || 0, 1) + ' ч печати') +
      costRow('Обслуживание принтера', m(order.serviceCost), order.printHours ? Calc.fmtNum(order.printHours, 1) + ' ч × ставка' : '') +
      costRow('Работа', m(order.laborCost), Calc.fmtNum(order.laborHours || 0, 1) + ' ч') +
      costRow('Прочие расходы', m(order.otherCost), order.otherNote || '');

    var actions = '<button type="button" class="btn ghost" data-action="print-order">' + UI.icon('print') + 'Печать</button>' +
      '<button type="button" class="btn ghost" data-action="duplicate-order" data-id="' + str(order.id) + '">' + UI.icon('copy') + 'Дублировать</button>' +
      '<a class="btn primary" href="#/orders/' + str(order.id) + '/edit">' + UI.icon('pencil') + 'Изменить</a>';

    var html = '<div class="crumbs"><a href="#/orders">Заказы</a>' + UI.icon('arrow-right') + '<span>' + str(order.number) + '</span></div>' +
      '<div class="detail-head">' +
        '<div><div class="detail-title"><h2>' + str(order.title || 'Без названия') + '</h2>' + UI.statusPill(order.status) + '</div>' +
        '<div class="detail-meta">' +
          (order.client ? '<span>' + UI.icon('tag') + str(order.client) + '</span>' : '') +
          '<span>' + UI.icon('calendar') + Calc.fmtDate(order.date) + '</span>' +
          '<span>' + UI.icon('printer') + str(order.printerName || '—') + '</span>' +
          '<span title="' + str(Calc.fmtNum(order.printHours || 0, 1) + ' ч печати + ' + Calc.fmtNum(order.laborHours || 0, 1) + ' ч работы') + '">' +
            UI.icon('clock') + 'Всего: ' + Calc.fmtHours(Calc.orderTotalHours(order)) + '</span>' +
        '</div></div>' +
      '</div>' +
      '<div class="stat-grid stat-grid--4">' +
        detailStat('Цена клиенту', m(order.price), 'наценка ' + Calc.fmtNum(order.markup, 0) + '%', 'ruble') +
        detailStat('Себестоимость', m(order.totalCost), 'все расходы по заказу', 'chart') +
        detailStat('Прибыль', m(order.profit), order.profit >= 0 ? 'заработали' : 'в минус', 'trend-up', order.profit < 0) +
        detailStat('Маржа', Calc.fmtPct(order.marginPercent || 0), 'доля прибыли в цене', 'percent') +
      '</div>' +
      '<div class="detail-grid">' +
        '<section class="panel">' +
          '<div class="panel-head"><div><h2>Пластик</h2><span class="panel-note">' + lines.length + ' позиций · ' + Calc.fmtGrams(order.plasticGrams || 0) + '</span></div></div>' +
          (lines.length
            ? '<div class="table-wrap"><table class="table table--plain"><thead><tr><th>Материал</th><th class="num">Граммы</th><th class="num">Стоимость</th></tr></thead><tbody>' + lineRows +
              '<tr class="table-total"><td>Итого</td><td class="num">' + Calc.fmtGrams(order.plasticGrams || 0) + '</td><td class="num">' + m(order.plasticCost) + '</td></tr>' +
              '</tbody></table></div>'
            : '<p class="muted">Пластик в заказе не указан.</p>') +
        '</section>' +
        '<section class="panel">' +
          '<div class="panel-head"><div><h2>Из чего сложилась цена</h2><span class="panel-note">себестоимость и наценка</span></div></div>' +
          '<dl class="cost-list">' + costRows +
            '<div class="cost-total"><dt>Себестоимость</dt><dd>' + m(order.totalCost) + '</dd></div>' +
            '<div class="cost-price"><dt>Цена клиенту</dt><dd>' + m(order.price) + '</dd></div>' +
            '<div class="cost-profit"><dt>Прибыль</dt><dd>' + m(order.profit) + ' <em>' + Calc.fmtPct(order.marginPercent || 0) + '</em></dd></div>' +
          '</dl>' +
        '</section>' +
        '<section class="panel">' +
          '<div class="panel-head"><div><h2>Параметры</h2></div></div>' +
          '<dl class="meta-list">' +
            '<div><dt>Номер</dt><dd>' + str(order.number) + '</dd></div>' +
            '<div><dt>Дата заказа</dt><dd>' + Calc.fmtDate(order.date) + '</dd></div>' +
            '<div><dt>Принтер</dt><dd>' + str(order.printerName || '—') + '</dd></div>' +
            '<div><dt>Время печати</dt><dd>' + Calc.fmtNum(order.printHours || 0, 1) + ' ч</dd></div>' +
            '<div><dt>Работа</dt><dd>' + Calc.fmtNum(order.laborHours || 0, 1) + ' ч</dd></div>' +
            '<div><dt>Всего времени</dt><dd>' + Calc.fmtHours(Calc.orderTotalHours(order)) + '</dd></div>' +
            '<div><dt>Создан</dt><dd>' + Calc.fmtDate(String(order.createdAt || '').slice(0, 10)) + '</dd></div>' +
          '</dl>' +
        '</section>' +
      '</div>' +
      '<section class="panel">' +
        '<div class="panel-head">' +
          '<div><h2>Статусы заказа</h2><span class="panel-note">как двигался заказ</span></div>' +
          '<form class="status-form status-form--inline" data-form="order-status">' +
            '<input type="hidden" name="id" value="' + str(order.id) + '">' +
            '<select class="input input--sm" name="status" aria-label="Новый статус">' + UI.statusOptions(order.status) + '</select>' +
            '<button type="submit" class="btn ghost sm">Применить</button>' +
          '</form>' +
        '</div>' +
        statusTrack(order) +
      '</section>' +
      (order.note ? '<section class="panel"><div class="panel-head"><div><h2>Комментарий</h2></div></div><p class="note-text">' + str(order.note) + '</p></section>' : '') +
      '<div class="panel danger-panel">' +
        '<div><strong>Удалить заказ</strong><span>Заказ исчезнет из истории, а списания пластика по нему вернутся на склад.</span></div>' +
        '<button type="button" class="btn danger" data-action="delete-order" data-id="' + str(order.id) + '">' + UI.icon('trash') + 'Удалить</button>' +
      '</div>';

    return {
      title: 'Заказ ' + order.number,
      subtitle: (order.title || 'Без названия') + (order.client ? ' · ' + order.client : ''),
      actions: actions,
      html: html
    };
  };

  function statusTrack(order) {
    var steps = ['new', 'printing', 'ready', 'done'];
    var first = {};
    (order.statusHistory || []).forEach(function (item) {
      if (item && item.status && !first[item.status]) first[item.status] = item.at;
    });
    if (order.status === 'cancelled') {
      return '<div class="status-cancelled">' + UI.icon('alert') +
        '<div><strong>Заказ отменён</strong><span>Пластик по этому заказу возвращён на склад. Чтобы вернуть заказ в работу, выберите новый статус выше.</span></div></div>';
    }
    var currentIndex = steps.indexOf(order.status);
    var stepsHtml = steps.map(function (key, i) {
      var reached = !!first[key] || i <= currentIndex;
      var current = key === order.status;
      var date = first[key] ? Calc.fmtDate(String(first[key]).slice(0, 10)) : '—';
      return '<div class="status-step' + (reached ? ' is-reached' : '') + (current ? ' is-current' : '') + '">' +
        '<span class="status-step-dot">' + (reached ? UI.icon('check') : '') + '</span>' +
        '<div class="status-step-text"><strong>' + str(Calc.statusLabel(key)) + '</strong><span>' + date + '</span></div>' +
        '</div>' +
        (i < steps.length - 1 ? '<span class="status-line' + (i < currentIndex ? ' is-reached' : '') + '"></span>' : '');
    }).join('');
    return '<div class="status-track">' + stepsHtml + '</div>';
  }

  function costRow(label, value, hint) {
    return '<div><dt>' + str(label) + (hint ? ' <span class="cost-hint">' + str(hint) + '</span>' : '') + '</dt><dd>' + value + '</dd></div>';
  }

  function detailStat(label, value, sub, iconName, negative) {
    return '<div class="stat-card stat-card--compact">' +
      '<div class="stat-top"><span class="stat-label">' + str(label) + '</span><span class="stat-icon">' + UI.icon(iconName) + '</span></div>' +
      '<div class="stat-value' + (negative ? ' neg' : '') + '">' + value + '</div>' +
      '<div class="stat-sub">' + str(sub) + '</div>' +
      '</div>';
  }

  function notFound(ctx) {
    return {
      title: 'Заказ не найден',
      subtitle: 'Возможно, он был удалён',
      actions: '<a class="btn ghost" href="#/orders">' + UI.icon('arrow-left') + 'Все заказы</a>',
      html: '<div class="panel">' + UI.empty('layers', 'Заказ не найден', 'Он мог быть удалён. Вернитесь к списку заказов.', '<a class="btn primary" href="#/orders">К заказам</a>') + '</div>'
    };
  }
})(typeof self !== 'undefined' ? self : this);
