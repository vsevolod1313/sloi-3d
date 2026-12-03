/* Слой — раздел «Пластик»: склад катушек, расход, категории. */
(function (root) {
  'use strict';
  var Views = root.Views = root.Views || {};

  function moneyFn(db) {
    return function (v) { return Calc.fmtMoney(v, db.settings.currency); };
  }
  function str(value) { return UI.esc(value === null || value === undefined ? '' : value); }

  Views.plastic = function (ctx) {
    var db = ctx.db;
    var ui = ctx.ui || {};
    var m = moneyFn(db);
    var tab = ctx.route.sub || 'stock';
    if (tab !== 'usage' && tab !== 'categories') tab = 'stock';

    var stats = Calc.plasticStats(db);
    var stock = stats.stock;
    var materials = Calc.materialStats(db);
    var usage = (db.usage || []).slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || '')) ||
        String(b.id || '').localeCompare(String(a.id || ''));
    });

    var avgKg = stats.grams > 0 ? stats.cost / stats.grams * 1000 : 0;
    var lowNames = stock.lowStock.map(function (sp) { return sp.brand + ' · ' + sp.color; }).join(', ');

    var html = '<div class="stat-grid stat-grid--4">' +
      statCard('Израсходовано за всё время', Calc.fmtGrams(stats.grams), '≈ ' + Calc.fmtNum(stats.equivalentSpools, 1) + ' ' + Calc.plural(Math.round(stats.equivalentSpools), 'катушка', 'катушки', 'катушек'), 'spool', 'accent') +
      statCard('Стоимость расхода', m(stats.cost), avgKg ? 'в среднем ' + m(avgKg) + ' за кг' : 'нет данных', 'ruble', 'ink') +
      statCard('Остаток на складе', Calc.fmtGrams(stock.grams), m(stock.value) + ' · ' + stock.count + ' ' + Calc.plural(stock.count, 'катушка', 'катушки', 'катушек'), 'box', 'good') +
      statCard('Заканчивается', String(stock.lowCount), stock.lowCount ? lowNames : 'все катушки в норме', 'alert', stock.lowCount ? 'bad' : 'sand', false) +
    '</div>';

    html += '<div class="page-tabs">' +
      tabLink('stock', 'Склад', stock.count, tab === 'stock') +
      tabLink('usage', 'Расход', stats.usageCount, tab === 'usage') +
      tabLink('categories', 'Категории', materials.length, tab === 'categories') +
    '</div>';

    if (tab === 'stock') html += stockTab(db, m, stock);
    else if (tab === 'usage') html += usageTab(db, m, usage, ui);
    else html += categoriesTab(db, m, materials, stats);

    var actions = '<button type="button" class="btn ghost" data-action="open-usage-modal">' + UI.icon('spool') + 'Списать пластик</button>' +
      '<button type="button" class="btn primary" data-action="open-spool-modal">' + UI.icon('plus') + 'Катушка</button>';

    return {
      title: 'Пластик',
      subtitle: 'Склад, списания и категории — всё за всё время',
      actions: actions,
      html: html
    };
  };

  function tabLink(tab, label, count, active) {
    return '<a class="page-tab' + (active ? ' is-active' : '') + '" href="#/plastic/' + tab + '">' +
      str(label) + '<span class="page-tab-count">' + count + '</span></a>';
  }

  function statCard(label, value, sub, iconName, tone, negative) {
    return '<div class="stat-card stat-card--' + tone + '">' +
      '<div class="stat-top"><span class="stat-label">' + str(label) + '</span><span class="stat-icon">' + UI.icon(iconName) + '</span></div>' +
      '<div class="stat-value' + (negative ? ' neg' : '') + '">' + value + '</div>' +
      '<div class="stat-sub">' + str(sub) + '</div>' +
      '</div>';
  }

  /* ---------- склад ---------- */

  function stockTab(db, m, stock) {
    var spools = (db.spools || []).slice().sort(function (a, b) {
      var la = Calc.isLowStock(a, db) ? 0 : 1;
      var lb = Calc.isLowStock(b, db) ? 0 : 1;
      if (la !== lb) return la - lb;
      return String(a.brand || '').localeCompare(String(b.brand || ''));
    });

    if (!spools.length) {
      return '<div class="panel">' + UI.empty('spool', 'На складе нет пластика',
        'Стандартная катушка идёт на 1 кг. Добавьте её один раз — остаток будет считаться сам при каждом списании.',
        '<button type="button" class="btn primary" data-action="open-spool-modal">' + UI.icon('plus') + 'Добавить катушку</button>' +
        '<button type="button" class="btn ghost" data-action="seed-demo">Посмотреть демо</button>') + '</div>';
    }

    var rows = spools.map(function (sp) {
      var meta = Calc.material(sp.material);
      var remaining = Math.max(0, Calc.spoolRemainingG(sp, db));
      var total = Calc.num(sp.totalWeightG) || 1000;
      var percent = Math.round(remaining / total * 100);
      var cpg = Calc.costPerGram(sp);
      var low = Calc.isLowStock(sp, db);
      return '<tr>' +
        '<td><div class="plastic-cell"><span class="swatch" style="--swatch:' + str(sp.colorHex || meta.color) + '"></span>' +
          '<div><span class="strong">' + str(sp.brand || 'Пластик') + '</span>' +
          '<span class="cell-sub">' + str(meta.name) + (sp.color ? ' · ' + str(sp.color) : '') + (sp.note ? ' · ' + str(sp.note) : '') + '</span></div></div></td>' +
        '<td><div class="remaining-cell"><div class="remaining-top"><strong>' + Calc.fmtGrams(remaining) + '</strong>' +
          (low ? '<span class="tag tag--warn">заканчивается</span>' : '<span class="muted">' + percent + '%</span>') + '</div>' +
          UI.progress(percent, meta.color) + '</div></td>' +
        '<td class="num muted">' + Calc.fmtGrams(total) + '</td>' +
        '<td class="num">' + m(sp.pricePerSpool) + '</td>' +
        '<td class="num">' + m(cpg) + '</td>' +
        '<td class="num">' + m(remaining * cpg) + '</td>' +
        '<td class="row-actions">' +
          '<button type="button" class="icon-btn" data-action="open-usage-modal" data-spool="' + str(sp.id) + '" title="Списать пластик" aria-label="Списать пластик">' + UI.icon('spool') + '</button>' +
          '<button type="button" class="icon-btn" data-action="open-spool-modal" data-id="' + str(sp.id) + '" title="Изменить" aria-label="Изменить">' + UI.icon('pencil') + '</button>' +
          '<button type="button" class="icon-btn icon-btn--danger" data-action="delete-spool" data-id="' + str(sp.id) + '" title="Удалить" aria-label="Удалить">' + UI.icon('trash') + '</button>' +
        '</td>' +
      '</tr>';
    }).join('');

    var cards = spools.map(function (sp) {
      var meta = Calc.material(sp.material);
      var remaining = Math.max(0, Calc.spoolRemainingG(sp, db));
      var total = Calc.num(sp.totalWeightG) || 1000;
      var percent = Math.round(remaining / total * 100);
      var cpg = Calc.costPerGram(sp);
      var low = Calc.isLowStock(sp, db);
      return '<div class="m-card">' +
        '<div class="m-card-head">' +
          '<span class="swatch" style="--swatch:' + str(sp.colorHex || meta.color) + '"></span>' +
          '<div class="m-card-title"><strong>' + str(sp.brand || 'Пластик') + '</strong>' +
            '<span>' + str(meta.name) + (sp.color ? ' · ' + str(sp.color) : '') + '</span></div>' +
          (low ? '<span class="tag tag--warn">заканчивается</span>' : '<span class="tag">' + percent + '%</span>') +
        '</div>' +
        '<div class="remaining-cell"><div class="remaining-top"><strong>' + Calc.fmtGrams(remaining) + '</strong>' +
          '<span class="muted">из ' + Calc.fmtGrams(total) + '</span></div>' + UI.progress(percent, meta.color) + '</div>' +
        '<div class="m-card-metrics">' +
          '<div><span>Цена</span><strong>' + m(sp.pricePerSpool) + '</strong></div>' +
          '<div><span>За грамм</span><strong>' + m(cpg) + '</strong></div>' +
          '<div><span>Остаток</span><strong>' + m(remaining * cpg) + '</strong></div>' +
        '</div>' +
        '<div class="m-card-actions">' +
          '<button type="button" class="btn ghost sm" data-action="open-usage-modal" data-spool="' + str(sp.id) + '">' + UI.icon('spool') + 'Списать</button>' +
          '<button type="button" class="btn ghost sm" data-action="open-spool-modal" data-id="' + str(sp.id) + '">' + UI.icon('pencil') + 'Изменить</button>' +
          '<button type="button" class="icon-btn icon-btn--danger" data-action="delete-spool" data-id="' + str(sp.id) + '" aria-label="Удалить">' + UI.icon('trash') + '</button>' +
        '</div>' +
      '</div>';
    }).join('');

    return '<div class="panel table-panel">' +
      '<div class="table-toolbar"><div class="toolbar-title"><strong>Склад</strong><span class="muted">' + spools.length + ' ' + Calc.plural(spools.length, 'катушка', 'катушки', 'катушек') + ' · ' + Calc.fmtGrams(stock.grams) + ' · ' + m(stock.value) + '</span></div>' +
        '<button type="button" class="btn primary sm mobile-add-spool" data-action="open-spool-modal">' + UI.icon('plus') + 'Добавить катушку</button></div>' +
      '<div class="mobile-cards">' + cards + '</div>' +
      '<div class="table-wrap mobile-hide-table"><table class="table">' +
        '<thead><tr><th>Пластик</th><th>Остаток</th><th class="num">Вес катушки</th><th class="num">Цена</th><th class="num">Цена за г</th><th class="num">Остаток, ' + str(db.settings.currency) + '</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table></div>' +
    '</div>';
  }

  /* ---------- расход ---------- */

  function usageTab(db, m, usage, ui) {
    var filter = ui.usageMaterial || 'all';
    var materialsUsed = [];
    usage.forEach(function (u) {
      var key = Calc.usageMaterialKey(u, db);
      if (materialsUsed.indexOf(key) === -1) materialsUsed.push(key);
    });
    var list = filter === 'all' ? usage : usage.filter(function (u) { return Calc.usageMaterialKey(u, db) === filter; });
    var totalGrams = list.reduce(function (s, u) { return s + Calc.num(u.grams); }, 0);
    var totalCost = list.reduce(function (s, u) { return s + Calc.usageCost(u, db); }, 0);

    var options = '<option value="all">Все материалы</option>' + materialsUsed.map(function (key) {
      var meta = Calc.material(key);
      return '<option value="' + str(key) + '"' + (key === filter ? ' selected' : '') + '>' + str(meta.name) + '</option>';
    }).join('');

    var rows = list.map(function (u) {
      var meta = Calc.material(Calc.usageMaterialKey(u, db));
      var spool = Calc.findSpool(db, u.spoolId);
      var isManual = u.source !== 'order';
      var source = u.orderId
        ? '<a class="link" href="#/orders/' + str(u.orderId) + '">' + str(u.orderNumber || 'Заказ') + '</a>'
        : (isManual ? '<span class="tag">вручную</span>' : '<span class="muted">—</span>');
      return '<tr>' +
        '<td class="muted">' + Calc.fmtDate(u.date) + '</td>' +
        '<td><div class="plastic-cell"><span class="swatch" style="--swatch:' + str(u.colorHex || meta.color) + '"></span>' +
          '<div><span class="strong">' + str(meta.name) + (u.color ? ' · ' + str(u.color) : '') + '</span>' +
          '<span class="cell-sub">' + str(u.brand || (spool ? spool.brand : '') || 'Катушка') + '</span></div></div></td>' +
        '<td class="num">' + Calc.fmtGrams(u.grams) + '</td>' +
        '<td class="num">' + m(Calc.usageCost(u, db)) + '</td>' +
        '<td>' + source + '</td>' +
        '<td class="muted">' + (u.source === 'manual' && u.note ? str(u.note) : '—') + '</td>' +
        '<td class="row-actions">' + (isManual
          ? '<button type="button" class="icon-btn icon-btn--danger" data-action="delete-usage" data-id="' + str(u.id) + '" title="Удалить списание" aria-label="Удалить">' + UI.icon('trash') + '</button>'
          : '') + '</td>' +
      '</tr>';
    }).join('');

    if (!usage.length) {
      return '<div class="panel">' + UI.empty('chart', 'Списаний пока нет',
        'Пластик списывается автоматически при сохранении заказов. Вручную можно отметить калибровку, брак или тестовую печать.',
        '<button type="button" class="btn primary" data-action="open-usage-modal">' + UI.icon('spool') + 'Списать пластик</button>') + '</div>';
    }

    var usageCards = list.map(function (u) {
      var meta = Calc.material(Calc.usageMaterialKey(u, db));
      var spool = Calc.findSpool(db, u.spoolId);
      var isManual = u.source !== 'order';
      var source = u.orderId
        ? '<a class="link" href="#/orders/' + str(u.orderId) + '">' + str(u.orderNumber || 'Заказ') + '</a>'
        : '<span class="tag">вручную</span>';
      return '<div class="m-card">' +
        '<div class="m-card-head">' +
          '<span class="swatch" style="--swatch:' + str(u.colorHex || meta.color) + '"></span>' +
          '<div class="m-card-title"><strong>' + str(meta.name) + (u.color ? ' · ' + str(u.color) : '') + '</strong>' +
            '<span>' + str(u.brand || (spool ? spool.brand : '') || 'Пластик') + ' · ' + Calc.fmtDate(u.date) + '</span></div>' +
          '<strong class="m-card-amount">' + m(Calc.usageCost(u, db)) + '</strong>' +
        '</div>' +
        '<div class="m-card-row"><span>' + Calc.fmtGrams(u.grams) + '</span><span class="muted">' + source + '</span>' +
          (u.source === 'manual' && u.note ? '<span class="m-card-note-inline">' + str(u.note) + '</span>' : '') + '</div>' +
        (isManual ? '<div class="m-card-actions"><button type="button" class="icon-btn icon-btn--danger" data-action="delete-usage" data-id="' + str(u.id) + '" aria-label="Удалить списание">' + UI.icon('trash') + '</button></div>' : '') +
      '</div>';
    }).join('');

    return '<div class="panel table-panel">' +
      '<div class="table-toolbar">' +
        '<div class="toolbar-title"><strong>Расход пластика</strong><span class="muted">' + list.length + ' ' + Calc.plural(list.length, 'списание', 'списания', 'списаний') + ' · ' + Calc.fmtGrams(totalGrams) + ' · ' + m(totalCost) + '</span></div>' +
        '<label class="select-field"><span>Материал</span><select class="input input--sm" data-filter-usage>' + options + '</select></label>' +
      '</div>' +
      (list.length ? '<div class="mobile-cards">' + usageCards + '</div>' : '') +
      '<div class="table-wrap mobile-hide-table"><table class="table">' +
        '<thead><tr><th>Дата</th><th>Пластик</th><th class="num">Граммы</th><th class="num">Стоимость</th><th>Источник</th><th>Комментарий</th><th></th></tr></thead>' +
        '<tbody>' + (rows || '<tr><td colspan="7"><span class="muted">По этому материалу списаний нет.</span></td></tr>') + '</tbody>' +
      '</table></div>' +
    '</div>';
  }

  /* ---------- категории ---------- */

  function categoriesTab(db, m, materials, stats) {
    if (!materials.length) {
      return '<div class="panel">' + UI.empty('spool', 'Категорий пока нет',
        'Добавьте катушку пластика — материалы появятся здесь с расходом, остатком и долей в общем объёме.',
        '<button type="button" class="btn primary" data-action="open-spool-modal">Добавить катушку</button>') + '</div>';
    }

    var used = materials.filter(function (x) { return x.grams > 0; });
    var stack = used.map(function (x) {
      return '<span class="stack-segment" style="width:' + Math.max(1, x.share) + '%;background:' + x.color + '" title="' + UI.esc(x.name + ': ' + Calc.fmtGrams(x.grams) + ' (' + Calc.fmtNum(x.share, 0) + '%)') + '"></span>';
    }).join('');

    var cards = materials.map(function (x) {
      var usedPercent = Math.min(100, x.share);
      return '<div class="material-card">' +
        '<div class="material-head"><span class="mat-dot" style="background:' + x.color + '"></span><h3>' + str(x.name) + '</h3>' +
          '<span class="mat-count">' + x.spools + ' кат.</span></div>' +
        '<div class="material-value">' + Calc.fmtGrams(x.grams) + '</div>' +
        '<div class="material-sub">' + m(x.cost) + ' · ' + Calc.fmtNum(x.share, 0) + '% расхода</div>' +
        '<div class="material-bar"><span style="width:' + usedPercent + '%;background:' + x.color + '"></span></div>' +
        '<div class="material-foot"><span>Остаток: ' + Calc.fmtGrams(x.stockGrams) + '</span><span>' + m(x.stockValue) + '</span></div>' +
      '</div>';
    }).join('');

    return '<div class="panel">' +
      '<div class="panel-head"><div><h2>Структура расхода</h2><span class="panel-note">' + Calc.fmtGrams(stats.grams) + ' · ' + m(stats.cost) + ' за всё время</span></div></div>' +
      '<div class="stack-bar">' + stack + '</div>' +
      '<div class="stack-legend">' + used.map(function (x) {
        return '<span class="legend-item"><i class="dot" style="background:' + x.color + '"></i>' + str(x.name) + ' · ' + Calc.fmtNum(x.share, 0) + '%</span>';
      }).join('') + '</div>' +
      '</div>' +
      '<div class="material-grid">' + cards + '</div>';
  }
})(typeof self !== 'undefined' ? self : this);
