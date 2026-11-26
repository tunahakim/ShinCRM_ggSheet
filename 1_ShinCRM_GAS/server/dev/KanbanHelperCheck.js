/**
 * Nghiệm thu `Bảng phụ KH` trên DEV: tính lại bằng JS từ dữ liệu thô theo cùng luật với ba công thức rồi so từng hàng, và hàm dò chỉ đọc để tìm vì sao chuỗi ra 0. Tách khỏi tệp dựng vì đây là việc kiểm, không phải việc dựng.
 */

/** Tính lại bằng JS cùng luật với công thức rồi so: thứ tự mã khách, mã giao dịch cuối, hai cột chuỗi. Hòa `key` thì lấy dòng đứng trước trên Activity. */
function kanbanHelperCheck(sheet, activities, customers, idx, me, days, gdPick) {
  var tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  var day = function (v) { return v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : ''; };
  var cutoff = day(new Date(Date.now() - days * 86400000));
  var dayNum = function (v) { return v instanceof Date ? Number(day(v).replace(/-/g, '')) : 0; };
  var keyOf = function (row) { return [dayNum(row[idx.wd]), row[idx.cr] instanceof Date ? row[idx.cr].getTime() : 0]; };
  var after = function (x, y) { return x[0] !== y[0] ? x[0] > y[0] : x[1] > y[1]; };
  var lowerMe = me.toLowerCase();
  var byCustomer = {};
  activities.forEach(function (row) {
    var id = String(row[idx.kh] || '');
    if (!id || row[idx.st] === 'deleted') { return; }
    (byCustomer[id] = byCustomer[id] || []).push(row);
  });

  var expected = customers.filter(function (row) { return row[idx.cusId] !== '' && row[idx.cusSt] !== 'deleted'; }).map(function (row) {
    var id = String(row[idx.cusId]);
    var list = byCustomer[id] || [];
    var last = null; var otherMark = null;
    list.forEach(function (r) {
      var key = keyOf(r);
      if (!last || after(key, keyOf(last))) { last = r; }
      var who = String(r[idx.by] || '').trim().toLowerCase();
      if (who && who !== lowerMe && (!otherMark || after(key, otherMark))) { otherMark = key; }
    });
    var run = list.filter(function (r) {
      var who = String(r[idx.by] || '').trim().toLowerCase();
      return (!who || who === lowerMe) && (!otherMark || after(keyOf(r), otherMark));
    });
    var runN = run.filter(function (r) { return day(r[idx.wd]) > cutoff; });
    return [id, run.length, runN.length, last ? String(last[idx.gd]) : ''];
  });

  var height = Math.max(1, sheet.getLastRow() - 3);
  var got = sheet.getRange(4, 1, height, KANBAN_HELPER_FIRST_PICK_COLUMN + gdPick).getValues().filter(function (r) { return r[0] !== ''; })
    .map(function (r) { return [String(r[0]), r[1], r[2], String(r[KANBAN_HELPER_FIRST_PICK_COLUMN - 1 + gdPick])]; });
  var errors = sheet.getRange(3, 1, 1, KANBAN_HELPER_FIRST_PICK_COLUMN).getDisplayValues()[0].filter(function (v) { return v.charAt(0) === '#'; });
  var diffs = errors.length ? ['hàng 3 có lỗi: ' + errors.join(', ')] : [];
  if (got.length !== expected.length) { diffs.push('số hàng ' + got.length + ' ≠ mong đợi ' + expected.length); }
  expected.forEach(function (e, i) {
    var g = got[i] || [];
    if (g[0] !== e[0] || Number(g[1]) !== e[1] || Number(g[2]) !== e[2] || g[3] !== e[3]) { diffs.push('hàng ' + (i + 4) + ': được ' + JSON.stringify(g) + ', mong đợi ' + JSON.stringify(e)); }
  });
  var count = function (i) { return expected.filter(function (e) { return e[i] > 0; }).length; };
  var head = 'N=' + days + ': ' + expected.length + ' khách, ' + count(1) + ' có chuỗi gần nhất > 0, ' + count(2) + ' có chuỗi trong N ngày > 0 — ';
  return diffs.length ? [head + diffs.length + ' chỗ lệch'].concat(diffs.slice(0, 10)) : [head + 'khớp hết'];
}

/** Chỉ đọc: tình trạng hiện tại của bảng phụ (ô cấu hình, số khách có chuỗi > 0) và các tên người nhập trên Activity so với ô Tên tôi, để tìm vì sao chuỗi ra 0. */
function devProbeKanbanHelper() {
  var book = shinOpenBook();
  var sheet = book.getSheetByName(KANBAN_HELPER_SHEET);
  var kept = kanbanHelperKeptSettings(sheet);
  var me = kept.me;
  var values = sheet.getRange(3, 1, Math.max(1, sheet.getLastRow() - 2), 3).getValues();
  var nonZeroRows = values.slice(1).filter(function (r) { return r[0] !== '' && Number(r[2]) > 0; });
  var actMap = readColumnMap(ENTITY_SHEETS.activity);
  var a = DATA_SCHEMA.activity;
  var col = function (code) { return actMap.map[code] - 1; };
  var activities = kanbanHelperReadRows(book.getSheetByName(ENTITY_SHEETS.activity), actMap.lastColumn);
  var tz = book.getSpreadsheetTimeZone();
  var samples = values.slice(1, 4).map(function (r) {
    var list = activities.filter(function (x) { return x[col(a.customerId.code)] === r[0] && x[col(a.recordStatus.code)] !== 'deleted'; })
      .map(function (x) { var w = x[col(a.workDate.code)]; return (w instanceof Date ? Utilities.formatDate(w, tz, 'yyyy-MM-dd') : String(w)) + ' ' + x[col(a.enteredBy.code)]; })
      .sort().reverse().slice(0, 6);
    return r[0] + ' (chuỗi ' + r[1] + ', trong N ngày ' + r[2] + '): ' + list.join(' | ');
  });
  var counts = {};
  activities.forEach(function (r) {
    var name = String(r[col(a.enteredBy.code)]);
    counts[name] = (counts[name] || 0) + 1;
  });
  var names = Object.keys(counts).map(function (n) {
    return JSON.stringify(n) + ' ×' + counts[n] + (n.trim() === me.trim() ? ' [bằng Tên tôi]' : n.normalize('NFC').trim() === me.normalize('NFC').trim() ? ' [chỉ bằng sau khi chuẩn hóa Unicode]' : '');
  });
  return [
    'Bật: ' + sheet.getRange(2, 2).getValue() + ', nDays: ' + kept.days + ', cột lấy: ' + kept.picks.join(', '),
    'Tên tôi dài ' + me.length + ' ký tự, ' + JSON.stringify(me),
    'Khách có chuỗi trong N ngày > 0: ' + nonZeroRows.length + '/' + (values.length - 1) + ' — ' + nonZeroRows.slice(0, 8).map(function (r) { return r[0] + '=' + r[2]; }).join(', '),
    'Giao dịch mới nhất của 3 khách đầu:'
  ].concat(samples, ['Người nhập trên Activity:'], names);
}

/** Bỏ tích B2 thì cả ba khối phải trống, tích lại thì có lại; trả dòng báo cáo. */
function kanbanHelperCheckSwitch(sheet) {
  var probe = function () { return sheet.getRange(3, 1, 2, KANBAN_HELPER_FIRST_PICK_COLUMN).getDisplayValues().join('|').replace(/\|/g, ''); };
  sheet.getRange(2, 2).setValue(false);
  SpreadsheetApp.flush();
  var off = probe().replace(/,/g, '');
  sheet.getRange(2, 2).setValue(true);
  SpreadsheetApp.flush();
  var on = probe().replace(/,/g, '');
  return 'Công tắc: tắt → ' + (off === '' ? 'trống' : 'CÒN DỮ LIỆU "' + off + '"') + ', bật → ' + (on !== '' ? 'có dữ liệu' : 'TRỐNG');
}
