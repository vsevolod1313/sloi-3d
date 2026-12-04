/* Слой — хранилище: localStorage, демо-данные, операции с заказами и списаниями. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./calc.js'));
  else root.Store = factory(root.Calc);
})(typeof self !== 'undefined' ? self : this, function (Calc) {
  'use strict';

  var KEY = 'sloi3d:v1';
  var VERSION = 2;

  var DEFAULT_CATEGORIES = [
    'Сопла и хотэнд',
    'Расходники',
    'Ремонт механики',
    'Электроника',
    'ТО и чистка',
    'Прочее'
  ];

  function baseSettings() {
    return {
      currency: '₽',
      laborRate: 600,
      electricityTariff: 5.6,
      defaultMarkup: 45,
      theme: 'dark'
    };
  }

  function defaultPrinter() {
    return {
      id: Calc.uid('prn'),
      name: 'Мой принтер',
      powerW: 250,
      serviceRate: 10,
      purchasePrice: 0,
      purchaseDate: ''
    };
  }

  function defaults() {
    return {
      version: VERSION,
      meta: { demo: false, banner: false, createdAt: new Date().toISOString() },
      settings: baseSettings(),
      printers: [defaultPrinter()],
      maintenanceCategories: DEFAULT_CATEGORIES.slice(),
      spools: [],
      usage: [],
      orders: [],
      maintenance: []
    };
  }

  function normalize(input) {
    var db = input && typeof input === 'object' ? input : {};
    var base = defaults();
    var previousVersion = Number(db.version) || 0;
    var out = {
      version: VERSION,
      meta: Object.assign({}, base.meta, db.meta || {}),
      settings: Object.assign({}, base.settings, db.settings || {}),
      printers: Array.isArray(db.printers) && db.printers.length ? db.printers : base.printers,
      maintenanceCategories: Array.isArray(db.maintenanceCategories) && db.maintenanceCategories.length
        ? db.maintenanceCategories.slice() : base.maintenanceCategories,
      spools: Array.isArray(db.spools) ? db.spools : [],
      usage: Array.isArray(db.usage) ? db.usage : [],
      orders: Array.isArray(db.orders) ? db.orders : [],
      maintenance: Array.isArray(db.maintenance) ? db.maintenance : []
    };
    out.printers = out.printers.map(function (p) {
      return {
        id: p.id || Calc.uid('prn'),
        name: p.name || 'Принтер',
        powerW: Calc.num(p.powerW),
        serviceRate: Calc.num(p.serviceRate),
        purchasePrice: Calc.num(p.purchasePrice),
        purchaseDate: p.purchaseDate || ''
      };
    });
    out.settings.currency = String(out.settings.currency || '₽').slice(0, 4) || '₽';
    out.settings.laborRate = Calc.num(out.settings.laborRate);
    out.settings.electricityTariff = Calc.num(out.settings.electricityTariff);
    out.settings.defaultMarkup = Calc.num(out.settings.defaultMarkup);
    if (previousVersion < 2) {
      /* до версии 2 темой по умолчанию была светлая — переводим такие данные на тёмную один раз */
      out.settings.theme = 'dark';
    } else if (out.settings.theme !== 'light') {
      out.settings.theme = 'dark';
    }
    return out;
  }

  function load() {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return normalize(parsed);
    } catch (err) {
      return null;
    }
  }

  function save(db) {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return false;
      window.localStorage.setItem(KEY, JSON.stringify(db));
      return true;
    } catch (err) {
      return false;
    }
  }

  function clearSaved() {
    try { window.localStorage.removeItem(KEY); } catch (err) { /* noop */ }
  }

  function nextOrderNumber(db, dateISO) {
    var date = Calc.parseISO(dateISO) || new Date();
    var year = date.getFullYear();
    var max = 0;
    ((db && db.orders) || []).forEach(function (o) {
      var digits = String(o.number || '').split(/[^\d]+/).filter(Boolean);
      if (!digits.length) return;
      var seq = Number(digits[digits.length - 1]);
      if (!isFinite(seq)) return;
      var numYear = digits.length >= 2 ? Number(digits[digits.length - 2]) : NaN;
      if (numYear === year || isNaN(numYear)) max = Math.max(max, seq);
    });
    return 'З-' + year + '-' + String(max + 1).padStart(3, '0');
  }

  function clearOrderUsage(db, orderId) {
    db.usage = (db.usage || []).filter(function (u) { return u.orderId !== orderId; });
  }

  function syncOrderUsage(db, order) {
    if (!order) return;
    clearOrderUsage(db, order.id);
    if (order.status === 'cancelled') return;
    (order.plasticLines || []).forEach(function (line) {
      var grams = Calc.num(line.grams);
      if (grams <= 0) return;
      db.usage.push({
        id: Calc.uid('us'),
        date: order.date || Calc.todayISO(),
        spoolId: line.spoolId || null,
        material: line.material || 'OTHER',
        brand: line.brand || '',
        color: line.color || '',
        colorHex: line.colorHex || '',
        grams: grams,
        costPerGram: Calc.num(line.costPerGram),
        cost: Calc.num(line.cost),
        source: 'order',
        orderId: order.id,
        orderNumber: order.number || '',
        note: 'Печать по заказу ' + (order.number || '')
      });
    });
  }

  function buildLines(db, lines) {
    var result = [];
    (lines || []).forEach(function (line) {
      var grams = Calc.num(line.grams);
      if (grams <= 0) return;
      var spool = line.spoolId ? Calc.findSpool(db, line.spoolId) : null;
      var cpg = spool ? Calc.costPerGram(spool) : Calc.num(line.costPerGram);
      result.push({
        spoolId: spool ? spool.id : (line.spoolId || null),
        material: spool ? (spool.material || 'OTHER') : (line.material || 'OTHER'),
        brand: spool ? (spool.brand || '') : (line.brand || ''),
        color: spool ? (spool.color || '') : (line.color || ''),
        colorHex: spool ? (spool.colorHex || '') : (line.colorHex || ''),
        grams: Calc.round(grams, 1),
        costPerGram: Calc.round(cpg, 4),
        cost: Calc.round(grams * cpg, 2)
      });
    });
    return result;
  }

  function findOrder(db, id) {
    return ((db && db.orders) || []).filter(function (o) { return o.id === id; })[0] || null;
  }

  function upsertOrder(db, input) {
    input = input || {};
    var existing = input.id ? findOrder(db, input.id) : null;
    var printer = (db.printers || []).filter(function (p) { return p.id === input.printerId; })[0] ||
      (db.printers || [])[0] || { id: null, name: '—', powerW: 0, serviceRate: 0 };
    var lines = buildLines(db, input.lines);
    var plasticCost = Calc.round(lines.reduce(function (sum, l) { return sum + l.cost; }, 0), 2);
    var date = input.date || Calc.todayISO();
    var totals = Calc.orderTotals({
      plasticCost: plasticCost,
      printHours: input.printHours,
      powerW: printer.powerW,
      electricityTariff: db.settings.electricityTariff,
      serviceRate: printer.serviceRate,
      laborHours: input.laborHours,
      laborRate: db.settings.laborRate,
      otherCost: input.otherCost,
      markup: input.markup,
      priceOverride: input.priceOverride
    });

    var nowIso = new Date().toISOString();
    var order = {
      id: input.id || (existing ? existing.id : Calc.uid('ord')),
      number: String(input.number || (existing && existing.number) || nextOrderNumber(db, date)).trim(),
      date: date,
      client: String(input.client || '').trim(),
      title: String(input.title || '').trim(),
      status: Calc.STATUSES[input.status] ? input.status : 'new',
      printerId: printer.id,
      printerName: printer.name,
      plasticLines: lines,
      plasticGrams: Calc.round(lines.reduce(function (sum, l) { return sum + l.grams; }, 0), 1),
      plasticCost: plasticCost,
      printHours: Calc.num(input.printHours),
      electricityCost: totals.electricityCost,
      serviceCost: totals.serviceCost,
      laborHours: Calc.num(input.laborHours),
      laborCost: totals.laborCost,
      otherCost: totals.otherCost,
      otherNote: String(input.otherNote || '').trim(),
      markup: Calc.num(input.markup),
      totalCost: totals.totalCost,
      price: totals.price,
      profit: totals.profit,
      marginPercent: totals.marginPercent,
      note: String(input.note || '').trim(),
      createdAt: existing ? existing.createdAt : nowIso,
      updatedAt: nowIso
    };

    order.statusHistory = existing && Array.isArray(existing.statusHistory) ? existing.statusHistory.slice() : [];
    if (!existing) {
      order.statusHistory = [{ status: order.status, at: nowIso }];
    } else if (existing.status !== order.status) {
      order.statusHistory.push({ status: order.status, at: nowIso });
    } else if (!order.statusHistory.length) {
      order.statusHistory = [{ status: order.status, at: order.createdAt || nowIso }];
    }

    if (existing) {
      var idx = db.orders.indexOf(existing);
      db.orders[idx] = order;
    } else {
      db.orders.push(order);
    }
    syncOrderUsage(db, order);
    return order;
  }

  function deleteOrder(db, id) {
    db.orders = (db.orders || []).filter(function (o) { return o.id !== id; });
    clearOrderUsage(db, id);
  }

  function setOrderStatus(db, id, status) {
    var order = findOrder(db, id);
    if (!order || !Calc.STATUSES[status]) return null;
    if (order.status === status) return order;
    order.status = status;
    order.updatedAt = new Date().toISOString();
    if (!Array.isArray(order.statusHistory)) order.statusHistory = [];
    order.statusHistory.push({ status: status, at: order.updatedAt });
    syncOrderUsage(db, order);
    return order;
  }

  function duplicateOrder(db, id) {
    var source = findOrder(db, id);
    if (!source) return null;
    return upsertOrder(db, {
      date: Calc.todayISO(),
      number: '',
      client: source.client,
      title: source.title,
      status: 'new',
      printerId: source.printerId,
      printHours: source.printHours,
      laborHours: source.laborHours,
      otherCost: source.otherCost,
      otherNote: source.otherNote,
      markup: source.markup,
      lines: (source.plasticLines || []).map(function (l) {
        return {
          spoolId: l.spoolId,
          grams: l.grams,
          material: l.material,
          brand: l.brand,
          color: l.color,
          colorHex: l.colorHex,
          costPerGram: l.costPerGram
        };
      })
    });
  }

  function addManualUsage(db, input) {
    var spool = Calc.findSpool(db, input.spoolId);
    var grams = Calc.num(input.grams);
    if (!spool || grams <= 0) return null;
    var cpg = Calc.costPerGram(spool);
    var record = {
      id: Calc.uid('us'),
      date: input.date || Calc.todayISO(),
      spoolId: spool.id,
      material: spool.material || 'OTHER',
      brand: spool.brand || '',
      color: spool.color || '',
      colorHex: spool.colorHex || '',
      grams: Calc.round(grams, 1),
      costPerGram: Calc.round(cpg, 4),
      cost: Calc.round(grams * cpg, 2),
      source: 'manual',
      orderId: null,
      note: String(input.note || '').trim()
    };
    db.usage.push(record);
    return record;
  }

  /* ---------- демонстрационные данные ---------- */

  function demo() {
    var db = defaults();
    db.meta = { demo: true, banner: true, createdAt: new Date().toISOString() };
    db.settings = { currency: '₽', laborRate: 600, electricityTariff: 5.6, defaultMarkup: 45, theme: 'dark' };

    var p1 = {
      id: Calc.uid('prn'), name: 'Bambu Lab P1S', powerW: 350, serviceRate: 12,
      purchasePrice: 65000, purchaseDate: Calc.dateOffset(-120)
    };
    var p2 = {
      id: Calc.uid('prn'), name: 'Prusa MK4', powerW: 180, serviceRate: 8,
      purchasePrice: 45000, purchaseDate: Calc.dateOffset(-100)
    };
    db.printers = [p1, p2];

    function spool(spec) {
      return {
        id: spec.id,
        brand: spec.brand,
        material: spec.material,
        color: spec.color,
        colorHex: spec.colorHex,
        totalWeightG: 1000,
        pricePerSpool: spec.price,
        startRemainingG: spec.remaining,
        purchasedAt: Calc.dateOffset(-spec.bought),
        note: spec.note || ''
      };
    }

    db.spools = [
      spool({ id: 'sp_pla_black', brand: 'Bambu Lab', material: 'PLA', color: 'Чёрный', colorHex: '#232323', price: 2190, remaining: 1000, bought: 58, note: 'Чёрная катушка для P1S' }),
      spool({ id: 'sp_pla_white', brand: 'eSUN', material: 'PLA', color: 'Белый', colorHex: '#f1ede2', price: 1490, remaining: 1000, bought: 76 }),
      spool({ id: 'sp_petg_blue', brand: 'FDPlast', material: 'PETG', color: 'Синий', colorHex: '#2f5fb3', price: 1290, remaining: 1000, bought: 64 }),
      spool({ id: 'sp_pla_grey', brand: 'REC 3D', material: 'PLA', color: 'Серый', colorHex: '#8f8f94', price: 1350, remaining: 1000, bought: 41 }),
      spool({ id: 'sp_tpu_black', brand: 'FDPlast', material: 'TPU', color: 'Чёрный', colorHex: '#262626', price: 2450, remaining: 1000, bought: 90, note: 'Мягкий, 95A' }),
      spool({ id: 'sp_abs_white', brand: 'Bestfilament', material: 'ABS', color: 'Белый', colorHex: '#efece4', price: 1750, remaining: 1000, bought: 33 })
    ];

    function manualUsage(spoolId, grams, days, note) {
      var sp = Calc.findSpool(db, spoolId);
      var cpg = Calc.costPerGram(sp);
      db.usage.push({
        id: Calc.uid('us'),
        date: Calc.dateOffset(-days),
        spoolId: sp.id,
        material: sp.material,
        brand: sp.brand,
        color: sp.color,
        colorHex: sp.colorHex,
        grams: grams,
        costPerGram: Calc.round(cpg, 4),
        cost: Calc.round(grams * cpg, 2),
        source: 'manual',
        note: note
      });
    }

    manualUsage('sp_petg_blue', 350, 28, 'Калибровка и тестовые оттиски');
    manualUsage('sp_pla_grey', 40, 51, 'Тестовая печать после смены сопла');

    function demoOrder(spec) {
      var date = Calc.dateOffset(-spec.days);
      var year = date.slice(0, 4);
      upsertOrder(db, {
        id: 'ord_demo_' + spec.seq,
        date: date,
        number: 'З-' + year + '-' + String(spec.seq).padStart(3, '0'),
        client: spec.client,
        title: spec.title,
        status: spec.status,
        printerId: spec.printer,
        printHours: spec.hours,
        laborHours: spec.labor,
        otherCost: spec.other || 0,
        otherNote: spec.otherNote || '',
        markup: spec.markup,
        lines: spec.lines.map(function (pair) { return { spoolId: pair[0], grams: pair[1] }; })
      });
    }

    [
      { seq: 1, days: 84, client: 'Мария Ковалёва', title: 'Подставка под телефон', status: 'done', printer: p1.id, hours: 3.5, labor: 0.5, markup: 45, lines: [['sp_pla_black', 85]] },
      { seq: 2, days: 70, client: 'ИП Смирнов', title: 'Корпус датчика', status: 'done', printer: p1.id, hours: 9, labor: 1.5, markup: 35, lines: [['sp_petg_blue', 240]] },
      { seq: 3, days: 55, client: 'Артём Лебедев', title: 'Фигурки для настолки, 6 шт', status: 'done', printer: p2.id, hours: 12, labor: 2, markup: 50, lines: [['sp_pla_grey', 320]] },
      { seq: 4, days: 41, client: 'Школа №24', title: 'Макеты деталей для урока', status: 'ready', printer: p1.id, hours: 16, labor: 3, markup: 30, lines: [['sp_pla_white', 480]] },
      { seq: 5, days: 30, client: 'Даша Орлова', title: 'Держатель для наушников', status: 'done', printer: p2.id, hours: 5, labor: 1, markup: 45, lines: [['sp_pla_black', 120]] },
      { seq: 6, days: 22, client: 'ООО «Техстрой»', title: 'Прототипы креплений', status: 'printing', printer: p1.id, hours: 18, labor: 4, other: 500, otherNote: 'Упаковка и доставка', markup: 25, lines: [['sp_petg_blue', 260], ['sp_abs_white', 180]] },
      { seq: 7, days: 12, client: 'Никита В.', title: 'Чехол для Raspberry Pi', status: 'ready', printer: p2.id, hours: 6, labor: 1.5, markup: 55, lines: [['sp_tpu_black', 60], ['sp_petg_blue', 90]] },
      { seq: 8, days: 2, client: 'Мария Ковалёва', title: 'Ёлочные игрушки, 4 шт', status: 'new', printer: p1.id, hours: 7, labor: 2, markup: 45, lines: [['sp_pla_white', 210]] }
    ].forEach(demoOrder);

    function demoHistory(order) {
      var base = Calc.parseISO(order.date) || new Date();
      var steps = [['new', 0], ['printing', 1], ['ready', 3], ['done', 4]];
      if (order.status === 'cancelled') {
        return [{ status: 'new', at: Calc.isoDate(base) }, { status: 'cancelled', at: Calc.isoDate(new Date(base.getTime() + 2 * 86400000)) }];
      }
      var upto = { new: 0, printing: 1, ready: 2, done: 3 }[order.status];
      if (upto === undefined) upto = 0;
      return steps.slice(0, upto + 1).map(function (step) {
        var d = new Date(base.getTime() + step[1] * 86400000);
        return { status: step[0], at: Calc.isoDate(d) };
      });
    }
    db.orders.forEach(function (order) { order.statusHistory = demoHistory(order); });

    function maintenance(days, printer, category, amount, note) {
      db.maintenance.push({
        id: 'mt_demo_' + (db.maintenance.length + 1),
        date: Calc.dateOffset(-days),
        printerId: printer.id,
        printerName: printer.name,
        category: category,
        amount: amount,
        note: note
      });
    }

    maintenance(82, p1, 'Сопла и хотэнд', 3200, 'Замена сопла 0.4 и термобарьера');
    maintenance(66, p2, 'Ремонт механики', 1450, 'Замена ремня по оси X');
    maintenance(47, p1, 'Расходники', 890, 'Изопропанол, клей, скребок');
    maintenance(33, p1, 'Электроника', 2400, 'Замена вентилятора обдува');
    maintenance(20, p2, 'Сопла и хотэнд', 700, 'Сопло 0.6 для крупных деталей');
    maintenance(9, p1, 'ТО и чистка', 450, 'Чистка и смазка осей');
    maintenance(1, p1, 'Расходники', 620, 'Смазка, салфетки, шпатель');

    return db;
  }

  return {
    KEY: KEY,
    VERSION: VERSION,
    DEFAULT_CATEGORIES: DEFAULT_CATEGORIES,
    defaults: defaults,
    normalize: normalize,
    load: load,
    save: save,
    clearSaved: clearSaved,
    nextOrderNumber: nextOrderNumber,
    findOrder: findOrder,
    upsertOrder: upsertOrder,
    deleteOrder: deleteOrder,
    setOrderStatus: setOrderStatus,
    duplicateOrder: duplicateOrder,
    clearOrderUsage: clearOrderUsage,
    syncOrderUsage: syncOrderUsage,
    addManualUsage: addManualUsage,
    demo: demo
  };
});
