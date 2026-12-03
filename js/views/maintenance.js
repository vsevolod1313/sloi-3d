/* Слой — раздел «Обслуживание принтера». */
(function (root) {
  'use strict';
  var Views = root.Views = root.Views || {};

  var PALETTE = ['#3b82f6', '#0f9d8a', '#8b5cf6', '#1f9d63', '#c99a00', '#d6497e', '#64748b', '#7a746a'];

  function moneyFn(db) {
    return function (v) { return Calc.fmtMoney(v, db.settings.currency); };
  }
  function str(value) { return UI.esc(value === null || value === undefined ? '' : value); }

  Views.maintenance = function (ctx) {
    var db = ctx.db;
    var ui = ctx.ui || {};
    var m = moneyFn(db);
    var stats = Calc.maintenanceStats(db);
    var filter = ui.maintCategory || 'all';
    var sortRecords = function (list) {
      return list.slice().sort(function (a, b) {
        return String(b.date || '').localeCompare(String(a.date || ''));
      });
    };
    var allRecords = sortRecords(db.maintenance || []);
    var records = filter === 'all' ? allRecords : allRecords.filter(function (r) { return r.category === filter; });

    var html = '<div class="stat-grid stat-grid--4">' +
      statCard('Всего за всё время', m(stats.total), stats.count + ' ' + Calc.plural(stats.count, 'операция', 'операции', 'операций'), 'wrench', 'accent') +
      statCard('В этом месяце', m(stats.monthTotal), Calc.monthLabel(Calc.currentMonthKey()) + ' ' + new Date().getFullYear(), 'calendar', 'ink') +
      statCard('Средний расход', m(stats.avg), 'на одну операцию', 'ruble', 'good') +
      statCard('Категорий', String(stats.categories.length), 'расходов на обслуживание', 'tag', 'sand') +
    '</div>';

    var categories = stats.categories;
    var maxCategory = categories.length ? categories[0].total : 1;
    var categoryHtml = categories.length
      ? categories.map(function (c, i) {
          return '<div class="category-row">' +
            '<div class="category-top"><span class="legend-dot" style="background:' + PALETTE[i % PALETTE.length] + '"></span>' +
              '<span class="cat-name">' + str(c.name) + '</span><span class="cat-count">' + c.count + ' зап.</span>' +
              '<span class="cat-sum">' + m(c.total) + '</span></div>' +
            '<div class="meter meter--wide"><span style="width:' + Math.max(2, Math.round(c.total / maxCategory * 100)) + '%;background:' + PALETTE[i % PALETTE.length] + '"></span></div>' +
          '</div>';
        }).join('')
      : '<p class="muted">Расходов на обслуживание ещё нет.</p>';

    var printers = stats.printers;
    var maxPrinter = printers.length ? printers[0].total : 1;
    var printerHtml = printers.length
      ? printers.map(function (p, i) {
          return '<div class="category-row">' +
            '<div class="category-top"><span class="legend-dot" style="background:' + PALETTE[(i + 2) % PALETTE.length] + '"></span>' +
              '<span class="cat-name">' + str(p.name) + '</span><span class="cat-count">' + p.count + ' зап.</span>' +
              '<span class="cat-sum">' + m(p.total) + '</span></div>' +
            '<div class="meter meter--wide"><span style="width:' + Math.max(2, Math.round(p.total / maxPrinter * 100)) + '%;background:' + PALETTE[(i + 2) % PALETTE.length] + '"></span></div>' +
          '</div>';
        }).join('')
      : '<p class="muted">Пока нет расходов по принтерам.</p>';

    html += '<div class="grid-2">' +
      '<section class="panel"><div class="panel-head"><div><h2>По категориям</h2><span class="panel-note">за всё время</span></div></div><div class="category-list">' + categoryHtml + '</div></section>' +
      '<section class="panel"><div class="panel-head"><div><h2>По принтерам</h2><span class="panel-note">за всё время</span></div></div><div class="category-list">' + printerHtml + '</div></section>' +
    '</div>';

    if (!allRecords.length) {
      html += '<div class="panel">' + UI.empty('wrench', 'Расходов на обслуживание нет',
        'Сопла, смазка, ремонт, запчасти — записывайте сюда, чтобы видеть реальную стоимость обслуживания принтера.',
        '<button type="button" class="btn primary" data-action="open-maintenance-modal">' + UI.icon('plus') + 'Добавить расход</button>') + '</div>';
    } else {
      var options = '<option value="all">Все категории</option>' + (db.maintenanceCategories || []).map(function (c) {
        return '<option value="' + str(c) + '"' + (c === filter ? ' selected' : '') + '>' + str(c) + '</option>';
      }).join('');

      var rows = records.map(function (r) {
        return '<tr>' +
          '<td class="muted">' + Calc.fmtDate(r.date) + '</td>' +
          '<td><span class="printer-cell">' + UI.icon('printer') + str(r.printerName || '—') + '</span></td>' +
          '<td><span class="tag tag--category">' + str(r.category || 'Прочее') + '</span></td>' +
          '<td>' + (r.note ? str(r.note) : '<span class="muted">—</span>') + '</td>' +
          '<td class="num strong">' + m(r.amount) + '</td>' +
          '<td class="row-actions">' +
            '<button type="button" class="icon-btn" data-action="open-maintenance-modal" data-id="' + str(r.id) + '" title="Изменить" aria-label="Изменить">' + UI.icon('pencil') + '</button>' +
            '<button type="button" class="icon-btn icon-btn--danger" data-action="delete-maintenance" data-id="' + str(r.id) + '" title="Удалить" aria-label="Удалить">' + UI.icon('trash') + '</button>' +
          '</td>' +
        '</tr>';
      }).join('');

      var cards = records.map(function (r) {
        return '<div class="m-card">' +
          '<div class="m-card-head">' +
            '<span class="printer-icon">' + UI.icon('printer') + '</span>' +
            '<div class="m-card-title"><strong>' + str(r.category || 'Прочее') + '</strong>' +
              '<span>' + str(r.printerName || '—') + ' · ' + Calc.fmtDate(r.date) + '</span></div>' +
            '<strong class="m-card-amount">' + m(r.amount) + '</strong>' +
          '</div>' +
          (r.note ? '<div class="m-card-note">' + str(r.note) + '</div>' : '') +
          '<div class="m-card-actions">' +
            '<button type="button" class="btn ghost sm" data-action="open-maintenance-modal" data-id="' + str(r.id) + '">' + UI.icon('pencil') + 'Изменить</button>' +
            '<button type="button" class="icon-btn icon-btn--danger" data-action="delete-maintenance" data-id="' + str(r.id) + '" aria-label="Удалить">' + UI.icon('trash') + '</button>' +
          '</div>' +
        '</div>';
      }).join('');

      html += '<div class="panel table-panel">' +
        '<div class="table-toolbar">' +
          '<div class="toolbar-title"><strong>История обслуживания</strong><span class="muted">' + records.length + ' ' + Calc.plural(records.length, 'запись', 'записи', 'записей') + ' · ' + m(records.reduce(function (s, r) { return s + Calc.num(r.amount); }, 0)) + '</span></div>' +
          '<div class="toolbar-actions">' +
            '<label class="select-field"><span>Категория</span><select class="input input--sm" data-filter-maint>' + options + '</select></label>' +
            '<button type="button" class="btn primary sm" data-action="open-maintenance-modal">' + UI.icon('plus') + 'Добавить</button>' +
          '</div>' +
        '</div>' +
        '<div class="mobile-cards">' + cards + '</div>' +
        '<div class="table-wrap mobile-hide-table"><table class="table">' +
          '<thead><tr><th>Дата</th><th>Принтер</th><th>Категория</th><th>Описание</th><th class="num">Сумма</th><th></th></tr></thead>' +
          '<tbody>' + (rows || '<tr><td colspan="6"><span class="muted">В этой категории записей нет.</span></td></tr>') + '</tbody>' +
        '</table></div>' +
      '</div>';
    }

    return {
      title: 'Обслуживание',
      subtitle: 'Расходы на принтер по категориям и принтерам',
      actions: '<button type="button" class="btn primary" data-action="open-maintenance-modal">' + UI.icon('plus') + 'Добавить расход</button>',
      html: html
    };
  };

  function statCard(label, value, sub, iconName, tone) {
    return '<div class="stat-card stat-card--' + tone + '">' +
      '<div class="stat-top"><span class="stat-label">' + str(label) + '</span><span class="stat-icon">' + UI.icon(iconName) + '</span></div>' +
      '<div class="stat-value">' + value + '</div>' +
      '<div class="stat-sub">' + str(sub) + '</div>' +
      '</div>';
  }
})(typeof self !== 'undefined' ? self : this);
