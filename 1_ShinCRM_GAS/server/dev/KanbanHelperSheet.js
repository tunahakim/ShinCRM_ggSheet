/**
 * Dựng sheet xem tự do `Bảng phụ KH` trên Sheet DEV: mỗi khách đang hoạt động một hàng, gồm giao dịch cuối (đủ mọi cột Activity) và chuỗi chăm sóc liên tiếp gần nhất của tôi trong N ngày. Cả bảng là một công thức mảng ở A3, chỉ chạy khi hộp kiểm B2 bật.
 *
 * GAS không ghi sheet tự do khi vận hành, nên hàm này chỉ để dựng và nghiệm thu công thức trên DEV; Sheet thật thì chủ dự án tự chép công thức (lấy từ ô A3) sang. Công thức tìm cột bằng mã ở hàng 1 của Activity/Customer, nên thêm hoặc đổi chỗ cột không làm lệch; chỉ chữ cột cuối được nhúng lúc dựng, thêm cột ra ngoài chữ đó thì phải nới.
 *
 * Sau khi dựng, hàm tự tính lại kết quả bằng JS từ dữ liệu thô và so với kết quả công thức ở hai mức N, để công thức sai thì báo ra chứ không lặng lẽ cho số sai.
 */

var KANBAN_HELPER_SHEET = 'Bảng phụ KH';
var KANBAN_HELPER_N_DAYS = 30;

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
  var me = kanbanHelperMostCommonEnteredBy(activities, idx.by);

  var sheet = book.getSheetByName(KANBAN_HELPER_SHEET) || book.insertSheet(KANBAN_HELPER_SHEET);
  sheet.clear();
  sheet.getRange(1, 1).setValue(cus.id.code);
  sheet.getRange(2, 1, 1, 8).setValues([['Bật bảng phụ', true, 'Tên tôi', me, 'N ngày', KANBAN_HELPER_N_DAYS, 'Hôm nay', '']]);
  sheet.getRange(2, 2).insertCheckboxes().setValue(true);
  sheet.getRange(2, 8).setFormula('=TODAY()').setNumberFormat('dd/MM/yyyy');
  sheet.getRange(3, 1).setFormula(kanbanHelperLocalize(sheet, kanbanHelperFormula(actLast, cusLast)));
  kanbanHelperCopyFormats(book.getSheetByName(ENTITY_SHEETS.activity), sheet, actMap.lastColumn);
  sheet.getRange(3, 1, 1, actMap.lastColumn + 2).setFontWeight('bold');
  sheet.setFrozenRows(3);

  var report = ['Đã dựng ' + KANBAN_HELPER_SHEET + ' (Activity A:' + actLast + ', Customer A:' + cusLast + '), Tên tôi = "' + me + '".'];
  [KANBAN_HELPER_N_DAYS, 36500].forEach(function (days) {
    sheet.getRange(2, 6).setValue(days);
    SpreadsheetApp.flush();
    report = report.concat(kanbanHelperCheck(sheet, activities, customers, idx, me, days, actMap.lastColumn));
  });
  sheet.getRange(2, 6).setValue(KANBAN_HELPER_N_DAYS);
  report.push('Công thức A3:', sheet.getRange(3, 1).getFormula());
  return report;
}

/**
 * Công thức một ô. `key` là ngày làm việc cộng ngày nhập liệu thu nhỏ (/1e5 luôn < 1 ngày), nên so `key` là so ngày làm việc trước rồi mới đến lúc nhập. Giao dịch cuối lấy bằng VLOOKUP trên bảng đã xếp `key` giảm dần (VLOOKUP trả dòng khớp đầu tiên). Chuỗi: mỗi giao dịch của tôi so với mốc giao dịch mới nhất của người khác cùng khách (không có thì -1), giữ cái sau mốc và trong N ngày, rồi đếm theo khách.
 */
function kanbanHelperFormula(actLast, cusLast) {
  var a = DATA_SCHEMA.activity;
  var c = DATA_SCHEMA.customer;
  return '=ARRAYFORMULA(IF($B$2<>TRUE,"",LET(' +
    'h,Activity!A1:' + actLast + '1,lb,Activity!A2:' + actLast + '2,raw,Activity!A4:' + actLast + ',' +
    'iK,XMATCH("' + a.customerId.code + '",h),iW,XMATCH("' + a.workDate.code + '",h),iC,XMATCH("' + a.createdAt.code + '",h),' +
    'iP,XMATCH("' + a.enteredBy.code + '",h),iS,XMATCH("' + a.recordStatus.code + '",h),' +
    'd,FILTER(raw,CHOOSECOLS(raw,iK)<>"",CHOOSECOLS(raw,iS)<>"deleted"),' +
    'k,CHOOSECOLS(d,iK),w,IFERROR(INT(CHOOSECOLS(d,iW)),0),' +
    'key,w+IFERROR(CHOOSECOLS(d,iC)*1,0)/100000,' +
    'tbl,SORT(HSTACK(k,d,key),COLUMNS(d)+2,FALSE),' +
    'ch,Customer!A1:' + cusLast + '1,cr,Customer!A4:' + cusLast + ',' +
    'cId,CHOOSECOLS(cr,XMATCH("' + c.id.code + '",ch)),cSt,CHOOSECOLS(cr,XMATCH("' + c.recordStatus.code + '",ch)),' +
    'ids,FILTER(cId,cId<>"",cSt<>"deleted"),' +
    'p,TRIM(CHOOSECOLS(d,iP)),mine,(p=$D$2)+(p=""),' +
    'oth,IFERROR(SORT(FILTER(HSTACK(k,key),mine=0),2,FALSE),HSTACK("",-1)),' +
    'mark,IFNA(VLOOKUP(k,oth,2,FALSE),-1),' +
    'keep,IFERROR(FILTER(k,mine>0,key>mark,w>$H$2-$F$2),""),' +
    'VSTACK(HSTACK("Mã KH",lb,"Chuỗi chăm sóc của tôi"),' +
    'HSTACK(ids,IFNA(VLOOKUP(ids,tbl,SEQUENCE(1,COLUMNS(d),2),FALSE),""),COUNTIF(keep,ids))))))';
}

/**
 * `setFormula` nhận công thức theo vùng của Sheet: vùng dùng dấu phẩy thập phân (như vi_VN) thì đối số phân cách bằng `;`, viết `,` là lỗi phân tích `#ERROR!`. Nhận vùng bằng cách ghi 1.5 rồi đọc chữ hiển thị. Đổi thẳng mọi `,` được vì công thức không có chuỗi hay số thập phân nào chứa dấu phẩy.
 */
function kanbanHelperLocalize(sheet, formula) {
  var cell = sheet.getRange(1, 2);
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

function kanbanHelperCopyFormats(source, target, lastColumn) {
  var formats = source.getRange(SHEET_FIRST_DATA_ROW, 1, 1, lastColumn).getNumberFormats()[0];
  var rows = target.getMaxRows() - 3;
  formats.forEach(function (format, i) { target.getRange(4, i + 2, rows, 1).setNumberFormat(format); });
}

/** Tính lại bằng JS cùng luật với công thức rồi so: thứ tự mã khách, mã giao dịch cuối và chuỗi. Hòa `key` thì lấy dòng đứng trước trên Activity. */
function kanbanHelperCheck(sheet, activities, customers, idx, me, days, actColumns) {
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
    var streak = list.filter(function (r) {
      var who = String(r[idx.by] || '').trim().toLowerCase();
      return (!who || who === lowerMe) && (!otherMark || after(keyOf(r), otherMark)) && day(r[idx.wd]) > cutoff;
    }).length;
    return [id, last ? String(last[idx.gd]) : '', streak];
  });

  var height = Math.max(1, sheet.getLastRow() - 3);
  var got = sheet.getRange(4, 1, height, actColumns + 2).getValues().filter(function (r) { return r[0] !== ''; })
    .map(function (r) { return [String(r[0]), String(r[1 + idx.gd]), r[actColumns + 1]]; });
  var errorCell = String(sheet.getRange(3, 1).getDisplayValue());
  var diffs = [];
  if (got.length !== expected.length) { diffs.push('số hàng ' + got.length + ' ≠ mong đợi ' + expected.length + (errorCell.charAt(0) === '#' ? ' (A3 = ' + errorCell + ')' : '')); }
  expected.forEach(function (e, i) {
    var g = got[i] || [];
    if (g[0] !== e[0] || g[1] !== e[1] || Number(g[2]) !== e[2]) { diffs.push('hàng ' + (i + 4) + ': được ' + JSON.stringify(g) + ', mong đợi ' + JSON.stringify(e)); }
  });
  var withStreak = expected.filter(function (e) { return e[2] > 0; }).length;
  var withActivity = expected.filter(function (e) { return e[1]; }).length;
  var head = 'N=' + days + ': ' + expected.length + ' khách, ' + withActivity + ' có giao dịch, ' + withStreak + ' có chuỗi > 0 — ';
  return diffs.length ? [head + diffs.length + ' chỗ lệch'].concat(diffs.slice(0, 10)) : [head + 'khớp hết'];
}


/** Chỉ đọc: tình trạng hiện tại của bảng phụ (ô cấu hình, số khách có chuỗi > 0) và các tên người nhập trên Activity so với ô Tên tôi, để tìm vì sao chuỗi ra 0. */
function devProbeKanbanHelper() {
  var book = shinOpenBook();
  var sheet = book.getSheetByName(KANBAN_HELPER_SHEET);
  var config = sheet.getRange(2, 1, 1, 8).getDisplayValues()[0];
  var me = String(sheet.getRange(2, 4).getValue());
  var values = sheet.getRange(3, 1, Math.max(1, sheet.getLastRow() - 2), sheet.getLastColumn()).getValues();
  var last = values[0].length - 1;
  var nonZeroRows = values.slice(1).filter(function (r) { return r[0] !== '' && Number(r[last]) > 0; });
  var nonZero = nonZeroRows.length;
  var actMap = readColumnMap(ENTITY_SHEETS.activity);
  var by = actMap.map[DATA_SCHEMA.activity.enteredBy.code] - 1;
  var counts = {};
  var activities = kanbanHelperReadRows(book.getSheetByName(ENTITY_SHEETS.activity), actMap.lastColumn);
  var a = DATA_SCHEMA.activity;
  var col = function (code) { return actMap.map[code] - 1; };
  var tz = book.getSpreadsheetTimeZone();
  var samples = values.slice(1, 4).map(function (r) {
    var list = activities.filter(function (x) { return x[col(a.customerId.code)] === r[0] && x[col(a.recordStatus.code)] !== 'deleted'; })
      .map(function (x) { var w = x[col(a.workDate.code)]; return (w instanceof Date ? Utilities.formatDate(w, tz, 'yyyy-MM-dd') : String(w)) + ' ' + x[col(a.enteredBy.code)]; })
      .sort().reverse().slice(0, 6);
    return r[0] + ' (chuỗi ' + r[last] + '): ' + list.join(' | ');
  });
  activities.forEach(function (r) {
    var name = String(r[by]);
    counts[name] = (counts[name] || 0) + 1;
  });
  var names = Object.keys(counts).map(function (n) {
    return JSON.stringify(n) + ' ×' + counts[n] + (n.trim() === me.trim() ? ' [bằng Tên tôi]' : n.normalize('NFC').trim() === me.normalize('NFC').trim() ? ' [chỉ bằng sau khi chuẩn hóa Unicode]' : '');
  });
  return ['Cấu hình hàng 2: ' + config.join(' | '), 'Tên tôi dài ' + me.length + ' ký tự, ' + JSON.stringify(me), 'Tiêu đề cột cuối: ' + values[0][last], 'Khách có chuỗi > 0: ' + nonZero + '/' + (values.length - 1) + ' — ' + nonZeroRows.slice(0, 8).map(function (r) { return r[0] + '=' + r[last]; }).join(', '), 'Giao dịch mới nhất của 3 khách đầu:'].concat(samples, ['Người nhập trên Activity:'], names);
}
