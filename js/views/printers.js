/* Слой — раздел «Принтеры»: загрузка, окупаемость, обслуживание. */
(function (root) {
  'use strict';
  var Views = root.Views = root.Views || {};

  function moneyFn(db) {
    return function (v) { return Calc.fmtMoney(v, db.settings.currency); };
  }
  function str(value) { return UI.esc(value === null || value === undefined ? '' : value); }

  Views.printers = function (ctx) {
    var db = ctx.db;
    var m = moneyFn(db);
    var printers = Calc.printerStats(db);

    var totalPrice = 0;
    var totalProfit = 0;
    var totalMaintenance = 0;
    var maintenanceCount = 0;
    var working = 0;
    printers.forEach(function (p) {
      totalPrice += p.purchasePrice;
      totalProfit += p.profit;
      totalMaintenance += p.maintenanceTotal;
      maintenanceCount += p.maintenanceCount;
      if (p.isWorking) working += 1;
    });
    var fleetPayback = totalPrice > 0 ? Calc.round(totalProfit / totalPrice * 100, 1) : null;

    var html = '<div class="stat-grid stat-grid--4">' +
      statCard('Принтеров', String(printers.length), working + ' в работе сейчас', 'printer', 'accent') +
      statCard('Стоимость парка', m(totalPrice), fleetPayback === null ? 'укажите стоимость принтеров' : 'окупаемость ' + Calc.fmtPct(fleetPayback), 'ruble', 'ink') +
      statCard('Заработано прибыли', m(totalProfit), 'по заказам на принтерах', 'trend-up', 'good') +
      statCard('Обслуживание', m(totalMaintenance), maintenanceCount + ' ' + Calc.plural(maintenanceCount, 'запись', 'записи', 'записей') + ' · за всё время', 'wrench', 'violet') +
    '</div>';

    if (!printers.length) {
      html += '<div class="panel">' + UI.empty('printer', 'Принтеров нет',
        'Добавьте принтер — для него можно будет считать окупаемость, расходы и выбирать его в заказах.',
        '<button type="button" class="btn primary" data-action="open-printer-modal">' + UI.icon('plus') + 'Добавить принтер</button>') + '</div>';
    } else {
      html += '<div class="printer-grid">' + printers.map(function (p) { return printerCard(db, p, m); }).join('') + '</div>';
      html += '<p class="hint printers-hint">Окупаемость — это прибыль заказов, выполненных на принтере (цена минус пластик, электричество, работа и заложенное обслуживание), поделённая на стоимость принтера. Стоимость и дату покупки можно изменить в карточке принтера.</p>';
    }

    return {
      title: 'Принтеры',
      subtitle: 'Загрузка, окупаемость и обслуживание каждого принтера',
      actions: '<button type="button" class="btn primary" data-action="open-printer-modal">' + UI.icon('plus') + 'Принтер</button>',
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

  function monthsLabel(months) {
    if (!months || months <= 0) return '';
    if (months < 1) return 'меньше месяца';
    if (months < 24) return '≈ ' + Calc.fmtNum(months, 1) + ' мес.';
    var years = months / 12;
    var whole = Math.round(years);
    var label = Math.abs(years - whole) < 0.05
      ? Calc.fmtNum(whole, 0) + ' ' + Calc.plural(whole, 'год', 'года', 'лет')
      : Calc.fmtNum(years, 1) + ' года';
    return '≈ ' + label;
  }

  function printerCard(db, p, m) {
    var statusPill = p.isWorking
      ? '<span class="pill pill--working"><i></i>В работе</span>'
      : '<span class="pill pill--free"><i></i>Свободен</span>';

    var meta = [Calc.fmtNum(p.powerW, 0) + ' Вт', m(p.serviceRate) + '/ч'];
    if (p.purchaseDate) meta.push('куплен ' + Calc.fmtDate(p.purchaseDate));
    else if (p.purchasePrice) meta.push('дата покупки не указана');

    var job;
    if (p.isWorking) {
      var order = p.workingOrders[0];
      var extra = p.workingOrders.length > 1 ? ' (+ ещё ' + (p.workingOrders.length - 1) + ')' : '';
      job = '<a class="printer-job" href="#/orders/' + str(order.id) + '">' +
        UI.icon('bolt') +
        '<span><strong>Печатает ' + str(order.number) + extra + '</strong>' +
        '<small>' + str(order.title || 'Без названия') + ' · ' + Calc.fmtHours(Calc.orderTotalHours(order)) + '</small></span>' +
        UI.icon('arrow-right') +
      '</a>';
    } else {
      job = '<div class="printer-job printer-job--free">' + UI.icon('check') +
        '<span><strong>Свободен</strong><small>Можно ставить новый заказ</small></span></div>';
    }

    var payback;
    if (!p.purchasePrice) {
      payback = '<div class="payback payback--empty">' + UI.icon('info') +
        '<div><strong>Окупаемость не считается</strong><span>Укажите стоимость принтера и дату покупки.</span></div>' +
        '<button type="button" class="btn ghost sm" data-action="open-printer-modal" data-id="' + str(p.id) + '">Указать</button></div>';
    } else {
      var percent = p.paybackPercent === null ? 0 : p.paybackPercent;
      var width = percent <= 0 ? 0 : Math.min(100, Math.max(2, percent));
      var forecast = '';
      if (p.paidBack) forecast = '<span class="payback-forecast payback-forecast--done">Принтер уже окупился</span>';
      else if (p.monthsToPayback) forecast = '<span class="payback-forecast">При текущем темпе окупится ' + monthsLabel(p.monthsToPayback) + '</span>';
      payback = '<div class="payback">' +
        '<div class="payback-top"><span>Окупаемость</span><strong class="' + (p.paidBack ? 'pos' : '') + '">' + Calc.fmtNum(percent, 1) + '%</strong></div>' +
        '<div class="meter meter--wide"><span style="width:' + width + '%;background:' + (p.paidBack ? 'var(--good)' : 'var(--accent)') + '"></span></div>' +
        '<div class="payback-meta"><span>Заработано ' + m(p.profit) + ' из ' + m(p.purchasePrice) + '</span>' +
          '<span>' + (p.paidBack ? 'Окупился' : 'осталось ' + m(p.paybackRemaining)) + '</span></div>' +
        forecast +
        '<div class="payback-rate">Средний темп: ' + m(p.avgProfitPerMonth) + ' прибыли в месяц</div>' +
      '</div>';
    }

    return '<article class="printer-card' + (p.isWorking ? ' is-working' : '') + '">' +
      '<div class="printer-card-head">' +
        '<span class="printer-icon">' + UI.icon('printer') + '</span>' +
        '<div class="printer-card-title"><h3>' + str(p.name) + '</h3><span>' + str(meta.join(' · ')) + '</span></div>' +
        statusPill +
      '</div>' +
      job +
      payback +
      '<div class="printer-metrics">' +
        '<div><span>Заказов</span><strong>' + p.ordersCount + '</strong></div>' +
        '<div><span>Время</span><strong>' + Calc.fmtHours(p.totalHours) + '</strong></div>' +
        '<div><span>Прибыль</span><strong class="' + (p.profit >= 0 ? 'pos' : 'neg') + '">' + m(p.profit) + '</strong></div>' +
        '<div><span>Обслуживание</span><strong>' + m(p.maintenanceTotal) + '</strong></div>' +
      '</div>' +
      '<div class="printer-card-actions">' +
        '<a class="btn ghost sm" href="#/orders?printer=' + str(p.id) + '">' + UI.icon('layers') + 'Заказы</a>' +
        '<a class="btn primary sm" href="#/orders/new?printer=' + str(p.id) + '">' + UI.icon('plus') + 'Новый заказ</a>' +
        '<button type="button" class="icon-btn" data-action="open-printer-modal" data-id="' + str(p.id) + '" title="Настроить принтер" aria-label="Настроить принтер">' + UI.icon('pencil') + '</button>' +
      '</div>' +
    '</article>';
  }
})(typeof self !== 'undefined' ? self : this);
