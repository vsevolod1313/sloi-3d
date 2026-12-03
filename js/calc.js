/* Слой — расчёты, статистика и форматирование.
   Чистый модуль без DOM: работает и в браузере (window.Calc), и в Node (require). */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Calc = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MATERIALS = [
    { key: 'PLA', name: 'PLA', color: '#3b82f6' },
    { key: 'PETG', name: 'PETG', color: '#2b8cb8' },
    { key: 'ABS', name: 'ABS', color: '#8b5cf6' },
    { key: 'ASA', name: 'ASA', color: '#c99a00' },
    { key: 'TPU', name: 'TPU', color: '#1f9d63' },
    { key: 'NYLON', name: 'Нейлон', color: '#d6497e' },
    { key: 'HIPS', name: 'HIPS', color: '#64748b' },
    { key: 'PVA', name: 'PVA', color: '#7c93a8' },
    { key: 'OTHER', name: 'Другое', color: '#7a746a' }
  ];

  var STATUS_LIST = [
    { key: 'new', label: 'Новый' },
    { key: 'printing', label: 'В печати' },
    { key: 'ready', label: 'Готов' },
    { key: 'done', label: 'Выдан' },
    { key: 'cancelled', label: 'Отменён' }
  ];
  var STATUSES = {};
  STATUS_LIST.forEach(function (s) { STATUSES[s.key] = s; });

  var MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

  /* ---------- числа ---------- */

  function num(value) {
    if (typeof value === 'number') return isFinite(value) ? value : 0;
    if (value === null || value === undefined) return 0;
    var s = String(value).replace(/\u00A0/g, ' ').replace(/\s+/g, '').replace(',', '.');
    var n = parseFloat(s);
    return isFinite(n) ? n : 0;
  }

  function round(value, digits) {
    digits = digits === undefined ? 2 : digits;
    var f = Math.pow(10, digits);
    return Math.round((num(value) + Number.EPSILON) * f) / f;
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /* ---------- даты ---------- */

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function isoDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayISO() { return isoDate(new Date()); }
  function parseISO(iso) {
    var parts = String(iso || '').split('-');
    if (parts.length < 3) return null;
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return isNaN(d.getTime()) ? null : d;
  }
  function monthKey(iso) {
    var d = parseISO(iso);
    return d ? d.getFullYear() + '-' + pad2(d.getMonth() + 1) : '';
  }
  function currentMonthKey() { return monthKey(todayISO()); }
  function dateOffset(days, from) {
    var d = from ? new Date(from.getTime()) : new Date();
    d.setDate(d.getDate() + days);
    return isoDate(d);
  }

  /* ---------- форматирование ---------- */

  var nfCache = {};
  function nf(maxFrac) {
    var key = 'f' + maxFrac;
    if (!nfCache[key]) {
      nfCache[key] = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: maxFrac });
    }
    return nfCache[key];
  }
  function fmtNum(value, maxFrac) {
    return nf(maxFrac === undefined ? 0 : maxFrac).format(num(value));
  }
  function fmtMoney(value, currency) {
    var v = num(value);
    var frac;
    if (Math.abs(v) >= 100) frac = 0;
    else frac = Math.abs(v - Math.round(v)) < 0.005 ? 0 : 2;
    return fmtNum(v, frac) + '\u00A0' + (currency || '₽');
  }
  function fmtGrams(value) {
    var v = num(value);
    if (Math.abs(v) >= 1000) return nf(2).format(v / 1000) + '\u00A0кг';
    return fmtNum(v, v !== Math.round(v) ? 1 : 0) + '\u00A0г';
  }
  function fmtPct(value) { return fmtNum(value, 1) + '\u00A0%'; }
  function fmtHours(value) {
    var v = num(value);
    return (Math.abs(v - Math.round(v)) < 0.05 ? fmtNum(v, 0) : fmtNum(v, 1)) + '\u00A0ч';
  }
  function plural(value, one, few, many) {
    var n = Math.abs(Math.round(num(value)));
    var mod10 = n % 10;
    var mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
  }
  function fmtDate(iso) {
    var d = parseISO(iso);
    return d ? pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.' + d.getFullYear() : '—';
  }
  function fmtDateHuman(iso) {
    var d = parseISO(iso);
    if (!d) return '—';
    var suffix = d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '';
    return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()] + suffix;
  }
  function monthLabel(key) {
    var parts = String(key || '').split('-');
    var m = Number(parts[1]);
    return m >= 1 && m <= 12 ? MONTHS_SHORT[m - 1] : key;
  }

  /* ---------- справочники ---------- */

  function material(key) {
    for (var i = 0; i < MATERIALS.length; i++) if (MATERIALS[i].key === key) return MATERIALS[i];
    return MATERIALS[MATERIALS.length - 1];
  }
  function statusLabel(key) {
    return STATUSES[key] ? STATUSES[key].label : 'Новый';
  }

  /* ---------- пластик ---------- */

  function findSpool(db, id) {
    if (!db || !db.spools) return null;
    for (var i = 0; i < db.spools.length; i++) if (db.spools[i].id === id) return db.spools[i];
    return null;
  }

  function costPerGram(spool) {
    var weight = num(spool && spool.totalWeightG) || 1000;
    return num(spool && spool.pricePerSpool) / weight;
  }

  function spoolUsedG(spoolId, db) {
    var used = 0;
    (db && db.usage ? db.usage : []).forEach(function (u) {
      if (u.spoolId === spoolId) used += num(u.grams);
    });
    return used;
  }

  function spoolRemainingG(spool, db) {
    if (!spool) return 0;
    var start = spool.startRemainingG === undefined || spool.startRemainingG === null
      ? num(spool.totalWeightG) : num(spool.startRemainingG);
    return round(start - spoolUsedG(spool.id, db), 1);
  }

  function lowStockLimit(spool) {
    var total = num(spool && spool.totalWeightG) || 1000;
    return Math.max(80, total * 0.15);
  }

  function isLowStock(spool, db) {
    return spoolRemainingG(spool, db) <= lowStockLimit(spool);
  }

  function usageCost(usage, db) {
    if (!usage) return 0;
    if (usage.cost !== undefined && usage.cost !== null && usage.cost !== '') return num(usage.cost);
    var spool = findSpool(db, usage.spoolId);
    var cpg = usage.costPerGram !== undefined && usage.costPerGram !== null
      ? num(usage.costPerGram) : (spool ? costPerGram(spool) : 0);
    return num(usage.grams) * cpg;
  }

  function usageMaterialKey(usage, db) {
    if (usage && usage.material) return usage.material;
    var spool = findSpool(db, usage && usage.spoolId);
    return spool ? spool.material : 'OTHER';
  }

  /* ---------- расчёт заказа ---------- */

  function orderTotals(input) {
    input = input || {};
    var plasticCost = round(input.plasticCost, 2);
    var printHours = num(input.printHours);
    var powerW = num(input.powerW);
    var tariff = num(input.electricityTariff);
    var serviceRate = num(input.serviceRate);
    var laborHours = num(input.laborHours);
    var laborRate = num(input.laborRate);
    var otherCost = round(input.otherCost, 2);
    var markup = num(input.markup);

    var electricityCost = round(printHours * (powerW / 1000) * tariff, 2);
    var serviceCost = round(printHours * serviceRate, 2);
    var laborCost = round(laborHours * laborRate, 2);
    var totalCost = round(plasticCost + electricityCost + serviceCost + laborCost + otherCost, 2);
    var suggestedPrice = Math.ceil(round(totalCost * (1 + markup / 100), 2) / 10) * 10;
    var override = input.priceOverride;
    var price = (override !== null && override !== undefined && String(override).trim() !== '' && num(override) > 0)
      ? round(num(override), 2) : suggestedPrice;
    var profit = round(price - totalCost, 2);

    return {
      plasticCost: plasticCost,
      electricityCost: electricityCost,
      serviceCost: serviceCost,
      laborCost: laborCost,
      otherCost: otherCost,
      totalCost: totalCost,
      suggestedPrice: suggestedPrice,
      price: price,
      profit: profit,
      marginPercent: price > 0 ? round(profit / price * 100, 1) : 0,
      markup: markup
    };
  }

  function orderTotalHours(order) {
    return round(num(order && order.printHours) + num(order && order.laborHours), 2);
  }

  function monthsSince(iso, now) {
    var d = parseISO(iso);
    if (!d) return 0;
    now = now || new Date();
    var months = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth()) +
      (now.getDate() - d.getDate()) / 30.4;
    return Math.max(0.1, months);
  }

  /* ---------- статистика ---------- */

  function orderStats(db) {
    var all = (db && db.orders) || [];
    var active = all.filter(function (o) { return o.status !== 'cancelled'; });
    var revenue = 0;
    var cost = 0;
    var plasticCost = 0;
    var grams = 0;
    var printHours = 0;
    var laborHours = 0;
    active.forEach(function (o) {
      revenue += num(o.price);
      cost += num(o.totalCost);
      plasticCost += num(o.plasticCost);
      printHours += num(o.printHours);
      laborHours += num(o.laborHours);
      (o.plasticLines || []).forEach(function (l) { grams += num(l.grams); });
    });
    var counts = {};
    STATUS_LIST.forEach(function (s) { counts[s.key] = 0; });
    all.forEach(function (o) { counts[o.status] = (counts[o.status] || 0) + 1; });
    return {
      count: all.length,
      activeCount: active.length,
      revenue: round(revenue, 2),
      cost: round(cost, 2),
      plasticCost: round(plasticCost, 2),
      profit: round(revenue - cost, 2),
      avgCheck: active.length ? round(revenue / active.length, 2) : 0,
      margin: revenue > 0 ? round((revenue - cost) / revenue * 100, 1) : 0,
      grams: round(grams, 1),
      printHours: round(printHours, 1),
      laborHours: round(laborHours, 1),
      totalHours: round(printHours + laborHours, 1),
      counts: counts
    };
  }

  function stockStats(db) {
    var spools = (db && db.spools) || [];
    var grams = 0;
    var value = 0;
    var low = [];
    spools.forEach(function (sp) {
      var remaining = Math.max(0, spoolRemainingG(sp, db));
      grams += remaining;
      value += remaining * costPerGram(sp);
      if (isLowStock(sp, db)) low.push(sp);
    });
    return {
      count: spools.length,
      grams: round(grams, 1),
      value: round(value, 2),
      lowStock: low,
      lowCount: low.length
    };
  }

  function plasticStats(db) {
    var usage = (db && db.usage) || [];
    var grams = 0;
    var cost = 0;
    usage.forEach(function (u) {
      grams += num(u.grams);
      cost += usageCost(u, db);
    });
    return {
      grams: round(grams, 1),
      cost: round(cost, 2),
      equivalentSpools: round(grams / 1000, 2),
      usageCount: usage.length,
      stock: stockStats(db)
    };
  }

  function materialStats(db) {
    var stats = {};
    var totalGrams = 0;
    var totalCost = 0;

    function entry(key) {
      if (!stats[key]) {
        stats[key] = { key: key, grams: 0, cost: 0, stockGrams: 0, stockValue: 0, spools: 0 };
      }
      return stats[key];
    }

    ((db && db.usage) || []).forEach(function (u) {
      var key = usageMaterialKey(u, db);
      var e = entry(key);
      var grams = num(u.grams);
      var cost = usageCost(u, db);
      e.grams += grams;
      e.cost += cost;
      totalGrams += grams;
      totalCost += cost;
    });

    ((db && db.spools) || []).forEach(function (sp) {
      var e = entry(sp.material || 'OTHER');
      var remaining = Math.max(0, spoolRemainingG(sp, db));
      e.stockGrams += remaining;
      e.stockValue += remaining * costPerGram(sp);
      e.spools += 1;
    });

    return Object.keys(stats).map(function (key) {
      var e = stats[key];
      var meta = material(key);
      return {
        key: key,
        name: meta.name,
        color: meta.color,
        grams: round(e.grams, 1),
        cost: round(e.cost, 2),
        share: totalGrams > 0 ? round(e.grams / totalGrams * 100, 1) : 0,
        costShare: totalCost > 0 ? round(e.cost / totalCost * 100, 1) : 0,
        stockGrams: round(e.stockGrams, 1),
        stockValue: round(e.stockValue, 2),
        spools: e.spools,
        equivalentSpools: round(e.grams / 1000, 2)
      };
    }).sort(function (a, b) { return b.grams - a.grams || b.stockGrams - a.stockGrams; });
  }

  function maintenanceStats(db) {
    var records = (db && db.maintenance) || [];
    var total = 0;
    var monthTotal = 0;
    var byCategory = {};
    var byPrinter = {};
    var cm = currentMonthKey();

    records.forEach(function (r) {
      var amount = num(r.amount);
      total += amount;
      if (monthKey(r.date) === cm) monthTotal += amount;
      var category = r.category || 'Прочее';
      if (!byCategory[category]) byCategory[category] = { name: category, total: 0, count: 0 };
      byCategory[category].total += amount;
      byCategory[category].count += 1;
      var printer = r.printerName || 'Без принтера';
      if (!byPrinter[printer]) byPrinter[printer] = { name: printer, total: 0, count: 0 };
      byPrinter[printer].total += amount;
      byPrinter[printer].count += 1;
    });

    var categories = Object.keys(byCategory).map(function (k) { return byCategory[k]; });
    var printers = Object.keys(byPrinter).map(function (k) { return byPrinter[k]; });

    function decorate(list) {
      return list.map(function (item) {
        return {
          name: item.name,
          total: round(item.total, 2),
          count: item.count,
          share: total > 0 ? round(item.total / total * 100, 1) : 0
        };
      }).sort(function (a, b) { return b.total - a.total; });
    }

    return {
      total: round(total, 2),
      monthTotal: round(monthTotal, 2),
      count: records.length,
      avg: records.length ? round(total / records.length, 2) : 0,
      categories: decorate(categories),
      printers: decorate(printers)
    };
  }

  function printerStats(db, now) {
    now = now || new Date();
    var activeOrders = ((db && db.orders) || []).filter(function (o) { return o.status !== 'cancelled'; });
    var allOrders = (db && db.orders) || [];
    var maintenance = (db && db.maintenance) || [];

    return ((db && db.printers) || []).map(function (printer) {
      var belongs = function (item) {
        return item.printerId === printer.id || (!item.printerId && item.printerName === printer.name);
      };
      var ownOrders = activeOrders.filter(belongs);
      var ownMaintenance = maintenance.filter(belongs);
      var revenue = 0;
      var cost = 0;
      var profit = 0;
      var printHours = 0;
      var laborHours = 0;
      var firstOrderDate = '';

      ownOrders.forEach(function (o) {
        revenue += num(o.price);
        cost += num(o.totalCost);
        profit += num(o.profit);
        printHours += num(o.printHours);
        laborHours += num(o.laborHours);
        if (o.date && (!firstOrderDate || o.date < firstOrderDate)) firstOrderDate = o.date;
      });

      var maintenanceTotal = 0;
      ownMaintenance.forEach(function (r) { maintenanceTotal += num(r.amount); });

      var workingOrders = allOrders.filter(function (o) {
        return o.status === 'printing' && belongs(o);
      }).sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });

      var purchasePrice = num(printer.purchasePrice);
      var startDate = printer.purchaseDate || firstOrderDate || '';
      var months = startDate ? monthsSince(startDate, now) : 0;
      var avgProfitPerMonth = months > 0 ? profit / months : 0;
      var remaining = Math.max(0, purchasePrice - profit);
      var paybackPercent = purchasePrice > 0 ? round(profit / purchasePrice * 100, 1) : null;
      var monthsToPayback = purchasePrice > 0 && avgProfitPerMonth > 0
        ? round(Math.max(0, remaining) / avgProfitPerMonth, 1) : null;

      return {
        id: printer.id,
        name: printer.name,
        powerW: num(printer.powerW),
        serviceRate: num(printer.serviceRate),
        purchasePrice: purchasePrice,
        purchaseDate: printer.purchaseDate || '',
        ordersCount: ownOrders.length,
        revenue: round(revenue, 2),
        cost: round(cost, 2),
        profit: round(profit, 2),
        printHours: round(printHours, 1),
        laborHours: round(laborHours, 1),
        totalHours: round(printHours + laborHours, 1),
        maintenanceTotal: round(maintenanceTotal, 2),
        maintenanceCount: ownMaintenance.length,
        workingOrders: workingOrders,
        isWorking: workingOrders.length > 0,
        paybackPercent: paybackPercent,
        paybackRemaining: round(remaining, 2),
        paidBack: purchasePrice > 0 && profit >= purchasePrice,
        avgProfitPerMonth: round(avgProfitPerMonth, 2),
        monthsToPayback: monthsToPayback,
        monthsKnown: months > 0,
        startDate: startDate
      };
    });
  }

  function monthlyStats(db, count, now) {
    count = count || 6;
    now = now || new Date();
    var months = [];
    var index = {};

    for (var i = count - 1; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      var key = d.getFullYear() + '-' + pad2(d.getMonth() + 1);
      var m = {
        key: key,
        label: MONTHS_SHORT[d.getMonth()],
        fullLabel: MONTHS_SHORT[d.getMonth()] + ' ' + d.getFullYear(),
        revenue: 0,
        cost: 0,
        profit: 0,
        plasticCost: 0,
        maintenanceCost: 0,
        orders: 0
      };
      months.push(m);
      index[key] = m;
    }

    ((db && db.orders) || []).forEach(function (o) {
      if (o.status === 'cancelled') return;
      var m = index[monthKey(o.date)];
      if (!m) return;
      m.revenue += num(o.price);
      m.cost += num(o.totalCost);
      m.orders += 1;
    });
    ((db && db.usage) || []).forEach(function (u) {
      var m = index[monthKey(u.date)];
      if (!m) return;
      m.plasticCost += usageCost(u, db);
    });
    ((db && db.maintenance) || []).forEach(function (r) {
      var m = index[monthKey(r.date)];
      if (!m) return;
      m.maintenanceCost += num(r.amount);
    });

    months.forEach(function (m) {
      m.revenue = round(m.revenue, 2);
      m.cost = round(m.cost, 2);
      m.profit = round(m.revenue - m.cost, 2);
      m.plasticCost = round(m.plasticCost, 2);
      m.maintenanceCost = round(m.maintenanceCost, 2);
    });
    return months;
  }

  function overviewStats(db, now) {
    var orders = orderStats(db);
    var plastic = plasticStats(db);
    var maintenance = maintenanceStats(db);
    var printers = printerStats(db, now);
    return {
      orders: orders,
      plastic: plastic,
      stock: plastic.stock,
      maintenance: maintenance,
      materials: materialStats(db),
      monthly: monthlyStats(db, 6, now),
      printers: printers,
      workingPrinters: printers.filter(function (p) { return p.isWorking; }).length,
      totalExpenses: round(plastic.cost + maintenance.total, 2),
      profit: orders.profit
    };
  }

  function recentOrders(db, limit) {
    var list = ((db && db.orders) || []).slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || '')) ||
        String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
    return limit ? list.slice(0, limit) : list;
  }

  return {
    MATERIALS: MATERIALS,
    STATUS_LIST: STATUS_LIST,
    STATUSES: STATUSES,
    MONTHS_SHORT: MONTHS_SHORT,

    num: num,
    round: round,
    uid: uid,

    pad2: pad2,
    isoDate: isoDate,
    todayISO: todayISO,
    parseISO: parseISO,
    monthKey: monthKey,
    currentMonthKey: currentMonthKey,
    dateOffset: dateOffset,

    fmtNum: fmtNum,
    fmtMoney: fmtMoney,
    fmtGrams: fmtGrams,
    fmtPct: fmtPct,
    fmtHours: fmtHours,
    plural: plural,
    fmtDate: fmtDate,
    fmtDateHuman: fmtDateHuman,
    monthLabel: monthLabel,

    material: material,
    statusLabel: statusLabel,
    findSpool: findSpool,

    costPerGram: costPerGram,
    spoolUsedG: spoolUsedG,
    spoolRemainingG: spoolRemainingG,
    lowStockLimit: lowStockLimit,
    isLowStock: isLowStock,
    usageCost: usageCost,
    usageMaterialKey: usageMaterialKey,

    orderTotals: orderTotals,
    orderTotalHours: orderTotalHours,

    orderStats: orderStats,
    stockStats: stockStats,
    plasticStats: plasticStats,
    materialStats: materialStats,
    maintenanceStats: maintenanceStats,
    printerStats: printerStats,
    monthlyStats: monthlyStats,
    overviewStats: overviewStats,
    recentOrders: recentOrders
  };
});
