/* Слой — раздел «Настройки». */
(function (root) {
  'use strict';
  var Views = root.Views = root.Views || {};

  function moneyFn(db) {
    return function (v) { return Calc.fmtMoney(v, db.settings.currency); };
  }
  function str(value) { return UI.esc(value === null || value === undefined ? '' : value); }

  Views.settings = function (ctx) {
    var db = ctx.db;
    var m = moneyFn(db);
    var pct = function (v) { return Calc.fmtPct(v); };
    var maintenanceByPrinter = {};
    (db.maintenance || []).forEach(function (r) {
      var key = r.printerName || '—';
      maintenanceByPrinter[key] = (maintenanceByPrinter[key] || 0) + Calc.num(r.amount);
    });

    var printerRows = (db.printers || []).map(function (p) {
      var spent = maintenanceByPrinter[p.name] || 0;
      return '<div class="printer-row">' +
        '<span class="printer-icon">' + UI.icon('printer') + '</span>' +
        '<div class="printer-main"><strong>' + str(p.name) + '</strong>' +
          '<span class="muted">' + Calc.fmtNum(p.powerW, 0) + ' Вт · обслуживание ' + m(p.serviceRate) + '/ч' +
          (p.purchasePrice ? ' · ' + m(p.purchasePrice) : '') +
          (p.purchaseDate ? ' · куплен ' + Calc.fmtDate(p.purchaseDate) : '') +
          (spent ? ' · расходов на ' + m(spent) : '') + '</span></div>' +
        '<div class="row-actions">' +
          '<button type="button" class="icon-btn" data-action="open-printer-modal" data-id="' + str(p.id) + '" title="Изменить" aria-label="Изменить">' + UI.icon('pencil') + '</button>' +
          '<button type="button" class="icon-btn icon-btn--danger" data-action="delete-printer" data-id="' + str(p.id) + '" title="Удалить" aria-label="Удалить">' + UI.icon('trash') + '</button>' +
        '</div>' +
      '</div>';
    }).join('');

    var categoryTags = (db.maintenanceCategories || []).map(function (c) {
      return '<span class="tag tag--removable">' + str(c) +
        '<button type="button" class="tag-x" data-action="delete-category" data-name="' + str(c) + '" aria-label="Удалить категорию">' + UI.icon('x') + '</button></span>';
    }).join('');

    var sizeKb = Math.max(1, Math.round(JSON.stringify(db).length / 1024));

    var html = '<div class="settings-grid">' +

      '<section class="panel">' +
        '<div class="panel-head"><div><h2>Основные</h2><span class="panel-note">влияет на все расчёты</span></div></div>' +
        '<form class="form" data-form="settings">' +
          '<div class="form-grid form-grid--2">' +
            '<label class="field"><span class="field-label">Символ валюты</span><input class="input" name="currency" value="' + str(db.settings.currency) + '" maxlength="4"><span class="hint">Например: ₽, $, €</span></label>' +
            '<label class="field"><span class="field-label">Оформление</span><select class="input" name="theme">' +
              '<option value="light"' + (db.settings.theme !== 'dark' ? ' selected' : '') + '>Светлое</option>' +
              '<option value="dark"' + (db.settings.theme === 'dark' ? ' selected' : '') + '>Тёмное</option>' +
            '</select></label>' +
            '<label class="field"><span class="field-label">Ставка работы, ' + str(db.settings.currency) + '/ч</span><input class="input" type="number" name="laborRate" min="0" step="10" value="' + Calc.num(db.settings.laborRate) + '"><span class="hint">Подготовка и постобработка</span></label>' +
            '<label class="field"><span class="field-label">Тариф электричества, ' + str(db.settings.currency) + '/кВт·ч</span><input class="input" type="number" name="electricityTariff" min="0" step="0.1" value="' + Calc.num(db.settings.electricityTariff) + '"><span class="hint">Для расчёта энергии</span></label>' +
            '<label class="field"><span class="field-label">Наценка по умолчанию, %</span><input class="input" type="number" name="defaultMarkup" min="0" step="1" value="' + Calc.num(db.settings.defaultMarkup) + '"><span class="hint">Подставляется в новый заказ</span></label>' +
          '</div>' +
          '<div class="form-actions form-actions--start"><button class="btn primary" type="submit">Сохранить настройки</button></div>' +
        '</form>' +
      '</section>' +

      '<section class="panel">' +
        '<div class="panel-head"><div><h2>Принтеры</h2><span class="panel-note">мощность и амортизация</span></div>' +
          '<button type="button" class="btn ghost sm" data-action="open-printer-modal">' + UI.icon('plus') + 'Принтер</button></div>' +
        '<div class="printer-list">' + (printerRows || '<p class="muted">Нет принтеров.</p>') + '</div>' +
        '<p class="hint" style="margin-top:14px">Эти принтеры выбираются в заказе: мощность влияет на электричество, ставка — на обслуживание в себестоимости.</p>' +
      '</section>' +

      '<section class="panel settings-panel--wide">' +
        '<div class="panel-head"><div><h2>Категории обслуживания</h2><span class="panel-note">для расходов на принтер</span></div></div>' +
        '<div class="tag-list">' + (categoryTags || '<p class="muted">Категорий нет.</p>') + '</div>' +
        '<form class="inline-form" data-form="category">' +
          '<input class="input" name="name" placeholder="Новая категория, например «Стол и адгезия»" maxlength="40" required>' +
          '<button class="btn" type="submit">' + UI.icon('plus') + 'Добавить</button>' +
        '</form>' +
      '</section>' +

      '<section class="panel settings-panel--wide">' +
        '<div class="panel-head"><div><h2>Данные</h2><span class="panel-note">резервная копия и демо</span></div></div>' +
        '<div class="data-actions">' +
          '<button type="button" class="btn ghost" data-action="export-data">' + UI.icon('download') + 'Скачать копию</button>' +
          '<button type="button" class="btn ghost" data-action="import-data">' + UI.icon('upload') + 'Загрузить копию</button>' +
          '<button type="button" class="btn ghost" data-action="seed-demo">' + UI.icon('rotate') + 'Загрузить демо-данные</button>' +
          '<button type="button" class="btn danger" data-action="reset-all">' + UI.icon('trash') + 'Очистить всё</button>' +
        '</div>' +
        '<p class="hint">Данные хранятся только в этом браузере (localStorage) — ' + sizeKb + ' КБ. Резервная копия сохраняет всё: заказы, пластик, обслуживание и настройки.</p>' +
      '</section>' +

      '<section class="panel settings-panel--wide">' +
        '<div class="panel-head"><div><h2>Как считаем</h2></div></div>' +
        '<div class="formula-grid">' +
          '<div class="formula"><span class="formula-title">Пластик</span><p>граммы × цена катушки ÷ вес катушки</p><span class="muted">По умолчанию катушка идёт на 1 кг</span></div>' +
          '<div class="formula"><span class="formula-title">Электричество</span><p>часы печати × мощность принтера × тариф</p><span class="muted">Мощность задаётся в принтере</span></div>' +
          '<div class="formula"><span class="formula-title">Обслуживание в заказе</span><p>часы печати × ставка обслуживания</p><span class="muted">Ставка задаётся в принтере</span></div>' +
          '<div class="formula"><span class="formula-title">Работа</span><p>часы работы × ставка из настроек</p><span class="muted">Можно менять в каждом заказе</span></div>' +
          '<div class="formula"><span class="formula-title">Цена</span><p>себестоимость × (1 + наценка)</p><span class="muted">Или вручную в заказе</span></div>' +
          '<div class="formula"><span class="formula-title">Прибыль</span><p>цена − себестоимость</p><span class="muted">Маржа = прибыль ÷ цена</span></div>' +
          '<div class="formula"><span class="formula-title">Время на заказ</span><p>часы печати + часы работы</p><span class="muted">Показывается в списке и карточке заказа</span></div>' +
          '<div class="formula"><span class="formula-title">Окупаемость принтера</span><p>прибыль заказов ÷ стоимость принтера</p><span class="muted">Стоимость и дата покупки — в карточке принтера</span></div>' +
        '</div>' +
        '<div class="settings-tour-row"><button type="button" class="btn ghost sm" data-action="start-tour">' + UI.icon('info') + 'Пройти обучение по сайту</button>' +
          '<span class="hint">Короткая экскурсия по всем разделам с подсказками.</span></div>' +
        '<p class="hint">Слой — учёт 3D-печати. Версия 1.0 · заказы, пластик по категориям и обслуживание принтера в одном месте.</p>' +
      '</section>' +

    '</div>';

    return {
      title: 'Настройки',
      subtitle: 'Тарифы, принтеры, категории и данные',
      actions: '',
      html: html
    };
  };
})(typeof self !== 'undefined' ? self : this);
