/* Слой — раздел «Обзор». */
(function (root) {
  'use strict';
  var Views = root.Views = root.Views || {};

  Views.overview = function (ctx) {
    var db = ctx.db;
    var m = function (v) { return Calc.fmtMoney(v, db.settings.currency); };
    var str = function (v) { return UI.esc(v === null || v === undefined ? '' : v); };
    var stats = Calc.overviewStats(db);
    var materials = stats.materials;
    var recent = Calc.recentOrders(db, 6);
    var spools = (db.spools || []).slice().sort(function (a, b) {
      var la = Calc.isLowStock(a, db) ? 0 : 1;
      var lb = Calc.isLowStock(b, db) ? 0 : 1;
      if (la !== lb) return la - lb;
      return Calc.spoolRemainingG(a, db) - Calc.spoolRemainingG(b, db);
    });
    var isEmpty = !(db.spools || []).length && !(db.orders || []).length && !(db.maintenance || []).length;
    var banner = db.meta && db.meta.demo && db.meta.banner;

    var html = '';

    var showTourIntro = !isEmpty && root.Tour && root.Tour.claimIntro ? root.Tour.claimIntro() : false;
    if (showTourIntro) {
      html += '<section class="tour-intro">' +
        '<span class="tour-intro-icon" aria-hidden="true">' + UI.icon('help') + '</span>' +
        '<div class="tour-intro-main">' +
          '<span class="eyebrow">Обучение</span>' +
          '<h2>Первый раз в «Слое»?</h2>' +
          '<p>Проведу по всем разделам: покажу, где добавить пластик, как посчитать заказ, настроить принтер и увидеть его окупаемость. Займёт пару минут.</p>' +
          '<div class="tour-intro-points"><span>Заказы</span><span>Пластик</span><span>Принтеры</span><span>Обслуживание</span><span>Настройки</span></div>' +
          (db.meta && db.meta.demo ? '<span class="tour-intro-note">Сейчас включены демо-данные — очистить их можно в настройках.</span>' : '') +
        '</div>' +
        '<div class="tour-intro-actions">' +
          '<button type="button" class="btn primary" data-action="start-tour">' + UI.icon('help') + 'Начать обучение</button>' +
          '<button type="button" class="btn ghost" data-action="dismiss-tour-intro">Скрыть</button>' +
        '</div>' +
      '</section>';
    }

    if (banner && !showTourIntro) {
      html += '<div class="notice">' +
        '<span class="notice-icon">' + UI.icon('info') + '</span>' +
        '<div class="notice-text"><strong>Это демонстрационные данные.</strong> Посмотрите, как устроены заказы, пластик и обслуживание. Когда будете готовы — начните с нуля.</div>' +
        '<div class="notice-actions">' +
          '<button type="button" class="btn ghost sm" data-action="clear-demo">Начать с нуля</button>' +
          '<button type="button" class="icon-btn" data-action="dismiss-demo" aria-label="Скрыть">' + UI.icon('x') + '</button>' +
        '</div>' +
      '</div>';
    }

    if (isEmpty) {
      html += '<div class="onboarding">' +
        '<div class="onboarding-head">' +
          '<span class="eyebrow">Учёт 3D-печати</span>' +
          '<h2>Всё о печати в одном месте</h2>' +
          '<p>Заказы и их себестоимость, пластик по категориям, расходы на обслуживание принтера — без таблиц и блокнотов.</p>' +
          '<div class="onboarding-actions">' +
            '<button type="button" class="btn primary" data-action="open-spool-modal">' + UI.icon('plus') + 'Добавить катушку</button>' +
            '<button type="button" class="btn ghost" data-action="seed-demo">Посмотреть на демо-данных</button>' +
            '<button type="button" class="btn ghost" data-action="start-tour">Пройти обучение</button>' +
          '</div>' +
        '</div>' +
        '<div class="onboarding-steps">' +
          '<div class="onboarding-step"><span class="step-num">1</span><h3>Пластик</h3><p>Добавьте катушки: материал, цвет, цена за килограмм. Остаток считается сам.</p></div>' +
          '<div class="onboarding-step"><span class="step-num">2</span><h3>Заказы</h3><p>Отметьте, сколько пластика ушло, часы печати и работы — получите себестоимость и прибыль.</p></div>' +
          '<div class="onboarding-step"><span class="step-num">3</span><h3>Обслуживание</h3><p>Сопла, ремонт и расходники — по категориям и принтерам, за всё время.</p></div>' +
        '</div>' +
      '</div>';
      return {
        title: 'Обзор',
        subtitle: 'Начните вести учёт печати',
        actions: '<a class="btn primary" href="#/orders/new">' + UI.icon('plus') + 'Новый заказ</a>',
        html: html
      };
    }

    /* Статистика за всё время */
    var nonPlastic = Math.max(0, stats.orders.cost - (stats.orders.plasticCost || 0));
    html += '<div class="section-head"><h2>Статистика за всё время</h2><span class="section-note">обновляется автоматически</span></div>';
    html += '<div class="stat-grid">' +
      statCard('Выручка', m(stats.orders.revenue), stats.orders.activeCount + ' ' + Calc.plural(stats.orders.activeCount, 'заказ', 'заказа', 'заказов') + ' · ' + ((stats.orders.counts.new || 0) + (stats.orders.counts.printing || 0)) + ' в работе', 'ruble', 'accent') +
      statCard('Себестоимость заказов', m(stats.orders.cost), 'пластик ' + m(stats.orders.plasticCost || 0) + ' · остальное ' + m(nonPlastic), 'chart', 'ink') +
      statCard('Прибыль', m(stats.orders.profit), 'маржа ' + Calc.fmtPct(stats.orders.margin), 'trend-up', stats.orders.profit >= 0 ? 'good' : 'bad', stats.orders.profit < 0, true) +
      statCard('Пластик израсходован', Calc.fmtGrams(stats.plastic.grams), '≈ ' + Calc.fmtNum(stats.plastic.equivalentSpools, 1) + ' ' + Calc.plural(Math.round(stats.plastic.equivalentSpools), 'катушка', 'катушки', 'катушек') + ' · ' + m(stats.plastic.cost), 'spool', 'petrol') +
      statCard('Обслуживание принтера', m(stats.maintenance.total), stats.maintenance.count + ' ' + Calc.plural(stats.maintenance.count, 'операция', 'операции', 'операций') + ' · в этом месяце ' + m(stats.maintenance.monthTotal), 'wrench', 'violet') +
      statCard('Остаток пластика', Calc.fmtGrams(stats.stock.grams), m(stats.stock.value) + ' на складе · ' + stats.stock.count + ' ' + Calc.plural(stats.stock.count, 'катушка', 'катушки', 'катушек'), 'box', 'sand') +
      '</div>';

    /* Принтеры */
    if (stats.printers && stats.printers.length) {
      html += '<div class="section-head"><h2>Принтеры</h2>' +
        '<span class="section-note">' + stats.workingPrinters + ' ' + Calc.plural(stats.workingPrinters, 'в работе', 'в работе', 'в работе') + ' · <a class="section-link" href="#/printers">Все принтеры' + UI.icon('arrow-right') + '</a></span></div>';
      html += '<div class="printer-mini-grid">' + stats.printers.map(function (p) {
        var status = p.isWorking
          ? '<span class="pill pill--working"><i></i>В работе</span>'
          : '<span class="pill pill--free"><i></i>Свободен</span>';
        var job = p.isWorking
          ? 'Печатает: ' + str(p.workingOrders[0].title || 'заказ')
          : 'Свободен — можно ставить заказ';
        var paybackText = p.purchasePrice
          ? 'Окупаемость ' + Calc.fmtPct(p.paybackPercent) + ' · заработано ' + m(p.profit)
          : 'Стоимость принтера не указана';
        var width = p.purchasePrice ? Math.min(100, Math.max(0, p.paybackPercent)) : 0;
        return '<a class="printer-mini' + (p.isWorking ? ' is-working' : '') + '" href="#/printers">' +
          '<div class="printer-mini-head"><span class="printer-mini-icon">' + UI.icon('printer') + '</span>' +
            '<strong>' + str(p.name) + '</strong>' + status + '</div>' +
          '<div class="printer-mini-job">' + str(job) + '</div>' +
          '<div class="printer-mini-meter">' +
            '<div class="meter"><span style="width:' + width + '%;background:' + (p.paidBack ? 'var(--good)' : 'var(--accent)') + '"></span></div>' +
            '<span>' + str(paybackText) + '</span>' +
          '</div>' +
        '</a>';
      }).join('') + '</div>';
    }

    /* Графики */
    var monthly = stats.monthly;
    var maxBar = 1;
    monthly.forEach(function (mo) { maxBar = Math.max(maxBar, mo.revenue, mo.cost); });
    function barHeight(value) {
      if (!value) return 0;
      return Math.max(3, Math.round(value / maxBar * 100));
    }

    html += '<div class="grid-2 charts-row">' +
      '<section class="panel">' +
        '<div class="panel-head"><div><h2>Выручка и себестоимость</h2><span class="panel-note">последние 6 месяцев</span></div>' +
          '<div class="legend"><span class="legend-item"><i class="dot dot--accent"></i>Выручка</span><span class="legend-item"><i class="dot dot--ink"></i>Себестоимость</span></div>' +
        '</div>' +
        '<div class="chart">' +
          '<div class="chart-plot">' +
            '<div class="chart-yaxis"><span>' + m(maxBar) + '</span><span>' + m(0) + '</span></div>' +
            '<div class="chart-grid"><span></span><span></span><span></span><span></span></div>' +
            monthly.map(function (mo) {
              return '<div class="chart-col" title="' + UI.esc(mo.fullLabel + ': выручка ' + m(mo.revenue) + ', себестоимость ' + m(mo.cost)) + '">' +
                '<div class="chart-pair">' +
                  '<div class="chart-bar chart-bar--revenue" style="height:' + barHeight(mo.revenue) + '%"></div>' +
                  '<div class="chart-bar chart-bar--cost" style="height:' + barHeight(mo.cost) + '%"></div>' +
                '</div>' +
                '<span class="chart-label">' + mo.label + '</span>' +
                '<span class="chart-orders">' + (mo.orders ? mo.orders + ' з.' : '') + '</span>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</section>' +
      '<section class="panel">' +
        '<div class="panel-head"><div><h2>Пластик по категориям</h2><span class="panel-note">за всё время · ' + m(stats.plastic.cost) + '</span></div><a class="panel-link" href="#/plastic/categories">Подробнее' + UI.icon('arrow-right') + '</a></div>' +
        donutBlock(materials, m, stats.plastic.grams) +
      '</section>' +
    '</div>';

    /* Последние заказы и остатки */
    html += '<div class="grid-2 bottom-row">' +
      '<section class="panel">' +
        '<div class="panel-head"><div><h2>Последние заказы</h2><span class="panel-note">' + stats.orders.count + ' в истории</span></div><a class="panel-link" href="#/orders">Все заказы' + UI.icon('arrow-right') + '</a></div>' +
        (recent.length
          ? '<div class="order-list">' + recent.map(function (o) {
              return '<a class="order-row" href="#/orders/' + UI.esc(o.id) + '">' +
                '<div class="order-row-main"><span class="order-row-title">' + UI.esc(o.title || 'Без названия') + '</span>' +
                '<span class="order-row-sub">' + UI.esc(o.number) + ' · ' + UI.esc(o.client || 'Без клиента') + '</span></div>' +
                '<div class="order-row-side">' + UI.statusPill(o.status) + '<strong>' + m(o.price) + '</strong><span class="muted">' + Calc.fmtDateHuman(o.date) + '</span></div>' +
              '</a>';
            }).join('') + '</div>'
          : UI.empty('layers', 'Заказов пока нет', 'Создайте первый заказ — пластик спишется со склада, а себестоимость посчитается сама.', '<a class="btn primary sm" href="#/orders/new">Новый заказ</a>')) +
      '</section>' +
      '<section class="panel">' +
        '<div class="panel-head"><div><h2>Остатки пластика</h2><span class="panel-note">' + db.spools.length + ' ' + Calc.plural(db.spools.length, 'катушка', 'катушки', 'катушек') + ' · ' + m(stats.stock.value) + '</span></div><a class="panel-link" href="#/plastic/stock">Склад' + UI.icon('arrow-right') + '</a></div>' +
        (spools.length
          ? '<div class="stock-list">' + spools.slice(0, 6).map(function (sp) {
              var remaining = Math.max(0, Calc.spoolRemainingG(sp, db));
              var total = Calc.num(sp.totalWeightG) || 1000;
              var percent = Math.round(remaining / total * 100);
              var meta = Calc.material(sp.material);
              var low = Calc.isLowStock(sp, db);
              return '<a class="stock-row" href="#/plastic/stock">' +
                '<span class="swatch" style="--swatch:' + UI.esc(sp.colorHex || '#ccc') + '"></span>' +
                '<div class="stock-main"><span class="stock-name">' + UI.esc(sp.brand || 'Пластик') + ' · ' + UI.esc(sp.color || '') + '</span>' +
                '<span class="stock-sub">' + UI.esc(meta.name) + (low ? ' · <b class="warn">заканчивается</b>' : '') + '</span></div>' +
                '<div class="stock-meter">' + UI.progress(percent, meta.color) + '<span>' + percent + '%</span></div>' +
                '<span class="stock-value">' + Calc.fmtGrams(remaining) + '</span>' +
              '</a>';
            }).join('') + '</div>'
          : UI.empty('spool', 'Склад пуст', 'Добавьте катушку пластика — стандартная идёт на 1 кг.', '<button type="button" class="btn primary sm" data-action="open-spool-modal">Добавить катушку</button>')) +
      '</section>' +
    '</div>';

    return {
      title: 'Обзор',
      subtitle: 'Деньги, пластик и обслуживание — всё за всё время',
      actions: '<a class="btn primary" href="#/orders/new">' + UI.icon('plus') + 'Новый заказ</a>',
      html: html
    };
  };

  function statCard(label, value, sub, iconName, tone, negative, hero) {
    return '<div class="stat-card stat-card--' + tone + (hero ? ' stat-card--hero' : '') + (hero && negative ? ' is-negative' : '') + '">' +
      '<div class="stat-top"><span class="stat-label">' + UI.esc(label) + '</span><span class="stat-icon">' + UI.icon(iconName) + '</span></div>' +
      '<div class="stat-value' + (negative ? ' neg' : '') + '">' + value + '</div>' +
      '<div class="stat-sub">' + sub + '</div>' +
      '</div>';
  }

  function donutBlock(materials, m, totalGrams) {
    var used = materials.filter(function (x) { return x.grams > 0; });
    if (!used.length) {
      return UI.empty('spool', 'Расхода пластика пока нет', 'Пластик списывается при сохранении заказов или вручную.');
    }
    var cursor = 0;
    var gradient = used.map(function (x) {
      var from = cursor;
      cursor += x.share;
      return x.color + ' ' + from + '% ' + cursor + '%';
    }).join(', ');
    return '<div class="donut-wrap">' +
      '<div class="donut" style="background: conic-gradient(' + gradient + ')"><div class="donut-hole"><strong>' + Calc.fmtGrams(totalGrams) + '</strong><span>израсходовано</span></div></div>' +
      '<div class="donut-legend">' + used.slice(0, 6).map(function (x) {
        return '<div class="legend-row"><span class="legend-dot" style="background:' + x.color + '"></span>' +
          '<span class="legend-name">' + UI.esc(x.name) + '</span>' +
          '<span class="legend-value">' + Calc.fmtGrams(x.grams) + '</span>' +
          '<span class="legend-share">' + Calc.fmtNum(x.share, 0) + '%</span></div>';
      }).join('') + '</div>' +
    '</div>';
  }
})(typeof self !== 'undefined' ? self : this);
