/**
 * Dựng sheet xem tự do `Bảng phụ KH` trên Sheet DEV, gồm ba khối công thức mảng, mỗi khối một việc và chỉ chạy khi hộp kiểm B2 bật:
 * - A3: danh sách khách đang hoạt động (cột A là xương sống, hai khối sau tra theo cột này nên hàng không lệch được);
 * - B3: hai cột chuỗi chăm sóc của tôi, chuỗi gần nhất không giới hạn ngày và phần của chuỗi đó nằm trong N ngày;
 * - D3: giao dịch cuối của khách, chỉ lấy các cột có mã ghi ở hàng 1 từ D trở sang phải, theo đúng thứ tự đó.
 *
 * GAS không ghi sheet tự do khi vận hành, nên hàm này chỉ để dựng và nghiệm thu trên DEV; Sheet thật thì chủ dự án tự chép ba công thức sang. Công thức tìm cột bằng mã ở hàng 1 của Activity/Customer nên đổi chỗ cột không lệch; chỉ chữ cột cuối được nhúng lúc dựng, Activity hay Customer thêm cột ra ngoài chữ đó thì phải nới.
 *
 * Sau khi dựng, hàm tự tính lại bằng JS từ dữ liệu thô và so với kết quả công thức ở hai mức N, để công thức sai thì báo ra chứ không lặng lẽ cho số sai.
 */

var KANBAN_HELPER_SHEET = 'Bảng phụ KH';
var KANBAN_HELPER_N_DAYS = 30;
var KANBAN_HELPER_FIRST_PICK_COLUMN = 4;
var KANBAN_HELPER_DEFAULT_PICKS = ['@ACT_MA_GD', '@ACT_NGAY_LAM_VIEC', '@ACT_CONG_VIEC', '@ACT_NOI_DUNG_CV', '@ACT_SAN_PHAM', '@ACT_NGUOI_NHAP_LIEU'];

function devBuildKanbanHelper() {
  var book = shinOpenBook();
  var act = DATA_SCHEMA.activity;
  var cus = DATA_SCHEMA.customer;
  var actMap = readColumnMap(ENTITY_SHEETS.activity);
  var cusMap = readColumnMap(ENTITY_SHEETS.customer);
  var actLast = selectionColumnLetters(actMap.lastColumn);
  var cusLast = selectionColumnLetters(cusMap.lastColumn);
  var activities = kanbanHelperReadRows(book.getSheetByName(ENTITY_SHEETS.activity), actMap.lastColumn);
  var customers = kanbanHelperReadRows(book.getSheetByName(ENTITY_SHEETS.customer), cusMap.lastColumn);
  var idx = {
    kh: actMap.map[act.customerId.code] - 1, gd: actMap.map[act.id.code] - 1, wd: actMap.map[act.workDate.code] - 1,
    cr: actMap.map[act.createdAt.code] - 1, by: actMap.map[act.enteredBy.code] - 1, st: actMap.map[act.recordStatus.code] - 1,
    cusId: cusMap.map[cus.id.code] - 1, cusSt: cusMap.map[cus.recordStatus.code] - 1
  };

  var sheet = book.getSheetByName(KANBAN_HELPER_SHEET) || book.insertSheet(KANBAN_HELPER_SHEET);
  var kept = kanbanHelperKeptSettings(sheet);
  var picks = kept.picks.length ? kept.picks : KANBAN_HELPER_DEFAULT_PICKS;
  if (picks.indexOf(act.id.code) < 0) { picks = [act.id.code].concat(picks); }
  var me = kept.me || kanbanHelperMostCommonEnteredBy(activities, idx.by);

  sheet.clear();
  sheet.getRange(1, 1).setValue(cus.id.code);
  sheet.getRange(1, KANBAN_HELPER_FIRST_PICK_COLUMN, 1, picks.length).setValues([picks]);
  sheet.getRange(2, 1, 1, 8).setValues([['Bật bảng phụ', true, 'Tên tôi', me, 'N ngày', KANBAN_HELPER_N_DAYS, 'Hôm nay', '']]);
  sheet.getRange(2, 2).insertCheckboxes().setValue(true);
  sheet.getRange(2, 8).setFormula('=TODAY()').setNumberFormat('dd/MM/yyyy');
  var formulas = kanbanHelperFormulas(actLast, cusLast);
  sheet.getRange(3, 1).setFormula(kanbanHelperLocalize(sheet, formulas.customers));
  sheet.getRange(3, 2).setFormula(kanbanHelperLocalize(sheet, formulas.streaks));
  sheet.getRange(3, KANBAN_HELPER_FIRST_PICK_COLUMN).setFormula(kanbanHelperLocalize(sheet, formulas.lastActivity));
  kanbanHelperCopyFormats(book.getSheetByName(ENTITY_SHEETS.activity), sheet, actMap, picks);
  sheet.getRange(3, 1, 1, KANBAN_HELPER_FIRST_PICK_COLUMN - 1 + picks.length).setFontWeight('bold');
  sheet.setFrozenRows(3);

  var report = ['Đã dựng ' + KANBAN_HELPER_SHEET + ' (Activity A:' + actLast + ', Customer A:' + cusLast + '), Tên tôi = "' + me + '", cột lấy: ' + picks.join(', ') + '.'];
  [KANBAN_HELPER_N_DAYS, 60].forEach(function (days) {
    sheet.getRange(2, 6).setValue(days);
    SpreadsheetApp.flush();
    report = report.concat(kanbanHelperCheck(sheet, activities, customers, idx, me, days, picks.indexOf(act.id.code)));
  });
  sheet.getRange(2, 6).setValue(kept.days || KANBAN_HELPER_N_DAYS);
  return report;
}

/** Dựng lại thì giữ ba thứ chủ dự án có thể đã chỉnh trên DEV: các mã cột ở hàng 1 từ D, Tên tôi, N ngày. */
function kanbanHelperKeptSettings(sheet) {
  if (sheet.getLastColumn() < 1) { return { picks: [], me: '', days: 0 }; }
  var width = Math.max(1, sheet.getLastColumn() - KANBAN_HELPER_FIRST_PICK_COLUMN + 1);
  var picks = sheet.getRange(1, KANBAN_HELPER_FIRST_PICK_COLUMN, 1, width).getValues()[0].map(String).filter(function (c) { return c.charAt(0) === '@'; });
  return { picks: picks, me: String(sheet.getRange(2, 4).getValue() || '').trim(), days: Number(sheet.getRange(2, 6).getValue()) || 0 };
}

/**
 * Ba công thức, viết xuống dòng và thụt lề để chủ dự án đọc và sửa thẳng trong ô (Sheets giữ nguyên xuống dòng trong công thức).
 * `key` là ngày làm việc cộng lúc nhập thu nhỏ (/1e5 luôn < 1 ngày), nên so `key` là so ngày làm việc trước rồi mới đến lúc nhập.
 * Chuỗi: mỗi giao dịch của tôi so với mốc giao dịch mới nhất của người khác cùng khách (không có thì -1); giữ cái sau mốc là chuỗi gần nhất, giữ thêm điều kiện trong N ngày là phần trong N ngày.
 * Giao dịch cuối lấy bằng VLOOKUP trên bảng đã xếp `key` giảm dần (VLOOKUP trả dòng khớp đầu tiên). Mã ở hàng 1 không có trong Activity thì XMATCH ra #N/A và cả khối báo lỗi, không lặng lẽ bỏ cột.
 */
function kanbanHelperFormulas(actLast, cusLast) {
  var a = DATA_SCHEMA.activity;
  var c = DATA_SCHEMA.customer;
  var activityRows = [
    '    h,    Activity!A1:' + actLast + '1,',
    '    raw,  Activity!A4:' + actLast + ',',
    '    ok,   (CHOOSECOLS(raw, XMATCH("' + a.customerId.code + '", h)) <> "")',
    '          * (CHOOSECOLS(raw, XMATCH("' + a.recordStatus.code + '", h)) <> "deleted"),',
    '    k,    FILTER(CHOOSECOLS(raw, XMATCH("' + a.customerId.code + '", h)), ok),',
    '    w,    FILTER(IFERROR(INT(CHOOSECOLS(raw, XMATCH("' + a.workDate.code + '", h))), 0), ok),',
    '    key,  w + FILTER(IFERROR(CHOOSECOLS(raw, XMATCH("' + a.createdAt.code + '", h)) * 1, 0), ok) / 100000,',
    '    ids,  FILTER($A$4:$A, $A$4:$A <> ""),'
  ];
  var customers = [
    '=ARRAYFORMULA(IF($B$2 <> TRUE, "",',
    '  LET(',
    '    h,    Customer!A1:' + cusLast + '1,',
    '    raw,  Customer!A4:' + cusLast + ',',
    '    id,   CHOOSECOLS(raw, XMATCH("' + c.id.code + '", h)),',
    '    st,   CHOOSECOLS(raw, XMATCH("' + c.recordStatus.code + '", h)),',
    '    VSTACK("Mã KH", FILTER(id, id <> "", st <> "deleted"))',
    '  )',
    '))'
  ];
  var streaks = [
    '=ARRAYFORMULA(IF($B$2 <> TRUE, "",',
    '  LET('
  ].concat(activityRows, [
    '    p,    TRIM(FILTER(CHOOSECOLS(raw, XMATCH("' + a.enteredBy.code + '", h)), ok)),',
    '    mine, (p = $D$2) + (p = ""),',
    '    oth,  IFERROR(SORT(FILTER(HSTACK(k, key), mine = 0), 2, FALSE), HSTACK("", -1)),',
    '    mark, IFNA(VLOOKUP(k, oth, 2, FALSE), -1),',
    '    run,  IFERROR(FILTER(k, mine > 0, key > mark), ""),',
    '    runN, IFERROR(FILTER(k, mine > 0, key > mark, w > $H$2 - $F$2), ""),',
    '    VSTACK(',
    '      HSTACK("Chuỗi gần nhất của tôi", "Chuỗi của tôi trong " & $F$2 & " ngày"),',
    '      HSTACK(COUNTIF(run, ids), COUNTIF(runN, ids))',
    '    )',
    '  )',
    '))'
  ]);
  var lastActivity = [
    '=ARRAYFORMULA(IF($B$2 <> TRUE, "",',
    '  LET('
  ].concat(activityRows, [
    '    codes, FILTER($D$1:$1, $D$1:$1 <> ""),',
    '    pos,   XMATCH(codes, h),',
    '    data,  FILTER(CHOOSECOLS(raw, pos), ok),',
    '    tbl,   SORT(HSTACK(k, data, key), COLUMNS(data) + 2, FALSE),',
    '    VSTACK(',
    '      CHOOSECOLS(Activity!A2:' + actLast + '2, pos),',
    '      IFNA(VLOOKUP(ids, tbl, SEQUENCE(1, COLUMNS(data), 2), FALSE), "")',
    '    )',
    '  )',
    '))'
  ]);
  return { customers: customers.join('\n'), streaks: streaks.join('\n'), lastActivity: lastActivity.join('\n') };
}

/**
 * `setFormula` nhận công thức theo vùng của Sheet: vùng dùng dấu phẩy thập phân (như vi_VN) thì đối số phân cách bằng `;`, viết `,` là lỗi phân tích `#ERROR!`. Nhận vùng bằng cách ghi 1.5 rồi đọc chữ hiển thị. Đổi thẳng mọi `,` được vì công thức không có chuỗi hay số thập phân nào chứa dấu phẩy.
 */
function kanbanHelperLocalize(sheet, formula) {
  var cell = sheet.getRange(2, 9);
  cell.setValue(1.5);
  var commaDecimal = cell.getDisplayValue().indexOf(',') >= 0;
  cell.clearContent();
  return commaDecimal ? formula.replace(/,/g, ';') : formula;
}

function kanbanHelperReadRows(sheet, lastColumn) {
  var rows = sheet.getLastRow() - SHEET_FIRST_DATA_ROW + 1;
  return rows > 0 ? sheet.getRange(SHEET_FIRST_DATA_ROW, 1, rows, lastColumn).getValues() : [];
}

function kanbanHelperMostCommonEnteredBy(activities, by) {
  var counts = {};
  activities.forEach(function (row) {
    var name = String(row[by] || '').trim();
    if (name) { counts[name] = (counts[name] || 0) + 1; }
  });
  var best = '';
  Object.keys(counts).forEach(function (name) { if (!best || counts[name] > counts[best]) { best = name; } });
  return best;
}

/** Định dạng số (ngày, tiền) chép theo mã lúc dựng; đổi mã ở hàng 1 sau đó thì cột mới giữ định dạng cũ, chạy lại hàm dựng để chép lại. */
function kanbanHelperCopyFormats(source, target, actMap, picks) {
  var rows = target.getMaxRows() - 3;
  picks.forEach(function (code, i) {
    var format = source.getRange(SHEET_FIRST_DATA_ROW, actMap.map[code], 1, 1).getNumberFormat();
    target.getRange(4, KANBAN_HELPER_FIRST_PICK_COLUMN + i, rows, 1).setNumberFormat(format);
  });
}

/** Tính lại bằng JS cùng luật với công thức rồi so: thứ tự mã khách, mã giao dịch cuối, hai cột chuỗi. Hòa `key` thì lấy dòng đứng trước trên Activity. */
function kanbanHelperCheck(sheet, activities, customers, idx, me, days, gdPick) {
  var tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  var day = function (v) { return v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : ''; };
  var today = sheet.getRange(2, 8).getValue();
  var cutoff = day(new Date(today.getTime() - days * 86400000));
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
  var config = sheet.getRange(2, 1, 1, 8).getDisplayValues()[0];
  var me = String(sheet.getRange(2, 4).getValue());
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
    'Cấu hình hàng 2: ' + config.join(' | '),
    'Tên tôi dài ' + me.length + ' ký tự, ' + JSON.stringify(me),
    'Khách có chuỗi trong N ngày > 0: ' + nonZeroRows.length + '/' + (values.length - 1) + ' — ' + nonZeroRows.slice(0, 8).map(function (r) { return r[0] + '=' + r[2]; }).join(', '),
    'Giao dịch mới nhất của 3 khách đầu:'
  ].concat(samples, ['Người nhập trên Activity:'], names);
}
